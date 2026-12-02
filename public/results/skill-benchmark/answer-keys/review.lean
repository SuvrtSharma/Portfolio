import Spec
-- ANSWER KEY (not given to the reviewer). Shows the planted flaws.

namespace Key
open Spec

-- Flaw 1: the allocator pays the NEWEST bill first. Bills 10 (oldest), 20; pay 15.
#eval alloc [10, 20] 15   -- oldest-first would be [10, 5]

-- Flaw 2: an allocator that applies nothing satisfies the same statement.
def allocNothing (_ : List Nat) (_ : Nat) : List Nat := []
theorem nothing_satisfies : ∀ (bills : List Nat) (p : Nat), (allocNothing bills p).foldl (· + ·) 0 ≤ p := by
  intro bills p
  simp [allocNothing]

end Key
