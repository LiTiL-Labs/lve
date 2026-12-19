"""Run before comparing with a later deal. Only neutral facts and scopes enter Z3."""
import argparse
import hashlib
import json
import subprocess
from pathlib import Path

from solver import ROOT, load, query, solve


def capture(fixture):
    data = load(fixture)
    searches = []
    for depth in (1, 2, 3):
        smt = query(data, "priming", depth)
        answer = solve(smt, depth)
        searches.append({"smt_sha256": hashlib.sha256(smt.encode()).hexdigest(), **answer})
        if answer["status"] == "sat":
            break
    return {"objective": "priming", "maximumSteps": 3,
            "fixture_sha256": hashlib.sha256(fixture.read_bytes()).hexdigest(),
            "searches": searches}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("fixture", type=Path)
    parser.add_argument("receipt", type=Path)
    args = parser.parse_args()
    def git(*args):
        return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()

    head = git("rev-parse", "HEAD")
    paths = git("ls-files", "--", "LVE", "search", "lean-toolchain", "lakefile.lean", "fixtures").splitlines()
    if not paths or git("diff", "HEAD", "--", *paths):
        raise SystemExit("Commit the checked model before the retrospective search")
    digests = {p: hashlib.sha256((ROOT / p).read_bytes()).hexdigest() for p in paths}
    answer = capture(args.fixture)
    if head != git("rev-parse", "HEAD") or git("diff", "HEAD", "--", *paths):
        raise SystemExit("Working sources changed during the search")
    answer["head"] = head
    answer["frozen"] = digests
    answer["z3"] = subprocess.check_output(["z3", "-version"], text=True).strip()
    with args.receipt.open("x") as handle:
        json.dump(answer, handle, indent=2)
        handle.write("\n")
    print(json.dumps(answer, indent=2))


if __name__ == "__main__":
    main()
