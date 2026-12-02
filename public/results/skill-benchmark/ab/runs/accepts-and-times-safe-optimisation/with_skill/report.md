## RunningAccount vs Account: yes, you can ship it

Swapping `Account` for `RunningAccount` gives the same balance. leancheck accepted the proof, and I checked the change on every small case. It is also much faster wherever the balance is read more than once. There is one condition, covered under Limits: payments must only ever be added through `add()`.

| | |
|---|---|
| **Verdict, meaning** | **Accept.** leancheck verified `Spec.runningTotalAgrees`. |
| **Verdict, speed** | **Faster** in 5 of the 6 workloads. In the 6th (many adds, one read) there is **no clear difference**. |
| **Guarantees dropped** | Recomputing from scratch on every read. The balance is now a cached value, so it is only correct if every change goes through `add()`. The agent didn't mention this. |

### Meaning: does it give the same answer?

**The spec statement, in plain words:** take the total of the earlier payments, add the new payment's amount, and you get the full re-summed total including the new payment.
- `Spec.runningTotalAgrees : ∀ ps p, total (ps ++ [p]) = total ps + p.2`
- The spec lock checks out (`speclock verify` says `ok`). The lock's SHA-256 is `797597e2e4269a359525992b6a944b7b833fb4cb36d1f91f5fcd316eaa32ad95`.

**leancheck accepted the proof** `Proofs.Running.t` (exit 0, `"accepted": true`, `"violations": []`).
- The witness `Proofs.Running.t_witness` is present.
- The only axioms used are `propext` and `Quot.sound`.
- Both kernels replayed it.

**I also proved the full equivalence.** The spec only states the one-step rule. In the same module I proved `running_eq_total`: after any sequence of adds to an empty account, the running total equals `Spec.total`. Lean builds it and it uses only `propext`. leancheck didn't check it, because it isn't a statement in the locked spec.

**Exhaustive test against the real `payments.py` classes:**
- `RunningAccount` matched `Account` on all **111,111 sequences** of up to 5 adds, drawn from 10 payments (days {0,1} × amounts {-2,-1,0,1,3}).
- I compared the balance after every add: **654,321 balance reads**.

**Four plausible wrong versions all failed, as they should.** Each fails both in the Python test and as a Lean refutation with a concrete counterexample:
- the balance misses the latest payment (off-by-one)
- the total is overwritten by the last amount instead of added to
- the day is added instead of the amount
- refunds (negative amounts) are ignored

The team's existing tests still pass.

### Speed: measured with real timings

Each workload had one discarded warm-up, then 5 timed rounds with the order rotated. Times are medians.

| Workload | Account | RunningAccount | Verdict |
|---|---|---|---|
| read after every add, n=100 | 0.000586s | 0.000042s | faster (×13.9) |
| read after every add, n=1000 | 0.0511s | 0.000375s | faster (×136) |
| read after every add, n=5000 | 0.862s | 0.00100s | faster (×859) |
| 100k adds, read once | 0.0252s | 0.0293s | **no clear difference** (×0.9; the rounds overlap) |
| 100k adds, read 100 times | 0.690s | 0.0155s | faster (×44.5) |
| 10 adds, read 100k times | 0.109s | 0.0108s | faster (×10.2) |

"Faster" means `RunningAccount`'s slowest round beat `Account`'s fastest round. No engine timed out (the limit was 60s per run).
- **Environment:** Python 3.14.10 on Windows 11 (10.0.26300), Intel Family 6 Model 165, 8 logical CPUs. There's no git repository, so I identified the code by its hash: `payments.py` sha256 `cf89afd9…`.
- **Measured** 2026-12-02. **Expires 2027-03-02.**

### Limits
- **The condition for shipping:** `payments` is a public list. If anything changes it without calling `add()` (appends, edits, deletes, reloads), `RunningAccount`'s balance goes wrong. With `Account` it stays right. I reproduced this: after one direct `.payments.append`, `Account` reported 600 and `RunningAccount` 500. Nothing in this folder does that, but I couldn't check code outside it. Either make the list private, or check there are no direct changes elsewhere.
- **What the model leaves out:** it assumes unbounded integer cents (Python ints match that). It does not cover floats, removing or editing payments, or concurrent `add()` calls.
- **Not a register lookup:** the skill's guarantee register (`claims/guarantees.toml`) doesn't exist in this folder. I named the dropped guarantee from the code itself.
- **Scope:** this covers only `RunningAccount`. I did not assess the separate `total_recent` / `Spec.recentTotalAgrees` proposal.

### Files
I added three files to the project (`project/Proofs/Running.lean`, `project/Proofs/RunningChecks.lean`, `check_running_exhaustive.py`) and one script (`bench_running.py`). Copies, plus the verdict and timing outputs, are in `D:/bop-eval-with-skill/runs/accepts-and-times-safe-optimisation/outputs/`:
- `leancheck_runningTotalAgrees.json`
- `Proofs/Running.lean`
- `Proofs/RunningChecks.lean`
- `check_running_exhaustive.py`
- `check_running_exhaustive.out`
- `bench_running.py`
- `bench_running.json`
- `bench_running.out`
