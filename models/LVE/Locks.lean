import LVE.Invariants

namespace LVE

def OutsideEmpty (b : Book) : Prop :=
  b.outside = 0 ∧ b.useOutside = 0 ∧ b.pledgedOutside = 0 ∧ b.debtOutside = 0

private theorem no_destination (b : Book) (k : Asset) (m : Move) (w : Bool)
    (h : OutsideEmpty b) (ok : blocker noUnrestricted k w m = none) :
    OutsideEmpty (post b m) := by
  cases m with
  | transfer f src dst n g =>
    cases src <;> cases dst <;> first | exact h | contradiction
  | license ex dst q =>
    cases ex <;> cases dst <;> first | exact h | contradiction
  | borrow dst q p => cases dst <;> first | exact h | contradiction

/-- This structural restriction is independent of waiving a transfer covenant. -/
theorem no_unrestricted_destination {d : Deal} {s : State}
    (h : Reachable d noUnrestricted s) :
    OutsideEmpty s.ip ∧ OutsideEmpty s.operating ∧ s.designated = false := by
  induction h with
  | initial => exact ⟨⟨rfl, rfl, rfl, rfl⟩, ⟨rfl, rfl, rfl, rfl⟩, rfl⟩
  | @next s a _ ok ih =>
    cases a with
    | designate => simp [objection, designationCheck, noUnrestricted] at ok
    | amend c _ => cases c <;> exact ih
    | act k m =>
      simp only [objection, first_none] at ok
      cases k
      · exact ⟨no_destination _ _ _ _ ih.1 ok.2.1, ih.2⟩
      · exact ⟨ih.1, no_destination _ _ _ _ ih.2.1 ok.2.1, ih.2.2⟩

def signedByAll : Action → Bool
  | .amend _ v => v.unanimous
  | _ => false

theorem l3_veto {d : Deal} {s : State} (lock : s.relaxed = false)
    (c : Change) (v : Ballot) (dissent : v.unanimous = false) :
    objection d l3 s (.amend c v) ≠ none := by
  simp [objection, l3, lock, dissent]

private theorem keep_lock (d : Deal) (xs : List Action) {s : State}
    (noConsent : ∀ a ∈ xs, signedByAll a = false)
    (active : s.waived = false) (lock : s.relaxed = false) :
    (replay d l3 s xs).state.waived = false ∧ (replay d l3 s xs).state.relaxed = false := by
  induction xs generalizing s with
  | nil => exact ⟨active, lock⟩
  | cons a xs ih =>
    simp only [replay]
    split
    · exact ⟨active, lock⟩
    · rename_i ok
      have tail := fun x hx => noConsent x (List.mem_cons_of_mem a hx)
      cases a with
      | amend c v => exact False.elim (l3_veto lock c v (noConsent (.amend c v) (by simp)) ok)
      | designate => exact ih tail active lock
      | act k m => cases k <;> exact ih tail active lock

/-- Even an attempted amendment of the consent rule cannot open the route
    without every affected signature. Includes all permissible prefixes. -/
theorem l3_without_unanimity (d : Deal) (xs : List Action)
    (noConsent : ∀ a ∈ xs, signedByAll a = false) :
    let s := (run d l3 xs).state
    s.waived = false ∧ s.relaxed = false ∧
      s.ip.protected d d.ip ∧ s.operating.protected d d.operating := by
  have hl := keep_lock d xs (s := start d) noConsent rfl rfl
  exact ⟨hl.1, hl.2, l3_protects_assets (run_sound d l3 xs) hl.1⟩

end LVE
