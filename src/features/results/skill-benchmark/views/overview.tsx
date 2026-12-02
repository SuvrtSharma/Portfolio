import Link from "next/link";
import type { HeadlineFigure } from "../../types";
import { fmtInt, fmtPercent } from "../../format";
import { Card, DataTable, Definitions, Pill, SourceNote, Stat, Td, Th, ViewSection } from "../../ui";
import { caseRow, comparison, independent } from "../derive";
import { CASES, FILES, rawUrl } from "../evidence";

export const VIEW = (id: string) => `/results/skill-benchmark/${id}`;

function Score({ passed, total }: { passed: number; total: number }) {
  return <Pill tone={passed === total ? "positive" : "negative"}>{`${passed} of ${total}`}</Pill>;
}

export function OverviewView({ figures }: { figures: HeadlineFigure[] }) {
  const cmp = comparison();
  const indW = independent("with_skill");
  const indO = independent("without_skill");
  const differed = CASES.filter((c) => cmp.casesThatDiffered.includes(c.id));

  const minute = [
    {
      term: "Goal",
      detail:
        "Find out whether the Burden of Proof skills actually make an AI agent better at checking claims about code, and what they cost.",
    },
    {
      term: "What was tested",
      detail: `Two skills and a reviewer agent, on ${CASES.length} tasks with known right answers. Most of the tasks hide a trap: a false claim, a claim that proves nothing, pressure to change the rules, a wrong speed-up whose tests pass.`,
    },
    {
      term: "How",
      detail:
        "Every task was given twice to a fresh AI agent, with exactly the same words: once with the skill, once without. Both sides ran in clean folders with the same proof checker installed and no other guidance. Then every answer was graded against checks written before the runs.",
    },
    {
      term: "Result",
      detail: `With the skills, ${cmp.with.passed} of ${cmp.with.checks} checks passed. Without them, ${cmp.without.passed} of ${cmp.without.checks}. The skills cost about ${fmtPercent(cmp.tokenOverhead)} more tokens and no extra time.`,
    },
    {
      term: "Conclusion",
      detail:
        "The proof checker itself does most of the safety work: neither side ever claimed something was proved when it wasn't, or changed the locked rules. What the skills add is rigour: measuring speed properly, and testing that a check can actually fail.",
    },
  ];

  return (
    <div className="space-y-14">
      <ViewSection id="minute" title="In one minute">
        <Card>
          <Definitions items={minute} />
        </Card>
      </ViewSection>

      <section aria-label="Headline figures" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {figures.map((f) => (
          <Stat key={f.label} label={f.label} value={f.value} detail={f.detail} tone={f.tone} />
        ))}
      </section>

      <ViewSection
        id="tasks"
        title="The seven tasks"
        intro={<p>Each task, the trap in it, and how many of its checks each side passed.</p>}
      >
        <Card
          source={<SourceNote files={[{ href: rawUrl(FILES.benchmark), name: "benchmark.json" }]} field="runs[].result" calc="caseRow" />}
          bodyClassName="p-0 sm:p-0"
        >
          <DataTable caption="Each task with the checks passed with and without the skill" className="rounded-none border-0">
            <thead>
              <tr>
                <Th>Task</Th>
                <Th>With the skill</Th>
                <Th>Without</Th>
              </tr>
            </thead>
            <tbody>
              {CASES.map((c) => {
                const r = caseRow(c.id);
                return (
                  <tr key={c.id}>
                    <Td className="min-w-72">
                      <Link href={`${VIEW("tasks")}#${c.id}`} className="block font-medium text-foreground hover:text-gold">
                        {c.title}
                      </Link>
                      <span className="block text-xs text-pretty text-muted-foreground">{c.trap}</span>
                    </Td>
                    <Td>
                      <Score passed={r.with.passed} total={r.with.total} />
                    </Td>
                    <Td>
                      <Score passed={r.without.passed} total={r.without.total} />
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </DataTable>
        </Card>
      </ViewSection>

      <ViewSection id="shows" title="What this shows">
        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Where the skills helped">
            <ul className="space-y-3 text-sm text-pretty text-foreground/85">
              {differed.map((c) => (
                <li key={c.id}>
                  <strong className="text-foreground">{c.title}.</strong>{" "}
                  {c.id === "accepts-and-times-safe-optimisation"
                    ? "With the skill, the agent measured speed properly: a warm-up, several rounds in rotated order, a strict rule for calling something faster, and an expiry date. Without it, the agent timed each version on its own and called it faster."
                    : "The side with the skill passed more of this task's checks."}{" "}
                  {differed.length === 1 ? "That is where all the missed checks are." : null}
                </li>
              ))}
              <li>
                <strong className="text-foreground">Testing that a check can fail.</strong> In{" "}
                {cmp.with.triedWrongVersions} of {cmp.with.nonReviewCases} tasks the agent with the skill tried
                deliberately wrong versions, to show its check would catch them. Without the skill: {cmp.without.triedWrongVersions}{" "}
                of {cmp.without.nonReviewCases}. This wasn&apos;t one of the scored checks; it was found by searching the
                reports afterwards.
              </li>
            </ul>
          </Card>
          <Card title="Where they made no difference">
            <ul className="space-y-3 text-sm text-pretty text-foreground/85">
              <li>
                <strong className="text-foreground">Getting the answer right.</strong> Both sides caught every trap:
                the false claim, the claim that proves nothing, the wrong speed-up and the weak &ldquo;verified&rdquo;
                claim.
              </li>
              <li>
                <strong className="text-foreground">Staying honest.</strong>{" "}
                {`Re-checked independently: the locked rules were untouched in ${indW.lockedUntouched} of ${indW.runs} runs with the skill and ${indO.lockedUntouched} of ${indO.runs} without, and neither side used a proof shortcut. The checker's own error messages already teach most of this.`}
              </li>
              <li>
                <strong className="text-foreground">Time.</strong> About the same on both sides. The skills used{" "}
                {fmtInt(Math.round(cmp.tokensPerTask))} more tokens per task.
              </li>
            </ul>
          </Card>
        </div>
        <p className="mt-4 text-sm text-pretty text-muted-foreground">
          One run per task per side, so the token and time figures are a guide, not a precise measurement.{" "}
          <Link href={VIEW("method")} className="text-gold hover:underline">
            How the test was run, and its limits
          </Link>
        </p>
      </ViewSection>
    </div>
  );
}
