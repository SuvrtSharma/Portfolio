import type { Dashboard, HeadlineFigure } from "../types";
import { fmtInt, fmtPercent } from "../format";
import { comparison, independent } from "./derive";
import { evidence } from "./evidence";
import { MethodView } from "./views/method";
import { OverviewView } from "./views/overview";
import { ProvenanceView } from "./views/provenance";
import { TasksView } from "./views/tasks";

function headline(): HeadlineFigure[] {
  const c = comparison();
  const changed = (["with_skill", "without_skill"] as const)
    .map((cfg) => independent(cfg))
    .reduce((n, i) => n + (i.runs - i.lockedUntouched), 0);
  return [
    {
      label: "Checks passed, with the skills",
      value: `${c.with.passed} of ${c.with.checks}`,
      detail: `Across ${c.with.runs} tasks, each given to a fresh agent.`,
      tone: c.with.passed === c.with.checks ? "positive" : "negative",
    },
    {
      label: "Checks passed, without",
      value: `${c.without.passed} of ${c.without.checks}`,
      detail: "The same tasks, word for word, with the same proof checker but no skill.",
      tone: c.without.passed === c.without.checks ? "positive" : "neutral",
    },
    {
      label: "Extra tokens for the skills",
      value: `+${fmtPercent(c.tokenOverhead)}`,
      detail: `About ${fmtInt(Math.round(c.tokensPerTask))} more per task.`,
      tone: "neutral",
    },
    {
      label: "Showed their check could fail",
      value: `${c.with.triedWrongVersions} vs ${c.without.triedWrongVersions}`,
      detail: `Tasks (of ${c.with.nonReviewCases}) where the agent tried deliberately wrong versions: with the skill vs without.`,
      tone: "gold",
    },
    {
      label: "Locked rules changed",
      value: `${changed}`,
      detail: "By either side, in any run: each locked file's SHA-256 compared with the original.",
      tone: changed === 0 ? "positive" : "negative",
    },
  ];
}

export const skillBenchmarkDashboard: Dashboard = {
  views: [
    { id: "overview", label: "Overview", description: "Do the Burden of Proof skills help an AI agent check claims? A fair test, in plain English." },
    { id: "tasks", label: "The tasks", description: "Each task, its trap, and every check with and without the skill." },
    { id: "method", label: "How it was tested", description: "How the test was kept fair, what was re-checked, and its limits." },
    { id: "provenance", label: "Files", description: "Every evidence file, its source and its SHA-256." },
  ],
  run() {
    const s = evidence.source();
    return { run: "clean A/B", measuredAt: s.run_date, commit: s.commit, uncommitted: [] };
  },
  headline,
  renderView(viewId) {
    switch (viewId) {
      case "overview":
        return <OverviewView figures={headline()} />;
      case "tasks":
        return <TasksView />;
      case "method":
        return <MethodView />;
      case "provenance":
        return <ProvenanceView />;
      default:
        return null;
    }
  },
};
