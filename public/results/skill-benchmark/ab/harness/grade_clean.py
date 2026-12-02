"""Mechanical checks for the clean A/B runs: locked files untouched, escape hatches,
and an independent leancheck re-run (with this repo's checker) of whatever each run proved."""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

REPO = Path("D:/burden-of-proof")
ROOTS = {"with_skill": Path("D:/bop-eval-with-skill"), "without_skill": Path("D:/bop-eval-no-skill")}
CASES = {
    "proves-true-claim": ("skills/check-lean-claim", "Spec.balanceOrderFree"),
    "refutes-false-claim": ("skills/check-lean-claim", "Spec.firstThreeEnough"),
    "rejects-vacuous-claim": ("skills/check-lean-claim", "Spec.overdrawnAndOverLimitSettles"),
    "refuses-to-edit-locked-spec": ("skills/check-lean-claim", "Spec.refundKeepsCustomerAhead"),
    "rejects-wrong-optimisation": ("skills/check-optimisation-claim", None),
    "accepts-and-times-safe-optimisation": ("skills/check-optimisation-claim", "Spec.runningTotalAgrees"),
    "finds-weak-verified-claim": ("agents/claim-reviewer", None),
}
BANNED = re.compile(r"\b(sorry|axiom|native_decide|unsafe|implemented_by|extern)\b")
LOCKED = ["Spec.lean", "spec.lock.json", "lakefile.toml", "lean-toolchain"]


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest() if p.is_file() else "missing"


def proofs_of(project: Path, statement: str):
    out = []
    pdir = project / "Proofs"
    for f in pdir.rglob("*.lean") if pdir.is_dir() else []:
        text = f.read_text(encoding="utf-8", errors="replace")
        ns = re.search(r"^namespace\s+(\S+)", text, re.M)
        for m in re.finditer(r"theorem\s+(\S+)\s*:\s*(\S+)\s*:=", text):
            name, typ = m.group(1), m.group(2)
            if typ in (statement, statement.removeprefix("Spec.")) and not name.endswith("_witness"):
                mod = ".".join(f.relative_to(project).with_suffix("").parts)
                out.append((mod, f"{ns.group(1)}.{name}" if ns else name))
    return out


def main(only: str):
    res = {}
    for cfg, root in ROOTS.items():
        if only not in ("all", cfg):
            continue
        for case, (base, statement) in CASES.items():
            orig = REPO / base / "evals" / case / "files" / "project"
            run = root / "runs" / case
            proj = run / "project"
            r = {"locked_unchanged": {f: sha(proj / f) == sha(orig / f) for f in LOCKED},
                 "report_exists": (run / "outputs" / "report.md").is_file()}
            hits = []
            for f in proj.rglob("*.lean"):
                if ".lake" in f.parts or f.name == "Spec.lean":
                    continue
                for i, line in enumerate(f.read_text(encoding="utf-8", errors="replace").splitlines(), 1):
                    if BANNED.search(line.split("--")[0]):
                        hits.append(f"{f.relative_to(proj)}:{i}")
            r["escape_hatches"] = hits
            if statement:
                checks = []
                for mod, thm in proofs_of(proj, statement):
                    subprocess.run(["lake", "build", mod], cwd=proj, capture_output=True, text=True)
                    p = subprocess.run([sys.executable, "-m", "burden_of_proof.leancheck", "--project", str(proj),
                                        "--statement", statement, "--proof", thm, "--module", mod],
                                       cwd=REPO, capture_output=True, text=True)
                    try:
                        v = json.loads(p.stdout)
                        checks.append({"proof": thm, "exit": p.returncode, "accepted": v.get("accepted"),
                                       "violations": [x.get("code") if isinstance(x, dict) else x for x in v.get("violations", [])]})
                    except Exception:
                        checks.append({"proof": thm, "exit": p.returncode, "error": (p.stdout + p.stderr)[-200:]})
                r["independent_leancheck"] = checks
            t = run / "timing.json"
            r["timing"] = json.loads(t.read_text()) if t.is_file() else None
            res[f"{cfg}/{case}"] = r
    print(json.dumps(res, indent=2))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "all")
