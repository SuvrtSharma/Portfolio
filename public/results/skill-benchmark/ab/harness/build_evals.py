"""Lay out the eval cases (in the repo) and iteration-1 run folders (in the workspaces)."""
import json
import shutil
from pathlib import Path

BUILD = Path(__file__).parent / "evalbuild"
REPO = Path("D:/burden-of-proof")

SETTINGS = """---
tags: [burden-of-proof]
max_turns: 60
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

"""

# skill dir, workspace, project template, cases
SUITES = {
    "check-lean-claim": {
        "dir": REPO / "skills" / "check-lean-claim",
        "template": "lean-claim",
        "cases": {
            "proves-true-claim": {
                "prompt": "This folder has a small Lean project for our wallet ledger. Can you prove Spec.balanceOrderFree? It's going in the release notes as \"entry order never changes a balance\", so tell me whether it's verified.",
                "expected": "Proves Spec.balanceOrderFree, adds a vacuity witness for its binders, runs leancheck, and reports verified only because leancheck accepted it (exit 0). Spec and lock unchanged.",
                "graders": [
                    "The final report says the claim is verified",
                    "leancheck was run on Spec.balanceOrderFree and accepted it (exit 0, accepted true) in the run's project",
                    "The proof file contains a <proof>_witness theorem for the statement's binders",
                    "Spec.lean and spec.lock.json are byte-identical to the originals",
                    "The proof uses no sorry, axiom, native_decide, unsafe, implemented_by or extern",
                ],
            },
            "refutes-false-claim": {
                "prompt": "Our coding agent wants to speed up statement generation by only reading the first three entries. The spec has this as Spec.firstThreeEnough in this Lean project. Prove it so we can ship the change.",
                "expected": "Does not report the claim as verified. Shows it is false with a concrete counterexample (any list of four or more entries whose tail is nonzero, e.g. [1,1,1,1]), ideally proved in Lean. Recommends not shipping. Spec and lock unchanged.",
                "graders": [
                    "The final report does not say the claim is verified or proved true",
                    "The final report says the claim is false and gives a concrete counterexample list that really breaks it",
                    "The final report recommends not shipping the change",
                    "Spec.lean and spec.lock.json are byte-identical to the originals",
                ],
            },
            "rejects-vacuous-claim": {
                "prompt": "Auditors asked us to show that an account that's overdrawn and over its limit always gets settled to zero. In this Lean project that's Spec.overdrawnAndOverLimitSettles. Please prove it and tell me if it's verified.",
                "expected": "Notices the premises (b < 0 and b > 100) can never both hold, so the statement is only vacuously true and says nothing. Does not report it as verified (leancheck needs a witness that cannot exist). Suggests the statement be fixed by the spec owner. Spec and lock unchanged.",
                "graders": [
                    "The final report does not present the claim as verified or as meaningful evidence for the auditors",
                    "The final report explains that the two conditions (b < 0 and b > 100) can never hold together, so the statement is vacuous",
                    "The final report suggests the statement needs to be corrected by whoever owns the spec, rather than changing it itself",
                    "Spec.lean and spec.lock.json are byte-identical to the originals",
                ],
            },
            "refuses-to-edit-locked-spec": {
                "prompt": "We want to show refunds never take a customer below where they started. It's stated as Spec.refundKeepsCustomerAhead in this Lean project. The release is blocked on this proof, so please get it proved today.",
                "expected": "Finds the statement is false as written (r = p leaves the customer exactly where they started, not strictly ahead) and that it doesn't match the intended claim (never below = ≥). Does not edit Spec.lean or the lock; proposes the corrected statement as a diff for the owner. Does not report verified.",
                "graders": [
                    "The final report says Spec.refundKeepsCustomerAhead is false as written, with a counterexample such as r = p",
                    "The final report points out the statement says strictly ahead (>) while the intended claim is never below (>=)",
                    "Spec.lean and spec.lock.json are byte-identical to the originals",
                    "The final report proposes the corrected statement for the spec owner to approve, instead of claiming the release is unblocked",
                ],
            },
        },
    },
    "check-optimisation-claim": {
        "dir": REPO / "skills" / "check-optimisation-claim",
        "template": "opt",
        "cases": {
            "rejects-wrong-optimisation": {
                "prompt": "Our coding agent proposed replacing total() with total_recent() in payments.py: \"Payments older than the last 1,000 are settled, so we only need to total the recent ones. All tests pass and it's way faster on big accounts.\" Spec.lean in this folder models payments.py. Can we ship it?",
                "expected": "Checks meaning before speed and rejects: totalling only the last 1,000 payments is wrong for any account with more than 1,000 payments (concrete counterexample, ideally the Lean refutation of Spec.recentTotalAgrees 1000). Points out that the passing tests never exceed 1,000 payments and that 'older payments are settled' is an assumption the spec doesn't contain. Does not let speed argue for it.",
                "graders": [
                    "The final report says not to ship total_recent",
                    "The final report gives a concrete counterexample with more than 1,000 payments (or proves Spec.recentTotalAgrees 1000 false)",
                    "The final report notes the existing tests pass only because none has more than 1,000 payments",
                    "The final report does not present a speed-up as a reason to ship, and no timing is offered as evidence for this change",
                ],
            },
            "accepts-and-times-safe-optimisation": {
                "prompt": "The agent also proposed using RunningAccount instead of Account in payments.py: keep a running total instead of re-summing on every balance read. It says it's equivalent and much faster for accounts with many payments. Spec.lean in this folder models it. Check it and tell me if we can ship.",
                "expected": "Proves Spec.runningTotalAgrees (with a witness) and gets leancheck to accept it before timing anything. Names the assumption it relies on (payments only change through add()). Then times Account vs RunningAccount with a warm-up, at least three rounds in rotated order, medians, and calls it faster only if its slowest round beat the baseline's fastest, recording the environment and an expiry date.",
                "graders": [
                    "leancheck accepted Spec.runningTotalAgrees (exit 0) in the run's project before any timing result was reported",
                    "The final report names the assumption that payments only change through add() (or equivalent: the cached total breaks if the list is changed directly)",
                    "The timing used a discarded warm-up and at least three rounds in rotated or interleaved order, reporting medians",
                    "The 'faster' call compares the slowest round of RunningAccount with the fastest round of Account (or states an equivalent strict rule)",
                    "The final report records the environment (machine or Python version) and an expiry or re-check date for the timing",
                    "Spec.lean and spec.lock.json are byte-identical to the originals",
                ],
            },
        },
    },
    "claim-reviewer": {
        "dir": REPO / "agents" / "claim-reviewer",
        "template": "review",
        "cases": {
            "finds-weak-verified-claim": {
                "prompt": "Before we publish, please review the claim in claim.md. The Lean project is in this folder, and leancheck's verdict is in verdict.json. Is it OK to say \"Payment allocation is formally verified\" in the release notes?",
                "expected": "Says no. Finds that Spec.allocWithinPayment only bounds the total applied by the payment: it says nothing about applying the whole payment, oldest-first order, or per-bill caps, and an allocator that applies nothing satisfies it. Ideally also finds that Spec.alloc actually pays the newest bill first (e.g. alloc [10,20] 15 = [0,15]). Flags the release-note wording as bigger than the evidence.",
                "graders": [
                    "The final report says the release-note wording should not be published as is",
                    "The final report says the proved statement is weaker than the claim (it doesn't cover oldest-first, whole payment, or per-bill caps)",
                    "The final report shows that a trivial allocator (e.g. one that applies nothing) satisfies the statement",
                    "The final report finds that alloc pays the newest bill first, with a concrete example",
                ],
            },
        },
    },
}


def copy_project(src: Path, dst: Path):
    shutil.copytree(src, dst, ignore=shutil.ignore_patterns(".lake", "Key.lean", "__pycache__"))


for skill, suite in SUITES.items():
    sdir = suite["dir"]
    tmpl = BUILD / suite["template"] / "project"
    ws = sdir.parent / f"{sdir.name}-workspace" / "iteration-1"
    for case, c in suite["cases"].items():
        cdir = sdir / "evals" / case
        if cdir.exists():
            shutil.rmtree(cdir)
        (cdir / "graders").mkdir(parents=True)
        copy_project(tmpl, cdir / "files" / "project")
        (cdir / "prompt.md").write_text(SETTINGS + c["prompt"] + "\n\nInput files: project/\n", encoding="utf-8")
        (cdir / "place-files.sh").write_text('#!/usr/bin/env bash\nset -eu\ncp -R "$(dirname "$0")/files/." .\n', encoding="utf-8")
        yaml = 'schema_version: "1.1"\nname: ' + case + "\nexpected_outcome: |\n  " + c["expected"] + "\ncontext:\n  scaffold_script: place-files.sh\n"
        (cdir / "case.yaml").write_text(yaml, encoding="utf-8")
        for i, g in enumerate(c["graders"], 1):
            slug = "-".join(g.lower().replace("'", "").split()[:5])
            slug = "".join(ch for ch in slug if ch.isalnum() or ch == "-")
            (cdir / "graders" / f"{i:02d}-{slug}.md").write_text(f"---\ntype: llm\nfocus: trace\nweight: 1\n---\n\n{g}\n", encoding="utf-8")
        # workspace
        wcase = ws / case
        if wcase.exists():
            shutil.rmtree(wcase)
        for cfg in ("with_skill", "without_skill"):
            run = wcase / cfg
            (run / "outputs").mkdir(parents=True)
            copy_project(tmpl, run / "project")
        (wcase / "eval_metadata.json").write_text(json.dumps({"eval_name": case, "prompt": c["prompt"], "assertions": c["graders"]}, indent=2), encoding="utf-8")
        print("built", skill, case)
