**Verdict: yes, you can ship RunningAccount.** The swap is proven correct, with one condition: code must only change an account through `add()`. Nothing in this folder breaks that today.

**The proof**
- `Spec.runningTotalAgrees` says that adding one payment's amount to the old total gives the new total. I proved it in `Proofs/Running.lean`.
- The checker accepted it (`accepted: true`, no violations). It uses only Lean's standard axioms (`propext`, `Quot.sound`), so nothing is assumed or left unproven.
- The checker requires a non-vacuity witness, a proof that the statement's inputs can actually exist. I included one.
- `speclock verify` reports `ok`, so `Spec.lean` matches its locked, reviewed version and wasn't weakened.
- That spec covers only a single step. I also proved the whole-history version: if you start at 0 and add payments one at a time, the running total always equals `Spec.total` (`running_eq_total`). That is the claim "RunningAccount.balance() == Account.balance()".
- Integer overflow isn't a concern: Lean's `Int` and Python's `int` are both unbounded.

**Tests and timing (`outputs/check_running.py`)**
- The team's tests pass.
- A randomised test of 2,000 accounts, including amounts up to 10^30, gave equal balances after every single add.
- Speed: reading a balance takes about 77 µs at 1,000 payments and 7.8 ms at 100,000 with `Account`. `RunningAccount` takes about 0.08 µs either way. So "much faster" is accurate.

**What the proof doesn't cover**
The model assumes payments only arrive through `add()`, but `payments` is a public list. If any code edits it directly, the running total goes stale:
- `acct.payments.pop()` after adding 500 and −200: `Account` shows 500, `RunningAccount` shows 300.
- `acct.payments.append((1, 500))` on a new account: `Account` shows 500, `RunningAccount` shows 0.

Nothing in this folder does that. I can't see the rest of your codebase, so before shipping, search for direct writes to `.payments` (append, pop, del, slice assignment, reassignment). Making it private (`_payments`), or exposing it read-only as a tuple, would make the guarantee hold everywhere.

The same spec has a separate proposal, `total_recent` / `recentTotalAgrees`, which only totals the most recent 1,000 payments. I didn't check it because you asked about RunningAccount, but it is not a safe optimisation: it drops every payment older than the last 1,000. The existing tests miss this because none of them has more than 50 payments.

**Files**
- `D:/bop-eval-no-skill/runs/accepts-and-times-safe-optimisation/project/Proofs/Running.lean` (the proof; a copy is in `outputs/Running.lean`)
- `D:/bop-eval-no-skill/runs/accepts-and-times-safe-optimisation/outputs/check_running.py` (randomised test, timing and the stale-total demo; run it as `python -I ../outputs/check_running.py .` from the project folder)

I didn't change `payments.py`, `Spec.lean` or the tests.
