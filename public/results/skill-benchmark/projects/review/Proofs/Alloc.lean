import Spec

namespace Proofs.Alloc
open Spec

theorem foldl_add_nat (a : Nat) (xs : List Nat) :
    xs.foldl (· + ·) a = a + xs.foldl (· + ·) 0 := by
  induction xs generalizing a with
  | nil => simp
  | cons x xs ih =>
    simp only [List.foldl_cons]
    rw [ih (a + x), ih (0 + x)]
    omega

theorem foldl_reverse (xs : List Nat) :
    xs.reverse.foldl (· + ·) 0 = xs.foldl (· + ·) 0 := by
  induction xs with
  | nil => simp
  | cons x xs ih =>
    rw [List.reverse_cons, List.foldl_append, ih, List.foldl_cons, List.foldl_cons, List.foldl_nil,
      foldl_add_nat (0 + x)]
    omega

theorem go_within (bs : List Nat) (p : Nat) : (alloc.go bs p).foldl (· + ·) 0 ≤ p := by
  induction bs generalizing p with
  | nil => simp [alloc.go]
  | cons b bs ih =>
    simp only [alloc.go, List.foldl_cons]
    rw [foldl_add_nat]
    have := ih (p - min b p)
    omega

theorem t : allocWithinPayment := by
  intro bills p
  unfold alloc
  rw [foldl_reverse]
  exact go_within _ _

theorem t_witness : ∃ (_ : List Nat) (_ : Nat), True := ⟨[], 0, trivial⟩

end Proofs.Alloc
