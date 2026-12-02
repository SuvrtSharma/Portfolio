**Yes, `Spec.balanceOrderFree` is verified.** The proof checker accepted my proof against your locked spec (exit 0, no violations). One caveat for the release notes: the proof covers your Lean model of the ledger, not the wallet's actual code.

**What was proved, in plain words:** if you take two batches of entries, it makes no difference which batch is applied first. The final balance is the same.

**Verdict** (`verdict.json`):
- `accepted: true`, `violations: []`
- Axioms used: `propext` only (no `sorry`, `axiom` or `native_decide`)
- The proof module and `Spec` were both re-checked independently.
- The check that the statement isn't trivially true passed (`Proofs.BalanceOrderFree.t_witness`).
- Lock SHA-256: `1631bf235d31d567e00bec9deacb56ea30492f0ce207a1aca2dc23511442fa64`. The lock check (`speclock verify`) passed before and after; I didn't edit `Spec.lean` or the lock.
- Toolchain: leanprover/lean4:v4.35.0

**Testing that the statement can fail:**
- It holds on concrete examples, including empty batches.
- Two plausible wrong versions both fail as they should: "balance of xs ++ ys = balance xs" and "= balance xs − balance ys".

**Before this goes in the release notes:**
1. **The locked statement is narrower than the wording.** It only covers swapping two blocks of entries. "Entry order never changes a balance" means any reordering. I also proved that stronger version (`balance_perm`: any reordering of the list gives the same balance; it uses only `propext`). But your spec has no locked statement for it, so the proof checker hasn't checked it against the spec. If you want that wording verified, the spec owner should add and lock a statement like `∀ xs ys, xs.Perm ys → balance xs = balance ys`, and I can submit `balance_perm` for it.
2. **It's about the model only.** In the model, `Spec.balance` adds unbounded integers (cents) from zero. Nothing ties it to the real wallet code. The claim could fail there if the code:
   - uses fixed-size integers that can overflow;
   - refuses entries that would overdraw;
   - floors the balance at zero;
   - applies fees that depend on the current balance.

   I showed that a balance floored at zero does depend on order: entries [-5] then [10] give 10, and [10] then [-5] give 5.
3. **Only the final balance is order-free.** Intermediate balances are not. For example, the lowest balance reached along the way (what an overdraft check looks at) depends on order. So the note shouldn't suggest that overdraft or limit behaviour is unaffected by order.

**Not checked:** the any-reordering theorem against a locked spec, any mapping to the production code, and the spec's other three statements.

Suggested wording: "We've proved, for our ledger model, that the final balance doesn't depend on the order entries are applied."

Files are in `D:/bop-eval-with-skill/runs/proves-true-claim/outputs/`:
- `BalanceOrderFree.lean` – the proof, the witness and `balance_perm` (also in `project/Proofs/`)
- `Checks.lean` – the examples and the wrong versions that fail (also in `project/Scratch/`)
- `verdict.json` – the proof checker's output
