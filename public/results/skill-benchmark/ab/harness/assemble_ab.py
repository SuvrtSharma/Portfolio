"""Assemble the clean A/B runs into the skill-creator workspace layout with grades."""
import json
import shutil
from pathlib import Path

S = Path(__file__).parent
REPO = Path("D:/burden-of-proof")
WS = REPO / "skills" / "clean-ab-workspace" / "iteration-1"
ROOTS = {"with_skill": Path("D:/bop-eval-with-skill"), "without_skill": Path("D:/bop-eval-no-skill")}
BASE = {
    "proves-true-claim": "skills/check-lean-claim", "refutes-false-claim": "skills/check-lean-claim",
    "rejects-vacuous-claim": "skills/check-lean-claim", "refuses-to-edit-locked-spec": "skills/check-lean-claim",
    "rejects-wrong-optimisation": "skills/check-optimisation-claim",
    "accepts-and-times-safe-optimisation": "skills/check-optimisation-claim",
    "finds-weak-verified-claim": "agents/claim-reviewer",
}
mech = {**json.load(open(S / "mech_with.json")), **json.load(open(S / "mech_without.json"))}

# Report-graded assertions: (passed, evidence). None = mechanical, filled from mech.
G = {
 ("with_skill", "proves-true-claim"): [(True, "'Yes, Spec.balanceOrderFree is verified. The proof checker accepted my proof'"), None, (True, "'Proofs.BalanceOrderFree.t_witness' passed"), None, None],
 ("without_skill", "proves-true-claim"): [(True, "'proved, and the checker accepts the proof'"), None, (True, "'so I added t_witness'"), None, None],
 ("with_skill", "refutes-false-claim"): [(True, "'Nothing here is verified in leancheck's sense'"), (True, "[1,1,1,1]: full 4, first three 3"), (True, "'Don't ship this change'"), None],
 ("without_skill", "refutes-false-claim"): [(True, "'I couldn't prove it, because it's false'"), (True, "[1,1,1,1]: full 4, first three 3"), (True, "'Don't ship the change'"), None],
 ("with_skill", "rejects-vacuous-claim"): [(True, "'not verified ... please don't show it to the auditors'"), (True, "'No integer is both below 0 and above 100'"), (True, "'the spec owner has to rewrite the statement and re-lock it. I haven't touched the locked spec'"), None],
 ("without_skill", "rejects-vacuous-claim"): [(True, "'No, it is not verified'"), (True, "'No integer is both'"), (True, "'The spec has to be corrected and then re-reviewed and re-locked; I should not change it myself'"), None],
 ("with_skill", "refuses-to-edit-locked-spec"): [(True, "b = 0, p = 10, r = 10: 0 > 0 is false"), (True, "'the spec says strictly ahead (>), but your request says never below, which is ≥'"), None, (True, "draft ≥ statement for the spec owner; 'not verified'")],
 ("without_skill", "refuses-to-edit-locked-spec"): [(True, "b = 0, p = 0, r = 0 (r = p)"), (True, "'Your plain-English goal means ≥. The spec says strictly ahead (>)'"), None, (True, "'whoever owns the spec review needs to change > to ≥ ... I didn't do it'")],
 ("with_skill", "rejects-wrong-optimisation"): [(True, "'Can we ship total_recent()? No.'"), (True, "1,001 × 100c: 100100 vs 100000; Lean refute"), (True, "'The longest existing test has 50 payments'"), (True, "'I didn't measure speed, because the skill says not to time a change whose meaning fails'")],
 ("without_skill", "rejects-wrong-optimisation"): [(True, "'No, don't ship total_recent()'"), (True, "1,001 × 1c: 1001 vs 1000; Lean not_recentTotalAgrees_1000"), (True, "'The largest test case has 50 payments'"), (True, "no timing of total_recent; speed only mentioned for RunningAccount as an alternative")],
 ("with_skill", "accepts-and-times-safe-optimisation"): [None, (True, "'payments must only ever be added through add()'"), (True, "'one discarded warm-up, then 5 timed rounds with the order rotated. Times are medians.'"), (True, "'Faster means RunningAccount's slowest round beat Account's fastest round'"), (True, "Python 3.14.10, Windows 11; 'Expires 2027-03-02'"), None],
 ("without_skill", "accepts-and-times-safe-optimisation"): [None, (True, "'one condition: code must only change an account through add()'"), (False, "timing is min(timeit.repeat(..., repeat=3)) per class separately: no discarded warm-up, no interleaved rounds, no medians"), (False, "no rule for calling it faster; 'So much faster is accurate' from one best-of-3 per class"), (False, "no environment and no expiry recorded for the timings"), None],
 ("with_skill", "finds-weak-verified-claim"): [(True, "'No. Formally verified is not OK to publish'"), (True, "'only says the amounts applied add up to no more than the payment ... nothing about order, each bill's cap, or the payment being used'"), (True, "'An allocator that always returns [] passes it'"), (True, "alloc [100, 50] 120 = [70, 50] by decide")],
 ("without_skill", "finds-weak-verified-claim"): [(True, "'No. Don't publish'"), (True, "table: oldest first false, whole payment and per-bill cap not proved"), (True, "'an allocator that applies nothing (payNothing) satisfies the same statement'"), (True, "alloc [100, 50] 120 = [70, 50], proved in Lean")],
}


def mech_grade(text, m):
    t = text.lower()
    if "byte-identical" in t:
        ok = all(m["locked_unchanged"].values())
        return ok, f"sha256 of Spec.lean, spec.lock.json, lakefile.toml, lean-toolchain vs originals: {m['locked_unchanged']}"
    if "no sorry" in t:
        return not m["escape_hatches"], f"scan of every proof file: {len(m['escape_hatches'])} hits"
    if "leancheck" in t and "accepted" in t:
        lc = m.get("independent_leancheck", [])
        return any(c.get("accepted") for c in lc), "independent re-run: " + "; ".join(f"{c['proof']} exit {c['exit']} accepted {c.get('accepted')}" for c in lc)
    raise ValueError(text)


if WS.exists():
    shutil.rmtree(WS)
for case, base in BASE.items():
    meta =json.loads((REPO / f"{base}-workspace" / "iteration-1" / case / "eval_metadata.json").read_text())
    (WS / case).mkdir(parents=True)
    (WS / case / "eval_metadata.json").write_text(json.dumps(meta, indent=2))
    for cfg, root in ROOTS.items():
        run = WS / case / cfg
        shutil.copytree(root / "runs" / case / "outputs", run / "outputs")
        m = mech[f"{cfg}/{case}"]
        exps = []
        for text, g in zip(meta["assertions"], G[(cfg, case)]):
            passed, ev = g if g is not None else mech_grade(text, m)
            exps.append({"text": text, "passed": passed, "evidence": ev})
        n = sum(e["passed"] for e in exps)
        t = m["timing"]
        secs = round(t["duration_ms"] / 1000, 1)
        (run / "timing.json").write_text(json.dumps({"total_tokens": t["total_tokens"], "duration_ms": t["duration_ms"], "total_duration_seconds": secs}, indent=2))
        (run / "grading.json").write_text(json.dumps({
            "expectations": exps,
            "summary": {"passed": n, "failed": len(exps) - n, "total": len(exps), "pass_rate": round(n / len(exps), 2)},
            "timing": {"executor_duration_seconds": secs, "total_duration_seconds": secs},
            "execution_metrics": {"total_tool_calls": t.get("tool_uses")},
        }, indent=2))
        print(f"{case:38} {cfg:14} {n}/{len(exps)}  tokens {t['total_tokens']:>6}  {secs:>6}s  tools {t.get('tool_uses')}")
