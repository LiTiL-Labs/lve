"""Cross-check closed forms proved in Lean against the frozen fixed-rule SMT encoding."""
import itertools
import subprocess

import pytest

from solver import ROOT, load, query


BASE = load(ROOT / "fixtures/LVE-2026-0006.json")


def variant(rules, **facts):
    return {"deal": {**BASE["deal"], **facts}, "rules": {**BASE["rules"], **rules}}


def combinations(*names):
    for bits in itertools.product([False, True], repeat=len(names)):
        yield dict(zip(names, bits))


def verify_all(cases, label, count):
    assert len(cases) == count
    # Each formula declares its own constants and has exactly one check-sat.
    text = "(reset)\n".join(formula for _, formula, _ in cases)
    answers = subprocess.run(["z3", "-in", "-smt2"], input=text, capture_output=True,
                             text=True, timeout=90, check=True)
    assert not answers.stderr, answers.stderr
    results = answers.stdout.splitlines()
    assert len(results) == count
    for (facts, _, expected), actual in zip(cases, results):
        assert actual == ("sat" if expected else "unsat"), (facts, actual, expected)
    print(f"{label}: {count} cases, {results.count('sat')} sat, {results.count('unsat')} unsat")


def test_scope_truth_table():
    # LVE.jcrew_coverage_iff. Two steps include designation after a transfer.
    # A one-action counterexample can coexist with an ordinary license.
    cases = []
    for r in combinations("direct", "onward", "inside", "exclusive", "designation", "noUnrestricted"):
        covered = r["inside"] and r["exclusive"] and (
            r["noUnrestricted"] or (r["direct"] and r["designation"]))
        cases.append((r, query(variant(r), "impairment", 2), not covered))
    verify_all(cases, "IP protection", 64)


def test_outside_250_truth_table():
    # LVE.cayman_250_iff. Check both a combined contribution and room to split it.
    cases = []
    for r in combinations("direct", "onward", "inside", "noUnrestricted"):
        for d in combinations("inKind", "defaulted"):
            possible = (d["inKind"] and not d["defaulted"] and not r["onward"]
                        and not r["inside"] and not r["noUnrestricted"])
            for depth in (2, 4):
                formula = query(variant(r, **d), "outside", depth, 250, titles=True)
                cases.append(((r, d, depth), formula, possible))
    verify_all(cases, "Outside title", 128)


def test_inside_financing_truth_table():
    # LVE.Pluralsight.no_unrestricted_priming_iff. Vary each independent input.
    cases = []
    for ip, specific, general, credit, retained in itertools.product(
            [1, 2], [0, 1], [0, 1], [0, 50], [False, True]):
        data = variant({"noUnrestricted": True}, ip=ip, specific=specific, general=general,
                       credit=credit, retainInside=retained)
        possible = ip > 0 and specific + general > 0 and credit > 0 and not retained
        cases.append((data, query(data, "priming", 2), possible))
    verify_all(cases, "Restricted financing", 32)


def test_empty_ip_is_outside_smt_domain():
    # Lean quantifies over zero stock too. The frozen IP search requires a positive lot.
    with pytest.raises(ValueError, match="requires positive IP"):
        query(variant({"noUnrestricted": True}, ip=0, credit=50), "priming", 2)
