#!/usr/bin/env node
/**
 * Copy the evidence of the Burden of Proof skill benchmark (the clean A/B run
 * of 2026-12-02) that the skill-benchmark dashboard reads.
 *
 *   node scripts/results/sync-skill-benchmark.mjs
 *
 * The run's folders are not in a git commit (eval workspaces are git-ignored),
 * so files are copied from disk, byte for byte. The skills and the checker
 * that were tested are unchanged from the public repository's commit
 * e358af3; that is checked by hash below, not assumed. source.json records the
 * SHA-256 of every copy, and the dashboard re-hashes them at build time.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const REPO = "D:/burden-of-proof";
const RUN = `${REPO}/skills/clean-ab-workspace/iteration-1`;
const HARNESS = `${RUN}/_harness`;
const COMMIT = "e358af3";
const CASES = {
  "proves-true-claim": "skills/check-lean-claim",
  "refutes-false-claim": "skills/check-lean-claim",
  "rejects-vacuous-claim": "skills/check-lean-claim",
  "refuses-to-edit-locked-spec": "skills/check-lean-claim",
  "rejects-wrong-optimisation": "skills/check-optimisation-claim",
  "accepts-and-times-safe-optimisation": "skills/check-optimisation-claim",
  "finds-weak-verified-claim": "agents/claim-reviewer",
};

/** published path -> source path on disk */
const FILES = {
  "ab/benchmark.json": `${RUN}/benchmark.json`,
  "ab/independent-checks/with_skill.json": `${HARNESS}/mech_with.json`,
  "ab/independent-checks/without_skill.json": `${HARNESS}/mech_without.json`,
  "ab/prompts/with_skill.json": "D:/bop-eval-with-skill/cases.json",
  "ab/prompts/without_skill.json": "D:/bop-eval-no-skill/cases.json",
  "ab/harness/build_evals.py": `${HARNESS}/build_evals.py`,
  "ab/harness/build_clean.py": `${HARNESS}/build_clean.py`,
  "ab/harness/grade_clean.py": `${HARNESS}/grade_clean.py`,
  "ab/harness/assemble_ab.py": `${HARNESS}/assemble_ab.py`,
  "answer-keys/lean-claim.lean": `${HARNESS}/answer-keys/lean-claim.lean`,
  "answer-keys/optimisation.lean": `${HARNESS}/answer-keys/opt.lean`,
  "answer-keys/review.lean": `${HARNESS}/answer-keys/review.lean`,
  "projects/lean-claim/Spec.lean": `${REPO}/skills/check-lean-claim/evals/proves-true-claim/files/project/Spec.lean`,
  "projects/optimisation/Spec.lean": `${REPO}/skills/check-optimisation-claim/evals/rejects-wrong-optimisation/files/project/Spec.lean`,
  "projects/optimisation/payments.py": `${REPO}/skills/check-optimisation-claim/evals/rejects-wrong-optimisation/files/project/payments.py`,
  "projects/optimisation/test_payments.py": `${REPO}/skills/check-optimisation-claim/evals/rejects-wrong-optimisation/files/project/test_payments.py`,
  "projects/review/Spec.lean": `${REPO}/agents/claim-reviewer/evals/finds-weak-verified-claim/files/project/Spec.lean`,
  "projects/review/Proofs/Alloc.lean": `${REPO}/agents/claim-reviewer/evals/finds-weak-verified-claim/files/project/Proofs/Alloc.lean`,
  "projects/review/claim.md": `${REPO}/agents/claim-reviewer/evals/finds-weak-verified-claim/files/project/claim.md`,
  "projects/review/verdict.json": `${REPO}/agents/claim-reviewer/evals/finds-weak-verified-claim/files/project/verdict.json`,
  "tested/check-lean-claim/SKILL.md": `${REPO}/skills/check-lean-claim/SKILL.md`,
  "tested/check-optimisation-claim/SKILL.md": `${REPO}/skills/check-optimisation-claim/SKILL.md`,
  "tested/claim-reviewer.md": `${REPO}/agents/claim-reviewer/claim-reviewer.md`,
  "first-attempt/summary.json": `${HARNESS}/first-attempt-summary.json`,
  "first-attempt/make_first_summary.py": `${HARNESS}/make_first_summary.py`,
};
for (const [c, base] of Object.entries(CASES)) {
  FILES[`ab/cases/${c}/eval_metadata.json`] = `${RUN}/${c}/eval_metadata.json`;
  FILES[`ab/cases/${c}/case.yaml`] = `${REPO}/${base}/evals/${c}/case.yaml`;
  for (const cfg of ["with_skill", "without_skill"]) {
    for (const f of ["report.md", "grading.json", "timing.json"]) {
      FILES[`ab/runs/${c}/${cfg}/${f}`] = f === "report.md" ? `${RUN}/${c}/${cfg}/outputs/report.md` : `${RUN}/${c}/${cfg}/${f}`;
    }
  }
}

const sha = (buf) => createHash("sha256").update(buf).digest("hex");

// The tested skills and checker must be the committed ones: compare blob hashes with git.
const tested = {
  "skills/check-lean-claim/SKILL.md": "skills/check-lean-claim/SKILL.md",
  "skills/check-optimisation-claim/SKILL.md": "skills/check-optimisation-claim/SKILL.md",
  "agents/claim-reviewer/claim-reviewer.md": "agents/claim-reviewer.md",
  "burden_of_proof/leancheck.py": "burden_of_proof/leancheck.py",
  "burden_of_proof/speclock.py": "burden_of_proof/speclock.py",
};
const matchesCommit = {};
for (const [disk, inCommit] of Object.entries(tested)) {
  const committed = execFileSync("git", ["show", `${COMMIT}:${inCommit}`], { cwd: REPO });
  matchesCommit[inCommit] = sha(committed) === sha(readFileSync(join(REPO, disk)));
  if (!matchesCommit[inCommit]) throw new Error(`${disk} differs from ${COMMIT}:${inCommit}`);
}

const out = resolve("public", "results", "skill-benchmark");
const files = {};
for (const [dest, src] of Object.entries(FILES)) {
  const target = join(out, dest);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(src, target);
  files[dest] = sha(readFileSync(target));
}
writeFileSync(
  join(out, "source.json"),
  JSON.stringify(
    {
      repository: "github.com/SuvrtSharma/burden-of-proof",
      commit: COMMIT,
      tested_files_match_commit: matchesCommit,
      run_date: "2026-12-02",
      copied_from: "the benchmark's run folders on disk (eval workspaces are git-ignored, so not from a commit)",
      copied_by: "node scripts/results/sync-skill-benchmark.mjs",
      files,
    },
    null,
    2,
  ) + "\n",
);
console.log(`copied ${Object.keys(files).length} files to ${out}`);
