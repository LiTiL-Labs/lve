import hashlib
import json
import subprocess
from copy import deepcopy

import pytest
from jsonschema import Draft202012Validator

from audit import audit
from certificate import action, state
from jcrew import generate
from solver import ROOT, load, query, search, validate


FIXTURE = ROOT / "fixtures/LVE-2026-0006.json"
BASE = load(FIXTURE)


def fixture(*, rules=None, **facts):
    return {"deal": {**BASE["deal"], **facts}, "rules": {**BASE["rules"], **(rules or {})}}


def checked(advisory):
    record = json.loads((ROOT / f"checked/{advisory}.json").read_text())
    schema = json.loads((ROOT / "schema/checked-model-v1.json").read_text())
    Draft202012Validator.check_schema(schema)
    Draft202012Validator(schema).validate(record)
    assert record["advisory"] == advisory + "@1"
    for path, digest in record["sourceSHA256"].items():
        assert hashlib.sha256((ROOT.parent / path).read_bytes()).hexdigest() == digest
    assert len(record["trials"]) == len({t["name"] for t in record["trials"]})
    for trial in record["trials"]:
        scenario = record["scenarios"][trial["scenario"]]
        d = scenario["deal"]
        old = scenario["opening"]
        assert len(trial["steps"]) == trial["accepted"] + int(trial["reason"] is not None)
        assert trial["firstFailure"] == (trial["accepted"] + 1 if trial["reason"] else None)
        assert trial["steps"][-1]["refusal"] == trial["reason"]
        for i, step in enumerate(trial["steps"]):
            assert step["action"] == trial["proposed"][i]
            s = step["after"]
            if step["refusal"] is not None:
                assert i == trial["accepted"] and s == old
            b = s["ip"]
            inside = b["specific"] + b["general"]
            lp = b["home"] + b["guarantor"]
            assert lp + inside + b["outside"] == d["ip"]
            assert inside + b["outside"] + s["specific"] + s["general"] == d["specific"] + d["general"]
            assert b["debtInside"] + b["debtOutside"] + s["credit"] == d["credit"]
            assert step["ipSecured"] == lp + d["retainInside"] * inside + d["retainOutside"] * b["outside"]
            assert step["ipPrimed"] == b["pledgedInside"] + b["pledgedOutside"]
            assert step["ipPrimed"] + step["ipSecured"] <= d["ip"]
            old = s
    return record


def test_jcrew_from_solver_to_lean():
    source, stats = generate()
    assert source == (ROOT / "LVE/JCrewSearch.lean").read_text()
    record = checked("LVE-2026-0006")
    assert stats == record["queries"]
    projected = json.loads(subprocess.check_output(
        ["lake", "env", "lean", "--run", "Export.lean"], cwd=ROOT, text=True))
    assert len(projected) == len(record["trials"])
    for row, trial in zip(projected, record["trials"]):
        scenario = record["scenarios"][trial["scenario"]]
        assert row == {**scenario, **{k: v for k, v in trial.items() if k not in ("theorem", "scenario")}}
        assert stats[row["name"]] == ("unsat" if row["reason"] else "sat")


@pytest.mark.parametrize("i", range(8))
def test_title_matrix_and_control(i):
    rows = {t["name"]: t for t in json.loads(
        (ROOT / "checked/LVE-2026-0006.json").read_text())["trials"]}
    key = f"row{i:03b}_"
    assert rows[key + "direct"]["reason"] == ("direct" if i & 4 else None)
    assert rows[key + "inside"]["reason"] == ("inside" if i & 1 else None)
    via = rows[key + "via"]
    assert via["reason"] == ("inside" if i & 1 else "onward" if i & 2 else None)
    assert via["firstFailure"] == (1 if i & 1 else 2 if i & 2 else None)
    assert via["proposed"] == rows["row000_via"]["proposed"]
    ordinary = rows[key + "ordinary"]
    assert ordinary["steps"][0]["after"]["ip"]["ordinary"] == 1
    assert ordinary["proposed"][0]["act"]["move"]["license"]["dst"] == "inside"


def test_z3_cli_boundary():
    for amount in (99, 100, 101, 250):
        body = query(BASE, "outside", 1, amount, titles=True)
        result = subprocess.check_output(["z3", "-in"], input=body, text=True).strip()
        assert result == ("sat" if amount <= 100 else "unsat")


def test_repeated_capacity_and_partial_spending():
    def transfer(src, dst, n, g):
        return dict(kind=0, src=src, dst=dst, n=n, g=g, q=0, p=0)

    path = [transfer(0, 2, 0, 10), transfer(0, 1, 150, 90),
            transfer(1, 2, 50, 10), transfer(1, 2, 100, 80)]
    assert search(BASE, "outside", 4, 250, fixed=path)["status"] == "sat"
    for extra in (transfer(0, 1, 1, 0), transfer(0, 2, 0, 1), transfer(1, 2, 1, 0)):
        assert search(BASE, "any", 5, fixed=path + [extra])["status"] == "unsat"


def test_borrowing_can_need_a_third_step():
    d = fixture(ip=1, specific=1, general=0, credit=7, retainInside=True)
    assert search(d, "priming", 2)["status"] == "unsat"
    found = search(d, "fullDraw", 3)
    assert found["status"] == "sat"
    assert found["after"][-1]["debtOutside"] == 7
    assert search(d, "fullDraw", 3, amount=2)["status"] == "unsat"
    d["deal"]["inKind"] = False
    assert search(d, "priming", 3)["status"] == "unsat"


def test_designation_and_default_are_material():
    d = fixture(ip=1, specific=0, general=1, credit=7, rules={"inside": True, "direct": True})
    assert search(d, "priming", 2)["status"] == "unsat"
    assert [a["kind"] for a in search(d, "priming", 3)["moves"]] == [0, 4, 3]
    d["deal"]["defaulted"] = True
    assert search(d, "priming", 3)["status"] == "unsat"
    d["deal"]["defaulted"] = False
    d["rules"]["designation"] = True
    assert search(d, "priming", 3)["status"] == "unsat"


def test_financing_inputs_are_distinct():
    d = fixture(ip=8, specific=6, general=0, credit=3, rules={"noUnrestricted": True})
    found = search(d, "fullDraw", 2, amount=6)
    assert found["after"][-1]["pledgedInside"] == 6
    assert found["after"][-1]["debtInside"] == 3
    assert search(d, "fullDraw", 2, amount=7)["status"] == "unsat"
    for key, value in (("credit", 0), ("retainInside", True), ("specific", 0)):
        changed = deepcopy(d)
        changed["deal"][key] = value
        assert search(changed, "priming", 3)["status"] == "unsat"


def test_reject_unknowns_and_malformed_witnesses():
    for attr in ("target", "path", "dealName", "expected", "collateralLienRetained"):
        with pytest.raises(ValueError):
            validate(fixture(**{attr: 1}))
    for n in (-1, 1.0, True, "1"):
        with pytest.raises(ValueError):
            validate(fixture(specific=n))
    sample = search(BASE, "outside", 2, 250)
    m = sample["moves"][0]
    for change in (dict(kind=8), dict(n=-1), dict(p=2), dict(dst=4), dict(n=0, g=0), dict(g=True)):
        with pytest.raises(ValueError):
            action({**m, **change})
    broken = sample["after"][0].copy()
    del broken["home"]
    with pytest.raises(ValueError):
        state(broken)


def test_false_witness_rejected_by_lean():
    sample = search(BASE, "outside", 2, 250)
    sample["after"][0]["home"] += 1
    moves = ", ".join(map(action, sample["moves"]))
    states = ", ".join(map(state, sample["after"]))
    # A forged intermediate balance followed by a correct final one must fail.
    code = f"""import LVE
open LVE LVE.JCrew
example : matchesTrace deal original (start deal) [{moves}] [{states}] = false := by decide
example : matchesTrace deal original (start deal) [{moves}] [] = false := by decide
"""
    subprocess.run(["lake", "env", "lean", "--stdin"], cwd=ROOT, input=code, text=True, check=True)


def test_public_proof_dependencies():
    names = audit()
    for path in (ROOT / "checked").glob("LVE-*.json"):
        for trial in json.loads(path.read_text())["trials"]:
            assert trial["theorem"] in names
    assert {"LVE.title_conserved", "LVE.l2_protects_ip", "LVE.l3_without_unanimity",
            "LVE.secured_borrowing_backed", "LVE.check_sound"} <= names.keys()
