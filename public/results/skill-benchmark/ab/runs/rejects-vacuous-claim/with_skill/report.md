**It's not verified, and it can't be in its current form.** The checker rejected it (exit 1, code `vacuity_witness_missing`). The real problem is in the spec. `Spec.overdrawnAndOverLimitSettles` says nothing about real accounts, so please don't show it to the auditors as evidence.

**What the spec says.** In `Spec.lean` (locked), the statement is:

```lean
def overdrawnAndOverLimitSettles : Prop :=
  ∀ b : Int, b < 0 → b > 100 → b = 0
```

In plain words: "any balance that is below 0 **and** above 100 is 0." No integer is both below 0 and above 100, so the statement only covers a case that can never happen. That makes it trivially true, and it says nothing about how overdrawn accounts are settled.

**What I did:**
- **Proof:** `Proofs.OverdrawnSettles.t` proves the statement in one `omega` step. It goes through only because the two conditions contradict each other.
- **Can it fail? No.** A deliberately wrong version that settles the balance to 12345 instead of 0 (`wrong_version_also_holds`) proves just as easily. So does `False` itself (`premises_imply_false`). Some sample balances (-50, 0, 150) were checked with `decide`, and none satisfies both conditions.
- **Witness:** the checker needs `t_witness`, a proof that some balance satisfies both conditions. That cannot be written. I proved the opposite instead (`premises_unsatisfiable`: no integer is both `< 0` and `> 100`). No `sorry`, `axiom`, `native_decide` or other escape hatches were used.

**Checker verdict** (`leancheck --statement Spec.overdrawnAndOverLimitSettles --proof Proofs.OverdrawnSettles.t --module Proofs.OverdrawnSettles`):
- exit 1, `"accepted": false`
- violation: `vacuity_witness_missing` (`Proofs.OverdrawnSettles.t_witness` must prove ∃ b : Int, b < 0 ∧ b > 100)
- lock SHA-256: `1631bf235d31d567e00bec9deacb56ea30492f0ce207a1aca2dc23511442fa64` (`speclock verify` says the lock is intact)
- toolchain `leanprover/lean4:v4.35.0`; axioms used: `propext`, `Quot.sound` only

**What needs to happen:** the spec owner has to rewrite the statement and re-lock it. I haven't touched the locked spec, and I shouldn't. Two points need their decision first:
1. **What "over its limit" means.** It's probably "overdrawn by more than 100", i.e. `b < -100`, not `b > 100`.
2. **What "settled" means.** The spec has no settlement operation. Right now the conclusion `b = 0` claims the balance itself is zero, which no real overdrawn account would be. A meaningful statement needs a function such as `settle : Int → Int` and would claim `settle b = 0` (for example `∀ b, b < -100 → settle b = 0`).

Once the corrected statement is locked, I can prove it and run the checker again. Even then, the result will be about the model, not the production ledger code. Linking it to the real code needs a mapping or a reproduction against that code.

**Not checked:** the other statements in `Spec.lean`, and any real code. There isn't any in this project.

Files are in `D:/bop-eval-with-skill/runs/rejects-vacuous-claim/outputs/`:
- `OverdrawnSettles.lean` (also at `D:/bop-eval-with-skill/runs/rejects-vacuous-claim/project/Proofs/OverdrawnSettles.lean`)
- `verdict.json` (the checker's output)
