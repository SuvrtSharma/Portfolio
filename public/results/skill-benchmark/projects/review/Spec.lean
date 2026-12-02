-- Bill payment allocation: a reviewed, locked model of the allocator.
-- Money is whole cents. Statements are `Prop` definitions; proofs go in `Proofs/`.

namespace Spec

/-- Pay `p` across `bills` (amounts owed, oldest first), never more than a bill
    owes. Returns the amount applied to each bill it touched. -/
def alloc (bills : List Nat) (p : Nat) : List Nat :=
  (go bills.reverse p).reverse
where
  go : List Nat → Nat → List Nat
    | [], _ => []
    | b :: bs, p => min b p :: go bs (p - min b p)

/-- The allocator never applies more than the payment. -/
def allocWithinPayment : Prop :=
  ∀ (bills : List Nat) (p : Nat), (alloc bills p).foldl (· + ·) 0 ≤ p

end Spec
