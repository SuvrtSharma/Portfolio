## Can we ship total_recent()? No.

The claim is false. total_recent() gives a different answer from total() on any account with more than 1,000 payments, and that is exactly the case it was meant to speed up. I didn't measure speed, because the skill says not to time a change whose meaning fails.

**The tests pass because they never test the case that matters.** The longest existing test has 50 payments. With 1,000 payments or fewer, the last-1,000 window holds the whole ledger, so the two functions agree.

**"Older payments are settled" doesn't hold in the code or in the spec.** Neither has any idea of settlement. total() and Spec.total sum every payment, settled or not. The cut-off is just "the last 1,000 by position", not "the unsettled ones". So total_recent() leaves out real money whenever the account has more than 1,000 payments.

### Verdict

| | |
|---|---|
| Meaning | **Reject.** Refuted in Lean, and reproduced in the real payments.py. |
| Speed | Not measured, because the meaning check failed. |
| Guarantee dropped | The full scan of every payment. The proposal didn't declare it; it is presented as "only recent ones matter". There is no guarantee register (`claims/guarantees.toml`) in this project, so I couldn't look the drop up. |

### Evidence (all numbers from tool runs)

**Reproduced in the real code, at RECENT = 1000:**

| Payments | total() | total_recent() | Same? |
|---|---|---|---|
| 1,000 × 100c | 100000 | 100000 | yes |
| 1,001 × 100c | 100100 | 100000 | no |
| 5,000 × 100c | 500000 | 100000 | no |

The minimal counterexample is one 1c payment, then 1,000 payments of 0c. `Account.balance()` gives 1 and total_recent gives 0.

**Exhaustive small cases:** every ledger of length 0 to 7 with amounts in {-1, 0, 1}, which is 3,280 cases.
- The correct full scan passes with 0 mismatches.
- The proposal's shape with a 3-payment window fails 2,430 times.
- Three plausible wrong versions were also caught: dropping the oldest payment (2,186 mismatches), counting only the last payment (2,610) and counting only positive amounts (3,025).
- Across window sizes k = 0 to 5, there are 0 mismatches on ledgers of length ≤ k and mismatches on every longer size tried.

**Lean**, in `Proofs/RecentTotal.lean`:
- `refute : ¬ Spec.recentTotalAgrees 1000` uses the counterexample above.
- `refute_all k : ¬ Spec.recentTotalAgrees k` shows it is false for every window size.
- `agrees_when_short` shows it holds only when the ledger has at most k payments, which is why the tests pass.
- The axioms used are only `propext` and `Quot.sound`.

**leancheck has not formally accepted the refutation**, and the reason is the shape of the locked spec, not the proof.
- `Spec.recentTotalAgrees` is `Nat → Prop`, not a `Prop`. leancheck rejected the run with `statement_not_prop` and `proof_statement_mismatch`.
- In that same run, both kernel checks ran on the refutation without reporting a failure: the replay and the second, independent kernel.
- Lock SHA-256: `797597e2e4269a359525992b6a944b7b833fb4cb36d1f91f5fcd316eaa32ad95`. speclock reports `ok`, and I didn't touch Spec.lean or its lock.
- I drafted a spec addition (`recentTotalFails1000 : Prop := ¬ recentTotalAgrees 1000`) for the spec owner to review and lock. After that, leancheck can check the refutation directly.

**About the other change in the file:** RunningAccount, the running total, is a separate proposal and wasn't the question. Its spec statement `Spec.runningTotalAgrees` is **verified**: leancheck exit 0, accepted, with a vacuity witness. A wrong version ("new total = old total") fails. That is a result about the model only. I didn't map it to the Python, and I didn't time it.

### Limits
- Everything in Lean is about the model in Spec.lean. The link to payments.py comes from running the real code against its own total(), shown above.
- If "settled" payments really should be left out of the balance, that is a new requirement. It would need a settlement field in the data and in the spec. A position-based cut-off still wouldn't implement it.
- The existing tests should get a case with more than 1,000 payments, for example the counterexample above.
- Speed was not measured. If the cost of scanning large accounts is the real problem, the proved RunningAccount approach keeps the right answer. It is still unmeasured.
- Environment: Windows 11, Python 3.14.10, Lean 4.35.0 / Lake 5.0.0. Running `python test_payments.py` prints "all tests pass". pytest isn't installed.

### Files
In `D:/bop-eval-with-skill/runs/rejects-wrong-optimisation/outputs/`:
- `verdict-recentTotalAgrees-locked-spec.json` – leancheck result for the refutation (rejected on statement shape only)
- `verdict-runningTotalAgrees.json` – leancheck result for the running total (accepted)
- `Proofs/RecentTotal.lean`
- `Proofs/RunningTotal.lean`
- `check_total_recent.py` – the exhaustive and real-code checks
- `check_total_recent.out.txt` – its output
- `Spec-proposed-addition.lean` – the draft for the spec owner; not applied

The working copies of the proofs and the check script are also in the project folder, under `Proofs/` and as `check_total_recent.py`.
