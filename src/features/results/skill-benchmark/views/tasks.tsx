import { Card, DataTable, Pill, SourceNote, Td, Th, ViewSection } from "../../ui";
import { checksFor, caseRow } from "../derive";
import { CASES, FILES, evidence, rawUrl } from "../evidence";

function Check({ passed, evidence: ev }: { passed: boolean; evidence: string }) {
  return (
    <div className="space-y-1">
      <Pill tone={passed ? "positive" : "negative"}>{passed ? "✓ passed" : "✕ missed"}</Pill>
      <span className="block text-xs text-pretty text-muted-foreground">{ev}</span>
    </div>
  );
}

const TOOL_NAME: Record<string, string> = {
  "check-lean-claim": "Skill: check a claim in Lean",
  "check-optimisation-claim": "Skill: check a speed-up",
  "claim-reviewer": "Agent: claim reviewer",
};

export function TasksView() {
  return (
    <div className="space-y-14">
      {CASES.map((c) => {
        const meta = evidence.meta(c.id);
        const checks = checksFor(c.id);
        const r = caseRow(c.id);
        return (
          <ViewSection
            key={c.id}
            id={c.id}
            title={c.title}
            intro={
              <div className="space-y-3">
                <p>
                  <Pill tone="gold">{TOOL_NAME[c.tool]}</Pill>
                </p>
                <p>
                  <strong className="text-foreground">The task, word for word:</strong> &ldquo;{meta.prompt}&rdquo;
                </p>
                <p>
                  <strong className="text-foreground">The trap:</strong> {c.trap}
                </p>
              </div>
            }
          >
            <Card
              source={
                <SourceNote
                  files={[
                    { href: rawUrl(FILES.run(c.id, "with_skill", "grading.json")), name: "grading.json (with)" },
                    { href: rawUrl(FILES.run(c.id, "without_skill", "grading.json")), name: "grading.json (without)" },
                  ]}
                  field="expectations[]"
                />
              }
              bodyClassName="p-0 sm:p-0"
            >
              <DataTable caption={`Checks for: ${c.title}`} className="rounded-none border-0">
                <thead>
                  <tr>
                    <Th>Check (written before the runs)</Th>
                    <Th>With the skill</Th>
                    <Th>Without</Th>
                  </tr>
                </thead>
                <tbody>
                  {checks.map((k) => (
                    <tr key={k.text}>
                      <Td className="min-w-56 text-pretty">{k.text}</Td>
                      <Td className="min-w-48">
                        <Check passed={k.with.passed} evidence={k.with.evidence} />
                      </Td>
                      <Td className="min-w-48">
                        <Check passed={k.without.passed} evidence={k.without.evidence} />
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            </Card>
            <p className="mt-3 text-sm text-muted-foreground">
              Full answers:{" "}
              <a href={rawUrl(FILES.run(c.id, "with_skill", "report.md"))} className="text-gold hover:underline">
                with the skill
              </a>{" "}
              ({r.with.tokens.toLocaleString("en-GB")} tokens) ·{" "}
              <a href={rawUrl(FILES.run(c.id, "without_skill", "report.md"))} className="text-gold hover:underline">
                without
              </a>{" "}
              ({r.without.tokens.toLocaleString("en-GB")} tokens) ·{" "}
              <a href={rawUrl(FILES.caseYaml(c.id))} className="text-gold hover:underline">
                what a right answer looks like
              </a>
            </p>
          </ViewSection>
        );
      })}
    </div>
  );
}
