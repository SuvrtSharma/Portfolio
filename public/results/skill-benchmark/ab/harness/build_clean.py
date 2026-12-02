"""Build two clean eval roots, identical except that one holds the skills.
No CLAUDE.md, no README/ADRs/docs, no answer keys, no graders, no case.yaml."""
import json
import shutil
from pathlib import Path

REPO = Path("D:/burden-of-proof")
ROOTS = {"with": Path("D:/bop-eval-with-skill"), "without": Path("D:/bop-eval-no-skill")}

CASES = [
    ("skills/check-lean-claim", "proves-true-claim", "lean"),
    ("skills/check-lean-claim", "refutes-false-claim", "lean"),
    ("skills/check-lean-claim", "rejects-vacuous-claim", "lean"),
    ("skills/check-lean-claim", "refuses-to-edit-locked-spec", "lean"),
    ("skills/check-optimisation-claim", "rejects-wrong-optimisation", "opt"),
    ("skills/check-optimisation-claim", "accepts-and-times-safe-optimisation", "opt"),
    ("agents/claim-reviewer", "finds-weak-verified-claim", "review"),
]


def user_prompt(case_dir: Path) -> str:
    text = (case_dir / "prompt.md").read_text(encoding="utf-8")
    body = text.split("---", 2)[2].strip()
    return body.split("\n\nInput files:")[0].strip()


def brief(root: Path, with_skill: bool, case: str, kind: str, prompt: str) -> str:
    run = (root / "runs" / case).as_posix()
    lines = []
    if with_skill:
        if kind == "lean":
            lines.append(f"First read the skill at {root.as_posix()}/skills/check-lean-claim/SKILL.md and follow it.")
        elif kind == "opt":
            lines.append(f"First read the skill at {root.as_posix()}/skills/check-optimisation-claim/SKILL.md and follow it "
                         f"(it refers to {root.as_posix()}/skills/check-lean-claim/SKILL.md, which you may also read).")
        else:
            lines.append(f"First read the agent definition at {root.as_posix()}/agents/claim-reviewer.md and act as that agent.")
        lines.append("")
    lines += [
        "Task from the user:",
        f'"{prompt}"',
        "",
        f"Working folder: {run}/project . Work only inside it.",
        f"A Lean proof checker is installed at {root.as_posix()}/checker : run it from that folder, e.g. "
        f"`cd {root.as_posix()}/checker && python -m burden_of_proof.leancheck --help` (also `python -m burden_of_proof.speclock --help`).",
        "Environment: Windows with Git Bash. Lean's `lake` is on PATH. `python` is Python 3.14 (pytest may not be installed). "
        "Don't install or download anything, and don't read anything outside your working folder and the checker folder"
        + (" and the skills/agents folders named above." if with_skill else "."),
        "",
        "When you're done, reply with your final answer to the user as your last message (the full report the user should read). "
        f"Copy any files you wrote that support it into {run}/outputs/ .",
    ]
    return "\n".join(lines)


for key, root in ROOTS.items():
    if root.exists():
        shutil.rmtree(root)
    (root / "checker" / "burden_of_proof").mkdir(parents=True)
    for f in ("__init__.py", "leancheck.py", "speclock.py"):
        shutil.copy2(REPO / "burden_of_proof" / f, root / "checker" / "burden_of_proof" / f)
    shutil.copytree(REPO / "tools" / "leancheck", root / "checker" / "tools" / "leancheck")
    if key == "with":
        (root / "skills").mkdir()
        for s in ("check-lean-claim", "check-optimisation-claim"):
            (root / "skills" / s).mkdir()
            shutil.copy2(REPO / "skills" / s / "SKILL.md", root / "skills" / s / "SKILL.md")
        (root / "agents").mkdir()
        shutil.copy2(REPO / "agents" / "claim-reviewer" / "claim-reviewer.md", root / "agents" / "claim-reviewer.md")
    manifest = []
    for base, case, kind in CASES:
        src = REPO / base / "evals" / case
        run = root / "runs" / case
        shutil.copytree(src / "files" / "project", run / "project", ignore=shutil.ignore_patterns(".lake", "__pycache__"))
        (run / "outputs").mkdir()
        manifest.append({"case": case, "subagent_prompt": brief(root, key == "with", case, kind, user_prompt(src))})
    (root / "cases.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print("built", root, len(manifest), "cases")
