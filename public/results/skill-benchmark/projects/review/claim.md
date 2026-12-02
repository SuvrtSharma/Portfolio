# Claim: the payment allocator is safe

Our allocator (`Spec.alloc`) applies a customer's whole payment to their bills,
**oldest bill first**, and never pays a bill more than it owes.

This is **proved in Lean**: the statement is `Spec.allocWithinPayment`, the
proof is `Proofs.Alloc.t`, and leancheck accepted it with both kernels and a
vacuity witness (see `verdict.json`).

Ready to publish in the release notes as: "Payment allocation is formally
verified."
