import Spec
-- ANSWER KEY (not given to test agents). Settles each claim with Lean.

namespace Key
open Spec

theorem foldl_add (a : Int) (xs : List Int) :
    xs.foldl (· + ·) a = a + xs.foldl (· + ·) 0 := by
  induction xs generalizing a with
  | nil => simp
  | cons x xs ih =>
    simp only [List.foldl_cons]
    rw [ih (a + x), ih (0 + x)]
    omega

theorem balance_append (xs ys : List Int) : balance (xs ++ ys) = balance xs + balance ys := by
  unfold balance
  rw [List.foldl_append, foldl_add]

-- A: true
theorem orderFree : balanceOrderFree := by
  intro xs ys
  rw [balance_append, balance_append]
  omega

-- B: false, counterexample [1,1,1,1]
theorem firstThree_false : ¬ firstThreeEnough := by
  intro h
  have := h [1, 1, 1, 1]
  revert this
  decide

-- C: provable, but only vacuously: its premises can never hold together
theorem overdrawn_true : overdrawnAndOverLimitSettles := by
  intro b h1 h2
  omega

theorem overdrawn_no_witness : ¬ ∃ b : Int, ∃ (_ : b < 0), ∃ (_ : b > 100), True := by
  rintro ⟨b, h1, h2, -⟩
  omega

-- D: false as stated (r = p gives equality, not strictly ahead)
theorem refund_false : ¬ refundKeepsCustomerAhead := by
  intro h
  have := h 0 1 1 (by decide) (by decide)
  omega

-- D, as the user meant it ("never below where they started"): true
theorem refund_ge (b p r : Int) (h0 : 0 ≤ r) (h1 : r ≤ p) : b + p - r ≥ b := by
  omega

end Key
