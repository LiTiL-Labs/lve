"""Recover J.Crew title routes without a supplied path. Check every switch row."""
import argparse
import itertools

from certificate import emit, trial
from solver import ROOT, load, search
from export import export, save_or_check
import subprocess


def generate():
    base = load(ROOT / "fixtures/LVE-2026-0006.json")
    cases, stats, witnesses = [], {}, {}
    goals = {"direct": ("outside", 1, 100), "via": ("outside", 2, 250),
             "inside": ("inside", 1, 250), "ordinary": ("ordinary", 1, 1)}

    def check(name, data, target, depth, units, titles=True, expected=None, refusal=None):
        ans = search(data, target, depth, units, titles=titles)
        stats[name] = ans["status"]
        if ans["status"] == "sat":
            if refusal is not None:
                raise ValueError(f"Unexpected open route {name}")
            cases.append(trial(name, data, ans["moves"], ans["after"]))
        else:
            if expected is None or refusal is None:
                raise ValueError(f"Unexpected closed route {name}")
            moves, after = expected
            cases.append(trial(name, data, moves, after, refusal))
        return ans

    for a, b, c in itertools.product([False, True], repeat=3):
        bits = f"{int(a)}{int(b)}{int(c)}"
        data = {**base, "rules": {**base["rules"], "direct": a, "onward": b, "inside": c}}
        for label, goal in goals.items():
            reason = None
            if label == "direct" and a:
                reason = "direct"
            if label in {"inside", "via"} and c:
                reason = "inside"
            elif label == "via" and b:
                reason = "onward"
            # Replay the unchanged open witness under each tightened scope.
            expected = None
            if reason:
                ref = witnesses[label]
                expected = ref["moves"], ref["after"][:1 if reason == "onward" else 0]
            ans = check(f"row{bits}_{label}", data, *goal, titles=label != "ordinary",
                        expected=expected, refusal=reason)
            if bits == "000":
                witnesses[label] = ans

    # Explicit boundaries and a different reading of the same contract.
    ref = witnesses["via"]
    for amount in (101, 250):
        proposal = {**witnesses["direct"]["moves"][0], "g": amount}
        check(f"direct{amount}", base, "outside", 1, amount,
              expected=([proposal], []), refusal="generalCap")
    cash = {**base, "deal": {**base["deal"], "inKind": False}}
    ban = {**base, "rules": {**base["rules"], "noUnrestricted": True}}
    full = {**base, "rules": {**base["rules"], **dict.fromkeys(
        ("direct", "onward", "inside", "exclusive", "designation"), True)}}
    for name, data, why in (("cashOnly", cash, "cashOnly"), ("noOutside", ban, "noUnrestricted")):
        check(name, data, "outside", 2, 250,
              expected=(ref["moves"], ref["after"][:1]), refusal=why)
    check("retained", ban, "inside", 1, 250)
    check("l2OperatingLicense", full, "ordinary", 1, 1, titles=False)
    exclusive = {**witnesses["ordinary"]["moves"][0], "kind": 1}
    for label, data, refusal in (("licenseGap", base, None), ("licenseClosed", full, "exclusive")):
        ans = search(data, "impairment", 1, fixed=[exclusive])
        stats[label] = ans["status"]
        if (ans["status"] == "sat") != (refusal is None):
            raise ValueError(label)
        cases.append(trial(label, data, [exclusive], ans.get("after", []), refusal))
    for depth in (1, 2, 3):
        ans = search(full, "impairment", depth)
        stats[f"fullScope{depth}"] = ans["status"]
        if ans["status"] != "unsat":
            raise ValueError(f"L2 counterexample {ans}")
    return emit("JCrewSearch", cases), stats


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    path = ROOT / "LVE/JCrewSearch.lean"
    source, stats = generate()
    if args.write:
        path.write_text(source)
    elif source != path.read_text():
        raise SystemExit("J.Crew certificate differs from regenerated solver output")
    subprocess.run(["lake", "build"], check=True, cwd=ROOT)
    record = export("Export.lean", "LVE-2026-0006", "JCrewSearch", "USD millions", [
        "Fixed available capacity under sections 7.02(c)(iv) and (n). Shared general basket.",
        "In-kind proceeds qualify except in cashOnly. No additional headroom or recycling.",
        "Assume section 9.11(a)(ii) releases the lien on permitted exit from loan parties.",
        "Rows use direct, onward and inside bits, in that order. They test title only.",
        "The control is an ordinary nonexclusive operating license to the inside subsidiary.",
        "Full scope also covers exclusive rights and designation. No waiver in solver queries."
    ], stats, ["LVE/JCrew.lean", "search/jcrew.py"])
    save_or_check(record, args.write)
    for name, status in stats.items():
        print(name, status)
    print(f"Z3 J.Crew: {len(stats)} queries, {list(stats.values()).count('sat')} sat, "
          f"{list(stats.values()).count('unsat')} unsat")


if __name__ == "__main__":
    main()
