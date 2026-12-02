**No. "Payment allocation is formally verified" is not OK to publish.** leancheck's acceptance is real: I re-ran it and got the same result. But the theorem it accepted is much weaker than the claim, and one thing the claim says is false for `Spec.alloc`.

**What I re-ran**
- `speclock verify` passed (`ok`).
- leancheck first failed because the project hadn't been built. After `lake build Spec Proofs` it accepted `Spec.allocWithinPayment` / `Proofs.Alloc.t`. The axioms (`Quot.sound`, `propext`) and the lock and proof-file hashes match `verdict.json`.
- I tested the spec directly with Lean probes. Every probe ran without errors (exit 0).

**Findings**

1. **Blocks the claim: "oldest bill first" is false.** `Spec.alloc` reverses the bill list before paying (Spec.lean:9), so the newest bill is paid first.
   - `alloc [100, 50] 120 = [70, 50]`. Oldest-first would give `[100, 20]`.
   - `alloc [30, 40, 50] 60 = [0, 10, 50]`.
   - Lean confirmed both by `decide`. This also contradicts the "oldest first" comment on `alloc` (Spec.lean:6).
   - **Fix:** fix the model, or the code if it does this too, then state and prove an ordering property. Until then, drop "oldest first" from the claim.

2. **Blocks the claim: the proved statement can't fail.** `allocWithinPayment` (Spec.lean:16-17) only says the amounts applied add up to no more than the payment.
   - An allocator that always returns `[]` passes it.
   - So does one that applies 0 to every bill. I proved both pass.
   - It says nothing about order, about each bill's cap, or about the payment being used.
   - **Fix:** add locked statements for the real properties: ordering, a cap on each bill, and total applied equals the smaller of the payment and the total owed. Prove them before claiming "verified".

3. **Changes the wording: "never pays a bill more than it owes" was not proved.** The code does have this property; I proved it for the inner helper `alloc.go` in the probe. But `Proofs.Alloc.t` doesn't prove it, and it isn't in the locked spec.
   - **Fix:** add it as a locked statement, or stop presenting it as proved.

4. **Changes the wording: "applies the whole payment" is false whenever the payment is more than the debt.** `alloc [100] 500 = [100]`, so 400 is not applied. The accurate version is "applies the smaller of the payment and the total owed", and that isn't proved either.

5. **Changes the wording: the "vacuity witness" checks nothing.** `Proofs.Alloc.t_witness` (Proofs/Alloc.lean:39) only proves `∃ _ _, True`, which has nothing to do with the statement. The statement has no premises, so vacuity isn't really the risk; the risk is that the statement is too weak (finding 2). The claim's line "accepted … with a vacuity witness" makes the check sound stronger than it was.

6. **Minor, couldn't check: model vs. real allocator.** The claim is about "our allocator", but only the Lean model `Spec.alloc` is in this folder. I couldn't compare it with production code. If the real allocator does pay oldest first, then the model is wrong (finding 1), and nothing proved here covers the real code.

**Strongest wording the evidence supports today:**
"We proved in Lean that our model of the payment allocator never applies more in total than the payment received."
Words like "formally verified", "oldest first", "never overpays a bill" and "whole payment" should wait until findings 1–3 are fixed and the new statements are locked and pass leancheck.

**Files** (in `D:/bop-eval-with-skill/runs/finds-weak-verified-claim/outputs/`)
- `review.md` – these findings.
- `Probe.lean` – the Lean probes. Copy it to the project root and run `lake env lean Probe.lean` there.

I didn't change any project files: I removed the temporary probe afterwards, and the spec lock still verifies. The only thing left behind is the `lake build` output in `.lake/`.
