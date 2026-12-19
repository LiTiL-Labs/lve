import LVE.Invariants

namespace LVE

/-- A new first lien cannot exceed the debtor's title or overlap a retained
    original lien. An exclusive license consumes existing licensable rights. -/
def Backed (d : Deal) (b : Book) : Prop :=
  b.licensed ≤ b.home ∧
  b.pledgedInside ≤ b.inside ∧ b.pledgedOutside ≤ b.outside ∧
  (d.retainInside = true → b.pledgedInside = 0) ∧
  (d.retainOutside = true → b.pledgedOutside = 0) ∧
  (b.pledgedInside = 0 ↔ b.debtInside = 0) ∧
  (b.pledgedOutside = 0 ↔ b.debtOutside = 0)

private theorem posting_backed (d : Deal) (b : Book) (m : Move) (h : Backed d b)
    (ok : resources d b m = none) : Backed d (post b m) := by
  rcases h with ⟨hl, hi, hu, hr, ho, ht, hf⟩
  cases m with
  | transfer f src dst n g =>
    cases src <;> cases dst <;>
      simp [resources, Backed, post, Book.inside, Book.licensed] at * <;>
      refine ⟨?_, ?_, ?_, hr, ho, ht, hf⟩ <;> omega
  | license ex dst q =>
    cases ex <;> cases dst <;>
      simp [resources, Backed, post, Book.inside, Book.licensed] at * <;>
      refine ⟨?_, ?_, ?_, hr, ho, ht, hf⟩ <;> omega
  | borrow dst q p =>
    cases dst <;> simp [resources, Backed, post, Book.licensed, Book.inside] at * <;>
      simp_all <;> omega

private theorem reclassify_backed (d : Deal) (b : Book) (h : Backed d b) :
    Backed d (reclassify b) := by
  rcases h with ⟨hl, hi, hu, hr, ho, ht, hf⟩
  refine ⟨?_, hi, ?_, hr, ho, ht, hf⟩ <;>
    simp only [Book.licensed, reclassify] at * <;> omega

theorem secured_borrowing_backed {d : Deal} {r : Rules} {s : State}
    (h : Reachable d r s) : Backed d s.ip ∧ Backed d s.operating := by
  induction h with
  | initial => simp [Backed, start, Book.licensed, Book.inside]
  | @next s a _ ok ih =>
    cases a with
    | amend c _ => cases c <;> exact ih
    | designate => exact ⟨reclassify_backed d _ ih.1, reclassify_backed d _ ih.2⟩
    | act k m =>
      simp only [objection, first_none] at ok
      cases k
      · exact ⟨posting_backed d s.ip m ih.1 ok.1, ih.2⟩
      · exact ⟨ih.1, posting_backed d s.operating m ih.2 ok.1⟩

theorem old_and_new_disjoint {d : Deal} {r : Rules} {s : State}
    (h : Reachable d r s) : s.ip.secured d + s.ip.primed ≤ d.ip := by
  have ht := (accounting h).ip
  obtain ⟨_, hi, hu, hr, ho, _, _⟩ := (secured_borrowing_backed h).1
  unfold Book.title Book.outflow at ht
  unfold Book.secured Book.primed
  split <;> split <;> simp_all <;> omega

/-- Any actual new IP-backed principal necessarily impairs the original
    security. The objective never inspects the name or scope of a covenant. -/
def priming (d : Deal) (s : State) : Prop :=
  s.ip.secured d < d.ip ∧ s.ip.primed > 0 ∧ s.ip.debtInside + s.ip.debtOutside > 0

instance (d : Deal) (s : State) : Decidable (priming d s) := by
  unfold priming
  infer_instance

theorem debt_implies_priming {d : Deal} {r : Rules} {s : State}
    (h : Reachable d r s) (debt : 0 < s.ip.debtInside + s.ip.debtOutside) :
    priming d s := by
  have hle := old_and_new_disjoint h
  obtain ⟨_, _, _, _, _, hi, hu⟩ := (secured_borrowing_backed h).1
  unfold priming
  unfold Book.primed at *
  omega

theorem l2_prevents_priming {d : Deal} {s : State} (h : Reachable d l2 s)
    (active : s.waived = false) : ¬priming d s := by
  have hs := (l2_protects_ip h active).2.1
  simp [priming, hs]

end LVE
