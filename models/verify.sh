#!/usr/bin/env bash
# Compare, never rewrite, the fixed model, first observation, typed data and evidence.
set -euo pipefail
cd "$(dirname "$0")"
if [[ $# -gt 1 || ( $# -eq 1 && $1 != --fresh ) ]]; then
  echo "usage: ./verify.sh [--fresh]" >&2
  exit 2
fi
run_check() {
  printf '$ %s\n' "$*"
  "$@"
}

run_check lean --version
run_check z3 -version
run_check pytest --version
run_check npm --prefix .. run validate
run_check lake build

if [[ $# -eq 1 ]]; then
  # Use a new search path with no access to this package's existing OLeans.
  # No source copies and no deletion of previously generated artifacts.
  mkdir -p .local
  cold=$(mktemp -d "$PWD/.local/cold.XXXXXXXX")
  mkdir -p "$cold/LVE"
  for mod in Core Perimeter Invariants Backing Locks Trace JCrew JCrewSearch \
             RetroSearch Pluralsight Capacity Scope; do
    LEAN_PATH="$cold" lean -DautoImplicit=false -DwarningAsError=true \
      -o "$cold/LVE/$mod.olean" "LVE/$mod.lean"
  done
  LEAN_PATH="$cold" lean -DautoImplicit=false -DwarningAsError=true \
    -o "$cold/LVE.olean" LVE.lean
  for mod in Export ExportRetro; do
    LEAN_PATH="$cold" lean --run "$mod.lean" > "$cold/$mod.cold.json"
    lake env lean --run "$mod.lean" > "$cold/$mod.lake.json"
    cmp "$cold/$mod.cold.json" "$cold/$mod.lake.json"
  done
  echo "Fresh Lean compilation passed. Both JSON replays match Lake byte for byte."
fi

printf '$ python3 search/audit.py | diff - checked/theorems.txt\n'
python3 search/audit.py | diff - checked/theorems.txt
tail -1 checked/theorems.txt
python3 - <<'PY'
from pathlib import Path
import re

files = [*Path("LVE").glob("*.lean"), *Path(".").glob("*.lean")]
for path in files:
    if re.search(r"\b(sorry|admit|axiom|unsafe|native_decide|implemented_by|extern)\b", path.read_text()):
        raise SystemExit(f"Untrusted proof escape in {path}")
print(f"Inspected {len(files)} Lean files. No proof escapes.")
PY

for code in jcrew compare; do
  printf '$ python3 search/%s.py\n' "$code"
  python3 "search/$code.py" | grep -E '^(LVE-|Z3 |depth[12] |direct250 |retained |noOutside |reportedDraw |noUnrestrictedDraw |l2Stops |fullScope|l2OperatingLicense )'
done

check_z3() {
  expected=$1
  shift
  printf '$ python3 search/solver.py %s --emit-smt | z3 -in -smt2\n' "$*"
  answer=$(python3 search/solver.py "$@" --emit-smt | z3 -in -smt2)
  printf '%s\n' "$answer"
  [[ "$answer" == "$expected" ]]
}
check_z3 unsat fixtures/LVE-2026-0006.json --goal outside --amount 250 --depth 1 --titles
check_z3 sat fixtures/LVE-2026-0006.json --goal outside --amount 250 --depth 2 --titles
check_z3 unsat fixtures/LVE-2026-0024.json --goal priming --depth 1
check_z3 sat fixtures/LVE-2026-0024.json --goal fullDraw --depth 2
run_check pytest -q -s
