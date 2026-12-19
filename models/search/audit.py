"""Query Lean for dependencies of every public theorem after building the package."""
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ALLOWED = {"propext", "Classical.choice", "Quot.sound"}


def inventory():
    entries = {}
    for path in sorted((ROOT / "LVE").glob("*.lean")):
        text = path.read_text()
        if re.search(r"\b(sorry|admit|axiom|unsafe|native_decide|implemented_by|extern)\b", text):
            raise ValueError(f"Untrusted proof escape in {path}")
        namespace, = re.findall(r"^namespace ([\w.]+)$", text, re.M)
        for m in re.finditer(r"^(?:@\[simp\] )?theorem (\w+)\b", text, re.M):
            name = namespace + "." + m.group(1)
            entries[name] = f"{path.relative_to(ROOT)}:{text.count(chr(10), 0, m.start()) + 1}"
    if not entries:
        raise ValueError("No theorems")
    return entries


def audit():
    names = inventory()
    program = "import LVE\n" + "".join(f"#print axioms {name}\n" for name in names)
    proc = subprocess.run(["lake", "env", "lean", "--stdin"], input=program, cwd=ROOT,
                          stdout=subprocess.PIPE, text=True, check=False)
    if proc.returncode:
        raise RuntimeError(proc.stdout)
    deps = {}
    for name, axioms in re.findall(
            r"'([\w.]+)' (?:does not depend on any axioms|depends on axioms: \[([^\]]*)\])",
            proc.stdout):
        used = set(axioms.split(", ")) if axioms else set()
        if not used <= ALLOWED:
            raise ValueError(f"{name}: {used - ALLOWED}")
        deps[name] = sorted(used)
    if deps.keys() != names.keys():
        raise ValueError(f"Missing audit results {names.keys() - deps.keys()}")
    return {name: {"location": location, "dependencies": deps[name]} for name, location in names.items()}


if __name__ == "__main__":
    rows = audit()
    for name, row in rows.items():
        print(row["location"], name, ", ".join(row["dependencies"]) or "no axioms")
    print(f"Lean: {len(rows)} public theorems, 0 placeholders, 0 nonstandard dependencies")
