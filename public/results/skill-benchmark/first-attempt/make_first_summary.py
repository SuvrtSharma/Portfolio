"""Summarise the first (biased) attempt's three benchmark files: pass counts, tokens and
time per configuration. Only numbers are copied; the analyst notes are left out."""
import hashlib, json, sys
from pathlib import Path
REPO = Path("D:/burden-of-proof")
SUITES = {
    "check-lean-claim": REPO / "skills/check-lean-claim-workspace/iteration-1/benchmark.json",
    "check-optimisation-claim": REPO / "skills/check-optimisation-claim-workspace/iteration-1/benchmark.json",
    "claim-reviewer": REPO / "agents/claim-reviewer-workspace/iteration-1/benchmark.json",
}
out = {"about": "First attempt, 2026-11-26: the comparison agents ran inside the project session, so they had its rules and docs. Kept for the record; replaced by the clean A/B.", "suites": {}}
for name, p in SUITES.items():
    b = json.loads(p.read_text(encoding="utf-8"))
    runs = {}
    for r in b["runs"]:
        c = runs.setdefault(r["configuration"], {"passed": 0, "total": 0, "tokens": 0, "seconds": 0.0, "runs": 0})
        c["passed"] += r["result"]["passed"]; c["total"] += r["result"]["total"]
        c["tokens"] += r["result"]["tokens"]; c["seconds"] = round(c["seconds"] + r["result"]["time_seconds"], 1); c["runs"] += 1
    out["suites"][name] = {"source_sha256": hashlib.sha256(p.read_bytes()).hexdigest(), "configurations": runs}
json.dump(out, sys.stdout, indent=2)
