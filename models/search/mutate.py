#!/usr/bin/env python3
"""Mutation test for the LVE M1 Lean model.

Each mutation weakens one safeguard or one accounting rule. A non-circular
safety theorem should stop compiling. A mutation that still builds means the
theorem did not depend on that rule.
"""
import shutil
import subprocess
import sys
from pathlib import Path

SRC = Path(__file__).resolve().parent.parent
WORK = SRC / ".local" / "mutants"
LAKE = str(Path.home() / ".elan/bin/lake")

# (id, file, old, new, what it weakens)
MUTATIONS = [
    ("L2-no-inside", "LVE/Core.lean",
     "{ allSenders with inside := true, exclusive := true, designation := true }",
     "{ allSenders with inside := false, exclusive := true, designation := true }",
     "L2 forgets inside non-guarantors (the Pluralsight gap)"),
    ("L2-no-exclusive", "LVE/Core.lean",
     "{ allSenders with inside := true, exclusive := true, designation := true }",
     "{ allSenders with inside := true, exclusive := false, designation := true }",
     "L2 forgets exclusive licenses"),
    ("L2-no-designation", "LVE/Core.lean",
     "{ allSenders with inside := true, exclusive := true, designation := true }",
     "{ allSenders with inside := true, exclusive := true, designation := false }",
     "L2 forgets redesignating a guarantor as unrestricted"),
    ("L2-no-onward", "LVE/Core.lean",
     "def allSenders : Rules := { l1 with onward := true }",
     "def allSenders : Rules := { l1 with onward := false }",
     "L2 forgets onward transfers by the inside subsidiary"),
    ("no-basket-debit", "LVE/Core.lean",
     "general := s.general - m.spendGeneral, credit",
     "general := s.general, credit",
     "general basket is never used up (capacity can be reused)"),
    ("title-created", "LVE/Core.lean",
     "{ b with home := b.home - g, outside := b.outside + g }",
     "{ b with outside := b.outside + g }",
     "direct transfer creates title instead of moving it"),
    ("pledge-unbacked", "LVE/Perimeter.lean",
     "need (b.pledgedInside + q ≤ b.inside) .encumbered",
     "none",
     "inside sub can pledge IP it never received"),
    ("onward-unfunded", "LVE/Perimeter.lean",
     "need (n ≤ b.specific ∧ g ≤ b.general) .ownership <+>",
     "",
     "inside sub can pass on IP it never received"),
    ("waiver-ignored", "LVE/Perimeter.lean",
     "need (r.entrenched = false ∨ s.relaxed = true ∨ votes.unanimous = true) .affected",
     "none",
     "L3 entrenchment does nothing"),
]


def build(path: Path) -> tuple[bool, str]:
    p = subprocess.run([LAKE, "build"], cwd=path, capture_output=True, text=True, timeout=900)
    out = (p.stdout + p.stderr)
    errs = [l for l in out.splitlines() if "error:" in l]
    return p.returncode == 0, (errs[0][:220] if errs else "")


def main() -> int:
    if WORK.exists():
        shutil.rmtree(WORK)
    WORK.mkdir(parents=True)
    ok, _ = build(SRC)
    print(f"baseline builds: {ok}")
    killed = 0
    for mid, rel, old, new, why in MUTATIONS:
        dst = WORK / mid
        shutil.copytree(SRC, dst, ignore=shutil.ignore_patterns(".local", ".lake", ".pytest_cache", "__pycache__"))
        f = dst / rel
        text = f.read_text()
        if text.count(old) != 1:
            print(f"{mid:18s} SKIPPED (pattern matched {text.count(old)} times)")
            continue
        f.write_text(text.replace(old, new))
        built, err = build(dst)
        status = "SURVIVED (weak)" if built else "KILLED (good)"
        killed += 0 if built else 1
        print(f"{mid:18s} {status:16s} {why}\n{'':18s} first error: {err}")
        shutil.rmtree(dst)
    print(f"killed {killed}/{len(MUTATIONS)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
