"""Compare the saved first search and the reported financing size after the freeze."""
import argparse
import json
import subprocess

from certificate import emit, trial
from export import digest, export, save_or_check
from retro import capture
from solver import ROOT, load, search

INPUT = ROOT / "fixtures/LVE-2026-0024.json"
RECEIPT = ROOT / "checked/first-search.json"
FREEZE = "224546e5dd975fb35ba8467f198360e10b9244dc"


def verify_lock():
    receipt = json.loads(RECEIPT.read_text())
    if receipt["head"] != FREEZE:
        raise ValueError("Unexpected model revision")
    for path, expected in receipt["frozen"].items():
        if digest(ROOT / path) != expected:
            raise ValueError(f"Frozen source changed: {path}")
    observed = capture(INPUT)
    if observed != {k: receipt[k] for k in observed}:
        raise ValueError("First search differs from saved observation. Check the Z3 version.")
    return receipt["searches"]


def generate():
    first = verify_lock()
    base = load(INPUT)
    result = first[-1]
    if result["status"] != "sat":
        raise ValueError("No retrospective witness")
    trials = [trial("firstResult", base, result["moves"], result["after"])]
    stats = {f"depth{s['depth']}": s["status"] for s in first}

    def solve(name, data, goal="fullDraw", depth=2, **options):
        ans = search(data, goal, depth, **options)
        stats[name] = ans["status"]
        if ans["status"] == "sat":
            trials.append(trial(name, data, ans["moves"], ans["after"]))
        return ans

    def scopes(**rules):
        return {**base, "rules": {**dict.fromkeys(base["rules"], False), **rules}}

    def facts(**values):
        return {**base, "deal": {**base["deal"], **values}}

    # Repeat the neutral search for the full reported amount under three scopes.
    full = solve("reportedDraw", base)
    ban = scopes(noUnrestricted=True)
    both = scopes(direct=True, onward=True)
    hard = scopes(direct=True, onward=True, inside=True, exclusive=True, designation=True)
    solve("noUnrestrictedDraw", ban)
    solve("allSendersDraw", both)
    solve("ordinaryControl", hard, "ordinary", depth=1)
    # Do not depend on earmarking capacity to a particular destination.
    alt = facts(specific=0, general=1)
    solve("generalOnly", alt)
    solve("banWithGeneral", {**alt, "rules": ban["rules"]})
    # Compare the identical first positive move and actual draw with counterfactuals.
    for name, data, reason, posted in (
        ("l2Stops", hard, "inside", 0),
        ("noCapacity", facts(specific=0), "specificCap", 0),
        ("lienFollows", facts(retainInside=True), "priorLien", 1),
        ("noCredit", facts(credit=0), "facility", 1),
    ):
        attempt = full["moves"]
        if solve(name, data, "any", fixed=attempt)["status"] != "unsat":
            raise ValueError(f"Unexpected replay {name}")
        prefix = []
        if posted:
            prefix = solve(name + "Prefix", data, "any", depth=1, fixed=attempt[:1])["after"]
        trials.append(trial(name, data, attempt, prefix, reason))
        for depth in (1, 2, 3):
            if solve(name + str(depth), data, "priming", depth)["status"] != "unsat":
                raise ValueError(f"Unexpected priming {name} at depth {depth}")
    return emit("RetroSearch", trials), stats


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    path = ROOT / "LVE/RetroSearch.lean"
    source, stats = generate()
    if args.write:
        path.write_text(source)
    elif source != path.read_text():
        raise SystemExit("Retrospective certificate differs from regenerated output")
    subprocess.run(["lake", "build"], cwd=ROOT, check=True)
    record = export("ExportRetro.lean", "LVE-2026-0024", "RetroSearch",
                    "one modeled IP lot, monetary value unknown", [
        "LVE-2026-0024@1 describes a private agreement. Actual basket amounts are unknown.",
        "One unit of assumed transfer capacity. No other capacity or pass-through is relied on.",
        "USD 50M is modeled financing availability, separate from IP quantity and valuation.",
        "The secured loan is one reported interpretation. Public accounts differ about preferred equity.",
        "The first objective requires some new secured debt. The full draw is a separate query.",
        "Controls vary only facts and the frozen covenant switches. No waiver is supplied."
    ], stats, ["search/compare.py", "search/retro.py", "checked/first-search.json",
               "LVE/Pluralsight.lean"])
    save_or_check(record, args.write)
    for name, status in stats.items():
        print(name, status)
    print(f"Z3 retrospective: {len(stats)} queries, {list(stats.values()).count('sat')} sat, "
          f"{list(stats.values()).count('unsat')} unsat")


if __name__ == "__main__":
    main()
