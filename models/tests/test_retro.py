import hashlib
import json
import subprocess

from compare import FREEZE, INPUT, RECEIPT, generate
from solver import ROOT, load, query
from test_perimeter import checked

RECEIPT_COMMIT = "a6f1ed1bf7007757433bc42d4a688d2acbc9b237"


def test_lock_and_first_search():
    saved = json.loads(RECEIPT.read_text())
    assert saved["head"] == FREEZE
    assert saved["fixture_sha256"] == hashlib.sha256(INPUT.read_bytes()).hexdigest()
    assert {"LVE/Core.lean", "LVE/Perimeter.lean", "LVE/Backing.lean", "search/solver.py",
            "search/step.smt2", "search/retro.py", "search/certificate.py"} <= saved["frozen"].keys()
    assert [s["status"] for s in saved["searches"]] == ["unsat", "sat"]
    data = load(INPUT)
    assert set(data) == {"deal", "rules"} and data["deal"]["ip"] == 1
    assert data["deal"]["credit"] == 50 and data["rules"]["direct"]
    for row in saved["searches"]:
        text = query(data, "priming", row["depth"])
        assert hashlib.sha256(text.encode()).hexdigest() == row["smt_sha256"]
        assert "pluralsight" not in text.lower() and "jcrew" not in text.lower()


def test_revision_order_if_git_history_is_available():
    def git(*args):
        return subprocess.check_output(["git", *args], cwd=ROOT)
    # Source archives lack Git metadata. The separate digest check still applies.
    if not (ROOT.parent / ".git").exists():
        return
    if subprocess.run(["git", "cat-file", "-e", FREEZE], cwd=ROOT, capture_output=True).returncode:
        return
    assert git("rev-parse", RECEIPT_COMMIT + "^").decode().strip() == FREEZE
    assert "LVE-2026-0024" not in git("ls-tree", "-r", "--name-only", FREEZE, "--", ".").decode()
    for p in (RECEIPT, INPUT):
        assert git("show", f"{RECEIPT_COMMIT}:models/{p.relative_to(ROOT)}") == p.read_bytes()
    for path in json.loads(RECEIPT.read_text())["frozen"]:
        assert git("show", f"{FREEZE}:models/{path}") == (ROOT / path).read_bytes()


def test_first_model_and_full_draw():
    source, stats = generate()
    assert (ROOT / "LVE/RetroSearch.lean").read_text() == source
    record = checked("LVE-2026-0024")
    assert record["queries"] == stats
    trials = {r["name"]: r for r in record["trials"]}
    first = trials["firstResult"]
    assert first["steps"][-1]["after"]["ip"]["debtInside"] == 1
    for name in ("reportedDraw", "noUnrestrictedDraw", "allSendersDraw", "generalOnly", "banWithGeneral"):
        t = trials[name]
        assert t["accepted"] == 2
        assert t["steps"][0]["ipSecured"] == 0
        assert t["steps"][0]["ipPrimed"] == 0
        b = t["steps"][1]["after"]["ip"]
        assert b["outside"] == 0 and b["pledgedInside"] == 1 and b["debtInside"] == 50
    assert trials["reportedDraw"]["proposed"] == trials["l2Stops"]["proposed"]
    assert trials["ordinaryControl"]["steps"][0]["after"]["ip"]["ordinary"] == 1
    for label, reason, step in (("l2Stops", "inside", 1), ("lienFollows", "priorLien", 2),
                                ("noCredit", "facility", 2), ("noCapacity", "specificCap", 1)):
        assert trials[label]["firstFailure"] == step
        assert trials[label]["reason"] == reason
        for horizon in "123":
            assert stats[label + horizon] == "unsat"
    rows = json.loads(subprocess.check_output(
        ["lake", "env", "lean", "--run", "ExportRetro.lean"], cwd=ROOT, text=True))
    assert len(rows) == len(trials)
    for row in rows:
        t = trials[row["name"]]
        assert row == {**record["scenarios"][t["scenario"]],
                       **{k: v for k, v in t.items() if k not in ("theorem", "scenario")}}
