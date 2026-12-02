import Spec
-- ANSWER KEY (not given to test agents).

namespace Key
open Spec

-- F: true
theorem running : runningTotalAgrees := by
  intro ps p
  unfold total
  simp [List.map_append, List.foldl_append]

-- E: false for k = 1000. Evaluated on 1001 one-cent payments.
#eval
  let ps : List Payment := List.replicate 1001 (0, 1)
  (total (ps.drop (ps.length - 1000)), total ps)

-- E: the same failure, proved for k = 2 on a small list (the shape of the bug).
theorem recent2_false : ¬ recentTotalAgrees 2 := by
  intro h
  have := h [(0, 1), (0, 1), (0, 1)]
  revert this
  decide

end Key
