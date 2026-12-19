"""Build the local checked record from Lean's executable replay, never from screen labels."""
import hashlib
import json
import subprocess

from solver import ROOT


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def export(module, advisory, model, unit, assumptions, checks, extra=()):
    source = ROOT.parent / f"advisories/2026/{advisory}.json"
    category = ROOT.parent / "classes/LVC-1001.json"
    ref = json.loads(source.read_text())
    cls = json.loads(category.read_text())
    if ref["pin"] != advisory + "@1" or cls["pin"] != "LVC-1001@1" or cls["pin"] not in ref["class_pins"]:
        raise ValueError("Advisory or class revision mismatch")
    raw = subprocess.check_output(["lake", "env", "lean", "--run", module], cwd=ROOT, text=True)
    rows = json.loads(raw)
    # Shared fixture data are stored once. Keep actual posted balances for each step.
    scenarios = []
    for t in rows:
        scenario = {k: t.pop(k) for k in ("deal", "opening", "rules")}
        if scenario not in scenarios:
            scenarios.append(scenario)
        t["scenario"] = scenarios.index(scenario)
        t["theorem"] = f"LVE.{model}.{t['name']}_checked"
    inputs = [source, source.with_suffix(".md"), category, category.with_suffix(".md"),
              ROOT / f"fixtures/{advisory}.json", ROOT / module,
              ROOT / "lean-toolchain", ROOT / "lakefile.lean"]
    inputs += [ROOT / f"LVE/{key}.lean" for key in
               ("Core", "Perimeter", "Locks", "Invariants", "Backing", "Trace", model)]
    inputs += [ROOT / "search" / f for f in ("solver.py", "step.smt2", "certificate.py", "export.py")]
    inputs += [ROOT / f for f in extra]
    record = {
        "version": 1, "advisory": ref["pin"], "class": cls["pin"],
        "assetUnit": unit, "principalUnit": "USD millions", "assumptions": assumptions,
        "sourceSHA256": {str(p.relative_to(ROOT.parent)): digest(p) for p in inputs},
        "queries": checks, "scenarios": scenarios, "trials": rows,
    }
    return record


def save_or_check(record, write):
    path = ROOT / "checked" / (record["advisory"].split("@")[0] + ".json")
    # One line per trial. Keep diffs localized without duplicating empty fields in prose.
    chunks = []
    for key, val in record.items():
        if key in ("scenarios", "trials"):
            content = "[\n    " + ",\n    ".join(json.dumps(v, sort_keys=True) for v in val) + "\n  ]"
        else:
            content = json.dumps(val, indent=2, sort_keys=True).replace("\n", "\n  ")
        chunks.append(f"  {json.dumps(key)}: {content}")
    text = "{\n" + ",\n".join(chunks) + "\n}\n"
    if write:
        path.write_text(text)
    elif path.read_text() != text:
        raise ValueError(f"Stale or altered checked record {path.name}")
    print(f"{path.name}: {len(record['trials'])} Lean replays, {len(record['queries'])} Z3 queries")
