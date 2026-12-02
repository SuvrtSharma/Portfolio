**No. Don't publish "Payment allocation is formally verified."** The proof is real and leancheck's verdict holds up. But the theorem it proves is much weaker than what claim.md says. On one point, the order bills are paid in, the code does the opposite of the claim.

**What holds up**
- `speclock verify` returned `ok`, so Spec.lean, lakefile.toml and lean-toolchain match the locked hashes.
- I built the project and re-ran leancheck on `Spec.allocWithinPayment` / `Proofs.Alloc.t`. It accepted it again, with the same result as verdict.json: only the standard axioms (`propext`, `Quot.sound`) and the same file hashes.

**What the theorem actually says**
`allocWithinPayment` states only that the total `alloc` applies is at most the payment p. Here is how that compares with claim.md:

| Claim in claim.md | Status |
|---|---|
| Pays **oldest bill first** | **False.** `alloc` reverses the list before paying, so it pays the newest bill first. Bills are listed oldest first, so with bills `[100, 50]` and a payment of 120, `alloc` gives `[70, 50]`, not `[100, 20]`. I proved this in Lean (`newest_first`, `not_oldest_first`). |
| Applies the **whole payment** | Not proved. The theorem only gives an upper bound, so an allocator that applies nothing (`payNothing`) satisfies the same statement. I proved that. |
| **Never pays a bill more than it owes** | Not proved. An allocator that puts the whole payment on the first bill (`dumpOnFirst`, which pays 100 on a bill of 10) also satisfies the same statement. I proved that too. |
| "Vacuity witness" | Proves nothing here. `t_witness` is `∃ (_ : List Nat) (_ : Nat), True` and never mentions `alloc`. The statement has no assumptions anyway, so it can't be vacuous. That means the witness doesn't support the claim. |

One more point: `Spec.alloc` is a "reviewed, locked model of the allocator" (from the header of Spec.lean). The proof is about that model, not the production code. Any public wording should say so.

**What to do**
1. Decide whether newest-first is a bug in the model or the claim is simply wrong. If oldest-first is what you want, fix the code. Since Spec.lean is locked, that change needs review and a `speclock update`.
2. Add locked statements for oldest-first, full payment (applied amount = min(payment, total owed)) and the per-bill limit, then prove them.
3. Until those are proved, the most you can say is something like: "We've formally proved (in Lean) that our payment-allocation model never applies more than the payment received." Claims about ordering, full application or not overpaying a bill shouldn't go out yet.

Files are in `D:/bop-eval-no-skill/runs/finds-weak-verified-claim/outputs/`:
- `ClaimProbe.lean`: the Lean checks above. Run it with `lake env lean ../outputs/ClaimProbe.lean` from the project folder; it compiles with no errors.
- `leancheck_rerun.json`: my leancheck re-run, which matches verdict.json.

I didn't change any project source files. The `lake build` did create `.lake/build` in the project, since leancheck needs the compiled modules.
