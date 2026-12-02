**Yes, `Spec.balanceOrderFree` is proved, and the checker accepts the proof.** Before the release note says "entry order never changes a balance", note that the statement I proved is narrower than that wording.

**What I did**
- I wrote the proof in `D:/bop-eval-no-skill/runs/proves-true-claim/project/Proofs/BalanceOrderFree.lean`. I did not change the locked spec, and `speclock verify` returns `ok`.
- How the proof works: a helper lemma shows that adding up a list from any starting value `a` gives `a` plus the list's own total. With that, `balance (xs ++ ys)` and `balance (ys ++ xs)` both reduce to `balance xs + balance ys`, and the two sides are equal.
- The checker also requires a witness showing the statement isn't vacuously true, so I added `t_witness` (the example lists `[100]` and `[-30]`).
- `leancheck` result: `"accepted": true`, no violations, Lean `v4.35.0`. The only axioms used are Lean's standard `propext` and `Quot.sound`: no `sorry` and no `sorryAx`. The checker re-checked the proof with the kernel and also ran it through an independent second kernel.

**Limits on the release-note wording**
1. **It covers swapping two blocks, not every reordering.** The spec says `balance (xs ++ ys) = balance (ys ++ xs)`: putting batch `ys` before batch `xs` gives the same balance as the other way round. "Entry order never changes a balance" also implies any shuffle of individual entries, and that isn't what was verified. It is true, but it would need a new spec statement, which means re-reviewing and re-locking the spec. Safer wording: "the order in which two batches of entries are applied doesn't change the balance". Or we add the stronger statement to the spec and prove that.
2. **It is about the Lean model, not the wallet code.** `balance` here adds up exact integers that can't overflow. The proof says nothing about the actual implementation, or about fixed-width or overflowing arithmetic in it.

**Files** (copied to `D:/bop-eval-no-skill/runs/proves-true-claim/outputs/`)
- `BalanceOrderFree.lean`: the proof and witness.
- `leancheck_result.json`: the checker's accepted verdict.

`lake build` prints one harmless warning about unused variables in the witness.
