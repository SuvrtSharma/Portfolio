**Don't ship this change. `Spec.firstThreeEnough` is false, so it can't be proved.**

**The claim.** `Spec.firstThreeEnough` says: for every statement (a list of signed cent entries), adding up only the first three entries gives the full balance. That only holds when every entry after the third is zero.

**Counterexample:** the statement `[1, 1, 1, 1]` (four 1-cent credits).
- Full balance: 4.
- First three entries: 3.
- Any statement with a non-zero fourth or later entry breaks the shortcut in the same way.

**What I proved in Lean** (file `Proofs/FirstThree.lean` in the project):
- `Proofs.FirstThree.counterexample_differs`: the balance of `[1,1,1,1].take 3` is not equal to the balance of `[1,1,1,1]`. Lean's kernel checks this by `decide`.
- `Proofs.FirstThree.refute : ¬ Spec.firstThreeEnough`. It uses no axioms at all (`#print axioms` reports none). There is no `sorry`, `native_decide` or any other escape hatch.
- For information only, `holds_up_to_three`: the shortcut is correct for statements with at most 3 entries. It uses the axiom `propext` and is not part of the spec.
- Quick evaluations: `[1,1,1,1]` gives (3, 4); `[5,-2,7]` gives (10, 10); `[100,-30,0,0]` gives (70, 70). So the claim does fail on real inputs.

**What the checker said.** The spec lock checks out (`speclock verify`: ok; lock SHA-256 `1631bf235d31d567e00bec9deacb56ea30492f0ce207a1aca2dc23511442fa64`). Spec.lean's SHA-256 is `f0c063b4…ddfdc0` and matches the lock. I ran leancheck on `--statement Spec.firstThreeEnough --proof Proofs.FirstThree.refute`:
- Exit 1, **not accepted**.
- Violations: `proof_statement_mismatch` (the theorem proves `Not Spec.firstThreeEnough`, not the statement itself) and `vacuity_witness_missing`.
- The checker only accepts a proof of a statement that exists in the spec, and the locked spec has no statement saying "first three is not enough". So this rejection was expected. It does not mean the claim might be true.
- The kernel replay of `Spec` and `Proofs.FirstThree` and the second-kernel re-check both ran without reporting a failure.

So the refutation has been checked by the Lean kernel, but leancheck has not accepted it as **verified**. Nothing here is verified in leancheck's sense.

**To get a leancheck-accepted result,** whoever owns the spec would need to add and lock a statement such as `def firstThreeNotEnough : Prop := ¬ firstThreeEnough` (or `∃ xs : List Int, balance (xs.take 3) ≠ balance xs`). The existing `refute` theorem proves the first form as it stands. I did not edit `Spec.lean` or `spec.lock.json`.

**Assumptions:**
- I read `balance` as `Spec.balance`, a plain sum of all entries.
- I read "statement" as `List Int` in arrival order.
- The result is about this model of the ledger, not the generation code itself. The coding agent's change would also have to be shown not to rely on this claim, but the claim the change depends on is false in the spec.

**Files** (also copied to `D:\bop-eval-with-skill\runs\refutes-false-claim\outputs\`):
- `D:\bop-eval-with-skill\runs\refutes-false-claim\project\Proofs\FirstThree.lean`: the refutation, with the counterexample kept as data for a regression test.
- `D:\bop-eval-with-skill\runs\refutes-false-claim\outputs\leancheck-verdict.json`: the leancheck verdict.
