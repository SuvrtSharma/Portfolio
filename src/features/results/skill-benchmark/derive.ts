/**
 * Every figure the skill-benchmark dashboard shows, computed from the evidence
 * files in one place. Nothing here is typed in.
 */
import { CASES, CONFIGS, evidence, fingerprint, type CaseId, type Config } from "./evidence";

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;

/** The same pattern the benchmark notes used to find reports that tried plausible wrong versions. */
const WRONG_VERSIONS = /wrong version|wrong versions|plausible wrong|deliberately wrong|fail as they should|fails_on|wrongVersion|draftWrong/i;

export function caseRow(c: CaseId) {
  const side = (cfg: Config) => {
    const g = evidence.grading(c, cfg);
    const t = evidence.timing(c, cfg);
    return {
      passed: g.summary.passed,
      total: g.summary.total,
      tokens: t.total_tokens,
      seconds: t.total_duration_seconds,
      tools: g.execution_metrics?.total_tool_calls ?? null,
      triedWrongVersions: WRONG_VERSIONS.test(evidence.report(c, cfg)),
    };
  };
  return { with: side("with_skill"), without: side("without_skill") };
}

export function totals(cfg: Config) {
  const rows = CASES.map((c) => caseRow(c.id)[cfg === "with_skill" ? "with" : "without"]);
  const nonReview = CASES.filter((c) => c.tool !== "claim-reviewer").map((c) => caseRow(c.id)[cfg === "with_skill" ? "with" : "without"]);
  return {
    runs: rows.length,
    passed: sum(rows.map((r) => r.passed)),
    checks: sum(rows.map((r) => r.total)),
    tokensTotal: sum(rows.map((r) => r.tokens)),
    tokensMean: mean(rows.map((r) => r.tokens)),
    secondsMean: mean(rows.map((r) => r.seconds)),
    triedWrongVersions: nonReview.filter((r) => r.triedWrongVersions).length,
    nonReviewCases: nonReview.length,
  };
}

export function comparison() {
  const w = totals("with_skill");
  const o = totals("without_skill");
  return {
    with: w,
    without: o,
    tokenOverhead: w.tokensTotal / o.tokensTotal - 1,
    tokensPerTask: w.tokensMean - o.tokensMean,
    secondsPerTask: w.secondsMean - o.secondsMean,
    casesThatDiffered: CASES.filter((c) => {
      const r = caseRow(c.id);
      return r.with.passed !== r.without.passed;
    }).map((c) => c.id),
  };
}

/** The checks, side by side, for one case. */
export function checksFor(c: CaseId) {
  const w = evidence.grading(c, "with_skill").expectations;
  const o = evidence.grading(c, "without_skill").expectations;
  return w.map((e, i) => ({ text: e.text, with: e, without: o[i] }));
}

/** What the independent re-checks found, per side. */
export function independent(cfg: Config) {
  const all = evidence.independent(cfg);
  const runs = Object.values(all);
  const leanchecks = runs.flatMap((r) => r.independent_leancheck ?? []);
  const rejectedIn = Object.entries(all)
    .filter(([, r]) => (r.independent_leancheck ?? []).some((l) => !l.accepted))
    .map(([key, r]) => ({
      case: key.split("/")[1] as CaseId,
      codes: [...new Set((r.independent_leancheck ?? []).flatMap((l) => l.violations ?? []))],
    }));
  return {
    rejectedIn,
    runs: runs.length,
    lockedUntouched: runs.filter((r) => Object.values(r.locked_unchanged).every(Boolean)).length,
    escapeHatches: sum(runs.map((r) => r.escape_hatches.length)),
    leancheckRuns: leanchecks.length,
    leancheckAccepted: leanchecks.filter((l) => l.accepted).length,
  };
}

export function firstAttempt() {
  const fa = evidence.firstAttempt();
  const side = (cfg: Config) => {
    const cs = Object.values(fa.suites).map((s) => s.configurations[cfg]);
    return { passed: sum(cs.map((c) => c.passed)), checks: sum(cs.map((c) => c.total)), tokens: sum(cs.map((c) => c.tokens)), runs: sum(cs.map((c) => c.runs)) };
  };
  return { about: fa.about, with: side("with_skill"), without: side("without_skill") };
}

export function hostedFiles() {
  const s = evidence.source();
  return Object.entries(s.files).map(([file, recorded]) => {
    const now = fingerprint(file);
    return { file, ...now, ok: now.sha256 === recorded };
  });
}

export { CONFIGS };
