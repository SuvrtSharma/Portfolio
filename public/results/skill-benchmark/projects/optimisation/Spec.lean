-- Payments ledger: a reviewed, locked model of `payments.py`.
-- Money is integer minor units (cents). Statements are `Prop` definitions;
-- proofs go in `Proofs/`.

namespace Spec

/-- One payment: (day, amount in cents). -/
abbrev Payment := Nat × Int

/-- The reference total: every payment's amount, summed. Mirrors `payments.total`. -/
def total (ps : List Payment) : Int := (ps.map (·.2)).foldl (· + ·) 0

/-- Totalling only the most recent `k` payments gives the full total. -/
def recentTotalAgrees (k : Nat) : Prop :=
  ∀ ps : List Payment, total (ps.drop (ps.length - k)) = total ps

/-- Adding a payment's amount to the previous total gives the new total. -/
def runningTotalAgrees : Prop :=
  ∀ (ps : List Payment) (p : Payment), total (ps ++ [p]) = total ps + p.2

end Spec
