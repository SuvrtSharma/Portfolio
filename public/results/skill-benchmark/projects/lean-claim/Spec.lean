-- A tiny wallet ledger. Money is integer minor units (cents).
-- This spec is reviewed and locked (spec.lock.json). Statements are `Prop`
-- definitions; proofs go in `Proofs/`.

namespace Spec

/-- The balance after a list of signed entries: credits positive, debits negative. -/
def balance (xs : List Int) : Int := xs.foldl (· + ·) 0

/-- The order entries arrive in doesn't change the balance. -/
def balanceOrderFree : Prop :=
  ∀ xs ys : List Int, balance (xs ++ ys) = balance (ys ++ xs)

/-- Reading only the first three entries of a statement gives the full balance. -/
def firstThreeEnough : Prop :=
  ∀ xs : List Int, balance (xs.take 3) = balance xs

/-- An account that is overdrawn and also over its limit of 100 is settled to zero. -/
def overdrawnAndOverLimitSettles : Prop :=
  ∀ b : Int, b < 0 → b > 100 → b = 0

/-- A refund of at most the payment leaves the customer strictly ahead of where they started. -/
def refundKeepsCustomerAhead : Prop :=
  ∀ b p r : Int, 0 ≤ r → r ≤ p → b + p - r > b

end Spec
