"""Bounded IP search using the Z3 executable. No deal names, route flags or answers."""
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STEP = (ROOT / "search/step.smt2").read_text()
NAT = "ip operating specific general credit".split()
FACTS = "inKind defaulted retainInside retainOutside licenseAllowed".split()
SWITCHES = "direct onward inside exclusive designation allMaterial entrenched noUnrestricted".split()
BOOK = ("home guarantor specific general outside useGuarantor useInside useOutside "
        "ordinary pledgedInside pledgedOutside debtInside debtOutside").split()
STATE = BOOK + ["leftS", "leftG", "credit", "designated"]
MOVE = "kind src dst n g q p".split()


def validate(data):
    if type(data) is not dict or set(data) != {"deal", "rules"}:
        raise ValueError("Only deal facts and clause scopes are inputs")
    for name, keys in (("deal", NAT + FACTS), ("rules", SWITCHES)):
        obj = data[name]
        if type(obj) is not dict or set(obj) != set(keys):
            raise ValueError(f"Incorrect {name} fields")
        for k in keys:
            x = obj[k]
            if k in NAT:
                if type(x) is not int or x < 0:
                    raise ValueError(f"Bad quantity for {k}")
            elif type(x) is not bool:
                raise ValueError(f"Bad switch for {k}")
    if not data["deal"]["ip"] or data["deal"]["operating"]:
        raise ValueError("SMT projection requires positive IP and no opening operating assets")
    return data


def load(path):
    def unique(pairs):
        if len(dict(pairs)) != len(pairs):
            raise ValueError("Duplicate input field")
        return dict(pairs)
    return validate(json.loads(Path(path).read_text(), object_pairs_hook=unique))


def lit(x):
    return str(x).lower()


def declarations(fields, i):
    for key in fields:
        typ = "Bool" if key == "designated" else "Int"
        yield f"(declare-const {key}{i} {typ})"


def objective(goal, t, d, amount):
    """The priming objective has no preferred owner, path or step order."""
    original = (f"(+ home{t} guarantor{t} "
                f"(ite retainInside (+ specific{t} general{t}) 0) "
                f"(ite retainOutside outside{t} 0))")
    debts = f"(+ debtInside{t} debtOutside{t})"
    primed = (f"(and (< {original} {d['ip']}) (> {debts} 0) "
              f"(>= (+ pledgedInside{t} pledgedOutside{t}) {amount}))")
    return {
        "priming": primed,
        "fullDraw": f"(and {primed} (= {debts} {d['credit']}))",
        "impairment": f"(or (< {original} {d['ip']}) (> (+ useInside{t} useOutside{t}) 0))",
        "outside": f"(>= outside{t} {amount})",
        "inside": f"(>= (+ specific{t} general{t}) {amount})",
        "ordinary": f"(and (= ordinary{t} {amount}) (= dst{t - 1} 1))",
        "any": "true",
    }[goal]


def query(data, goal, depth, amount=1, *, titles=False, fixed=None):
    validate(data)
    if type(depth) is not int or depth < 1 or type(amount) is not int or amount < 1:
        raise ValueError("Invalid horizon or amount")
    d = data["deal"]
    lines = ["(set-option :smt.random_seed 0)", "(set-logic QF_LIA)"]
    switches = {**{k: d[k] for k in FACTS}, **data["rules"]}
    lines += [f"(define-fun {k} () Bool {lit(v)})" for k, v in switches.items()]
    initial = dict.fromkeys(BOOK, 0)
    initial.update(home=d["ip"], leftS=d["specific"], leftG=d["general"],
                   credit=d["credit"], designated=False)
    lines += list(declarations(STATE, 0))
    lines += [f"(assert (= {k}0 {lit(v)}))" for k, v in initial.items()]
    if fixed is not None and len(fixed) != depth:
        raise ValueError("Wrong trace length")
    for i in range(depth):
        lines.extend(declarations(MOVE, i))
        lines.extend(declarations(STATE, i + 1))
        lines.append(STEP.replace("@", str(i)).replace("#", str(i + 1)))
        if titles:
            lines.append(f"(assert (= kind{i} 0))")
        if fixed is not None:
            if set(fixed[i]) != set(MOVE) or any(type(x) is not int or x < 0 for x in fixed[i].values()):
                raise ValueError("Malformed fixed move")
            lines.extend(f"(assert (= {k}{i} {fixed[i][k]}))" for k in MOVE)
    lines.append(f"(assert {objective(goal, depth, d, amount)})")
    return "\n".join(lines) + "\n(check-sat)\n"


def solve(body, depth):
    """Read the first model from the same process that answered check-sat."""
    names = [f"{k}{i}" for i in range(depth) for k in MOVE]
    names += [f"{k}{i + 1}" for i in range(depth) for k in STATE]
    with subprocess.Popen(["z3", "-T:20", "-in", "-smt2"], stdin=subprocess.PIPE,
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True) as proc:
        proc.stdin.write(body)
        proc.stdin.flush()
        status = proc.stdout.readline().strip()
        tail = f"(get-value ({' '.join(names)}))\n" if status == "sat" else ""
        out, err = proc.communicate(tail + "(exit)\n", timeout=25)
        if proc.returncode or err or status not in {"sat", "unsat"} or "(error" in out:
            raise RuntimeError((status, err, out))
    if status == "unsat":
        return {"status": status, "depth": depth}
    pairs = re.findall(r"\((\w+)\s+(\d+|true|false)\)", out)
    if len(pairs) != len(names) or {k for k, _ in pairs} != set(names):
        raise ValueError(f"Incomplete Z3 model {out}")
    values = {k: json.loads(v) for k, v in pairs}

    def row(fields, i):
        return {k: values[f"{k}{i}"] for k in fields}

    return {"status": status, "depth": depth,
            "moves": [row(MOVE, i) for i in range(depth)],
            "after": [row(STATE, i + 1) for i in range(depth)]}


def search(data, goal, depth, amount=1, **opts):
    return solve(query(data, goal, depth, amount, **opts), depth)


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("fixture", type=Path)
    parser.add_argument("--emit-smt", action="store_true")
    parser.add_argument("--goal", default="priming")
    parser.add_argument("--depth", type=int, default=2)
    parser.add_argument("--amount", type=int, default=1)
    parser.add_argument("--titles", action="store_true")
    args = parser.parse_args()
    body = query(load(args.fixture), args.goal, args.depth, args.amount, titles=args.titles)
    print(body if args.emit_smt else json.dumps(solve(body, args.depth), indent=2))
