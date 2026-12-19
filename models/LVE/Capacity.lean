import LVE.JCrew

namespace LVE

/-- Absent these conditions the special basket can never fund outside title.
    Nothing here refers to the outcome of an attempted route. -/
def OnwardTerms (d : Deal) (r : Rules) : Prop :=
  r.inside = false ∧ r.onward = false ∧ r.noUnrestricted = false ∧
  d.inKind = true ∧ d.defaulted = false

private def Limited (d : Deal) (r : Rules) (b : Book) (g : Nat) : Prop :=
  b.outside + g ≤ d.general ∧ (r.inside = true → b.inside = 0)

private theorem post_limited (d : Deal) (r : Rules) (s : State) (m : Move)
    (closed : ¬ OnwardTerms d r)
    (ih : Limited d r s.ip s.general)
    (haveLot : resources d s.ip m = none)
    (allowed : blocker r .ip false m = none)
    (permitted : permissions d s m = none) :
    Limited d r (post s.ip m) (s.general - m.spendGeneral) := by
  obtain ⟨bound, empty⟩ := ih
  cases m with
  | transfer f src dst n g =>
    cases src with
    | borrower =>
      cases dst with
      | guarantor => exact ⟨bound, empty⟩
      | inside =>
        simp [blocker, Move.destination, covers] at allowed
        exact ⟨by simp only [post, Move.spendGeneral]; omega, by simp [allowed]⟩
      | outside =>
        simp only [permissions, first_none, need_none, Move.spendGeneral] at permitted
        exact ⟨by simp only [post, Move.spendGeneral]; omega, empty⟩
    | inside =>
      cases dst with
      | inside | guarantor => simp [resources] at haveLot
      | outside =>
        simp [blocker, Move.destination, covers] at allowed
        simp [permissions, Move.destination, Move.spendSpecific, Move.spendGeneral,
              Move.draw] at permitted
        simp [resources] at haveLot
        have enabled : r.inside = false := by
          cases e : r.inside with
          | false => rfl
          | true =>
            have h := empty e
            unfold Book.inside at h
            omega
        cases hu : r.noUnrestricted with
        | true => simp [hu] at allowed
        | false =>
          simp [hu] at allowed
          exact (closed ⟨enabled, allowed, hu, permitted⟩).elim
  | license ex dst q =>
    cases ex <;> cases dst <;> exact ⟨bound, empty⟩
  | borrow dst q p => cases dst <;> exact ⟨bound, empty⟩

/-- All histories, including split transfers, other asset spending, changes
    of designation and any accepted amendments that leave the rule in force. -/
theorem outside_general_bound {d : Deal} {r : Rules} {s : State}
    (h : Reachable d r s) (active : s.waived = false)
    (closed : ¬ OnwardTerms d r) : s.ip.outside + s.general ≤ d.general := by
  suffices Limited d r s.ip s.general from this.1
  induction h with
  | initial => simp [Limited, start, Book.inside]
  | @next s a _ ok ih =>
    cases a with
    | amend c v =>
      cases c with
      | waive => contradiction
      | lowerThreshold => exact ih active
    | designate =>
      obtain ⟨bound, empty⟩ := ih active
      simp only [objection, designationCheck, first_none, need_none] at ok
      exact ⟨by simp only [update, reclassify]; omega, empty⟩
    | act k m =>
      cases k with
      | operating =>
        obtain ⟨bound, empty⟩ := ih active
        exact ⟨by simp only [update, State.put]; omega, empty⟩
      | ip =>
        have ha : s.waived = false := active
        simp only [objection, first_none, State.book, ha] at ok
        exact post_limited d r s m closed (ih ha) ok.1 ok.2.1 ok.2.2

/-- Necessary and sufficient conditions for an unwaived $250M outside position.
    The direct-only switch is deliberately absent from the right hand side. -/
theorem cayman_250_iff (r : Rules) (inKind defaulted : Bool) :
    let d := { JCrew.deal with inKind, defaulted }
    (∃ s, Reachable d r s ∧ s.waived = false ∧ 250 ≤ s.ip.outside) ↔
      OnwardTerms d r := by
  intro d
  constructor
  · rintro ⟨s, h, active, amount⟩
    apply Classical.byContradiction
    intro closed
    have bound : s.ip.outside + s.general ≤ 100 := outside_general_bound h active closed
    omega
  · rintro ⟨hi, ho, hu, hk, hd⟩
    have firstOk : objection d r (start d) JCrew.cayman = none := by
      simp [objection, JCrew.cayman, JCrew.invest, resources, start, State.book,
        Book.licensed, blocker, covers, Move.destination, hi, hu, permissions,
        Move.spendSpecific, Move.spendGeneral, Move.draw, d, JCrew.deal]
    have nextOk : objection d r (update (start d) JCrew.cayman) JCrew.onward = none := by
      change inKind = true at hk
      change defaulted = false at hd
      simp [objection, JCrew.onward, JCrew.passOn, JCrew.cayman, JCrew.invest,
        resources, update, post, State.book, State.put, start, Book.inside, blocker, covers,
        Move.destination, ho, hu, permissions, Move.spendSpecific, Move.spendGeneral,
        Move.draw, d, JCrew.deal, hk, hd]
    exact ⟨_, .next _ (.next _ .initial firstOk) nextOk, rfl, Nat.le_refl _⟩

/-- Characterize every direct amount, including zero and amounts above stock. -/
theorem direct_amount_iff (q : Nat) :
    (run JCrew.deal original [JCrew.direct q]).error = none ↔ 0 < q ∧ q ≤ 100 := by
  have h : objection JCrew.deal original (start JCrew.deal) (JCrew.direct q) = none ↔
      0 < q ∧ q ≤ 100 := by
    simp [objection, JCrew.direct, JCrew.deal, original, resources, State.book, start,
      Book.licensed, blocker, covers, Move.destination, permissions, Move.spendSpecific,
      Move.spendGeneral, Move.draw]
    omega
  rw [← h]
  simp only [run, replay]
  split <;> simp_all

/-- The same restricted non-guarantor may receive any nonzero permitted
    ordinary license up to the available stock, with all title still pledged. -/
theorem l2_keeps_license (d : Deal) (q : Nat) (permitted : d.licenseAllowed = true)
    (pos : 0 < q) (stock : q ≤ d.ip) :
    let a := Action.act .ip (.license false .inside q)
    run d l2 [a] =
      ⟨{ start d with ip := { home := d.ip, ordinary := q } }, 1, none⟩ := by
  intro a
  have ok : objection d l2 (start d) a = none := by
    simp [a, objection, start, resources, State.book, Book.licensed, blocker, covers,
      Move.destination, l2, allSenders, l1, permissions, Move.spendSpecific,
      Move.spendGeneral, Move.draw, permitted, pos, stock]
  simp [run, replay, ok, update, a, start, State.book, State.put, post,
    Move.spendSpecific, Move.spendGeneral, Move.draw] at *

end LVE
