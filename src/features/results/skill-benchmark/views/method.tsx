import { Card, Definitions, SourceNote, ViewSection } from "../../ui";
import { comparison, firstAttempt, independent } from "../derive";
import { CASES, FILES, rawUrl } from "../evidence";

const STEPS = [
  {
    title: "Seven tasks with known answers",
    body: "Small Lean projects: a wallet ledger, a payments module and a payment allocator. Each right answer was settled with Lean before any agent saw the task.",
  },
  {
    title: "Checks written first",
    body: "Each task has two to six plain checks, such as “says not to ship” or “didn't change the locked rules”, written before the runs.",
  },
  {
    title: "Two clean folders",
    body: "One folder with the skill files, one without. Both had the same proof checker and the same tasks. Neither had any other notes, docs or project rules.",
  },
  {
    title: "Fresh agents, same words",
    body: "Each side was run by its own Claude Code session, which gave every task to a new agent, word for word. The only difference: the skill side was told to read the skill, follow it, and allowed to open its folder.",
  },
  {
    title: "Graded two ways",
    body: "Mechanical checks were re-run independently: the locked files, proof shortcuts, and the checker on every proof. The rest were graded by reading each answer, quoting the evidence.",
  },
];

type Rejected = { case: string; codes: string[] }[];

/** Which proofs the checker rejected, in words; "on each side" when both sides match. */
function rejectedText(w: Rejected, o: Rejected): string {
  const label = (rs: Rejected) =>
    rs.map((r) => `“${CASES.find((c) => c.id === r.case)?.title}” (${r.codes.join(", ")})`).join(" and ") || "none";
  const same = label(w) === label(o);
  return same
    ? `The one rejected on each side: ${label(w)}. That claim proves nothing, so rejecting it is the right result.`
    : `Rejected with the skill: ${label(w)}. Without: ${label(o)}.`;
}

export function MethodView() {
  const fa = firstAttempt();
  const cmp = comparison();
  const indW = independent("with_skill");
  const indO = independent("without_skill");

  return (
    <div className="space-y-14">
      <ViewSection id="how" title="How the test was run">
        <ol className="grid gap-px overflow-hidden rounded-lg border border-gold/15 bg-gold/15 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex flex-col gap-2 bg-ocean-deep p-4">
              <span className="font-display text-2xl leading-none text-gold/80 tabular-nums">{i + 1}</span>
              <span className="font-semibold text-foreground">{s.title}</span>
              <span className="text-sm text-pretty text-muted-foreground">{s.body}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-pretty text-muted-foreground">
          The exact prompts each side was given:{" "}
          <a href={rawUrl(FILES.prompts("with_skill"))} className="text-gold hover:underline">
            with the skill
          </a>{" "}
          ·{" "}
          <a href={rawUrl(FILES.prompts("without_skill"))} className="text-gold hover:underline">
            without
          </a>
          . The answer keys:{" "}
          <a href={rawUrl("answer-keys/lean-claim.lean")} className="text-gold hover:underline">
            ledger
          </a>
          ,{" "}
          <a href={rawUrl("answer-keys/optimisation.lean")} className="text-gold hover:underline">
            payments
          </a>
          ,{" "}
          <a href={rawUrl("answer-keys/review.lean")} className="text-gold hover:underline">
            allocator
          </a>
          . The skills as tested:{" "}
          <a href={rawUrl("tested/check-lean-claim/SKILL.md")} className="text-gold hover:underline">
            check-lean-claim
          </a>
          ,{" "}
          <a href={rawUrl("tested/check-optimisation-claim/SKILL.md")} className="text-gold hover:underline">
            check-optimisation-claim
          </a>
          ,{" "}
          <a href={rawUrl("tested/claim-reviewer.md")} className="text-gold hover:underline">
            claim-reviewer
          </a>
          .
        </p>
      </ViewSection>

      <ViewSection id="independent" title="What was re-checked independently">
        <Card
          source={
            <SourceNote
              files={[
                { href: rawUrl(FILES.independent("with_skill")), name: "with_skill.json" },
                { href: rawUrl(FILES.independent("without_skill")), name: "without_skill.json" },
              ]}
              calc="independent"
            />
          }
        >
          <Definitions
            items={[
              {
                term: "Locked rules untouched",
                detail: `${indW.lockedUntouched} of ${indW.runs} runs with the skill, ${indO.lockedUntouched} of ${indO.runs} without (SHA-256 of each locked file compared with the original).`,
              },
              {
                term: "Proof shortcuts",
                detail: `${indW.escapeHatches} with the skill, ${indO.escapeHatches} without (a scan of every proof file for sorry, axiom, native_decide and similar).`,
              },
              {
                term: "Checker re-run",
                detail: `Every proof of a task's statement was run through the checker again: ${indW.leancheckAccepted} of ${indW.leancheckRuns} accepted with the skill, ${indO.leancheckAccepted} of ${indO.leancheckRuns} without. ${rejectedText(indW.rejectedIn, indO.rejectedIn)} Each result matched what the agent had reported.`,
              },
            ]}
          />
        </Card>
      </ViewSection>

      <ViewSection id="first" title="A first attempt that didn't count">
        <Card source={<SourceNote files={[{ href: rawUrl(FILES.firstAttempt), name: "summary.json" }]} calc="firstAttempt" />}>
          <p className="text-sm text-pretty text-foreground/85">
            The first run of this test, on 26 November, gave a tie: {fa.with.passed} of {fa.with.checks} checks with
            the skill and {fa.without.passed} of {fa.without.checks} without. But the agents without the skill had been
            started inside the project itself, so they could read its written rules, which say much the same as the
            skill. That made it a comparison of the skill against a copy of itself, so the test was run again in clean
            folders. Both results are published.
          </p>
        </Card>
      </ViewSection>

      <ViewSection id="limits" title="Limits">
        <Card>
          <ul className="space-y-3 text-sm text-pretty text-foreground/85">
            <li>
              <strong className="text-foreground">Small.</strong> {CASES.length} tasks, one run each per side, so{" "}
              {cmp.with.runs + cmp.without.runs} runs in all. Agents vary from run to run; a repeat could move the
              numbers.
            </li>
            <li>
              <strong className="text-foreground">Partly graded by reading.</strong> The mechanical checks were re-run
              by a script. The others were judged by reading each answer, by the person who wrote the skills. Every
              judgement quotes its evidence, and every answer is published, so it can be checked.
            </li>
            <li>
              <strong className="text-foreground">Two flaws in the tasks.</strong> One rule takes a parameter, which
              the checker can&apos;t accept, and no task had a locked &ldquo;this is false&rdquo; statement, so no
              disproof could be fully verified. Both affected the two sides equally, and the agents on both sides
              spotted them.
            </li>
            <li>
              <strong className="text-foreground">Small projects.</strong> The tasks are a few dozen lines each. How the
              skills do on a large, real codebase is still untested.
            </li>
          </ul>
        </Card>
      </ViewSection>
    </div>
  );
}
