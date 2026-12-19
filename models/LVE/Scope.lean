import LVE.JCrew

namespace LVE

/-- Scope for this opening inventory. No intermediary holds any of the
    original IP at inception. A structural ban can replace two clauses. -/
def Coverage (r : Rules) : Prop :=
  r.inside = true ∧ r.exclusive = true ∧
  (r.noUnrestricted = true ∨ (r.direct = true ∧ r.designation = true))

private theorem accepts_l2 (r : Rules) (d : Deal) (s : State) (k : Asset) (m : Move)
    (scope : Coverage r) (active : s.waived = false) (empty : s.ip.inside = 0)
    (res : resources d (s.book k) m = none)
    (ok : blocker r k s.waived m = none) : blocker l2 k s.waived m = none := by
  cases k with
  | operating => simp [blocker, covers, l2, allSenders, l1]
  | ip =>
    obtain ⟨hi, he, ext⟩ := scope
    cases m with
    | borrow dst q p => simp [blocker, l2, allSenders, l1]
    | license ex dst q =>
      cases ex <;> cases dst <;>
        simp [blocker, Move.destination, active, covers, he, l2, allSenders, l1] at ok ⊢ <;>
        split at ok <;> contradiction
    | transfer f src dst n g =>
      cases src with
      | borrower =>
        cases dst <;> rcases ext with hu | ⟨hd, _⟩ <;>
          simp [blocker, Move.destination, active, covers, hi, *, l2, allSenders, l1] at ok ⊢ <;>
          split at ok <;> contradiction
      | inside =>
        cases dst <;> simp [resources, State.book] at res
        unfold Book.inside at empty
        omega

/-- Every accepted history with these terms still in force can be replayed
    under L2. The onward clause may be absent. Earlier steps and the balance
    invariant imply that a restricted non-guarantor has no IP to send. -/
theorem covered_history {d : Deal} {r : Rules} {s : State}
    (scope : Coverage r) (h : Reachable d r s) (active : s.waived = false) :
    Reachable d l2 s := by
  induction h with
  | initial => exact .initial
  | @next s a _ ok ih =>
    have prior : s.waived = false := by
      cases a with
      | amend c _ => cases c <;> first | exact active | contradiction
      | designate => exact active
      | act k _ => cases k <;> exact active
    have earlier := ih prior
    apply Reachable.next a earlier
    cases a with
    | amend c v =>
      simp [objection, l2, allSenders, l1] at ok ⊢
      exact ok.1
    | designate =>
      obtain ⟨_, _, hu | ⟨_, hd⟩⟩ := scope
      · simp [objection, designationCheck, hu] at ok
      · simp [objection, designationCheck, hd, l2, allSenders, l1] at ok ⊢
        exact ⟨ok.1, ok.2.2.1, Or.imp_right And.left ok.2.2.2.1, ok.2.2.2.2⟩
    | act k m =>
      have total := (accounting earlier).ip
      have lp := (l2_protects_ip earlier prior).1
      unfold Book.title Book.outflow at total
      have empty : s.ip.inside = 0 := by omega
      simp only [objection, first_none] at ok ⊢
      exact ⟨ok.1, accepts_l2 r d s k m scope prior empty ok.1 ok.2.1, ok.2.2⟩

/-- Necessity uses four concrete counterexamples with unchanged deal facts.
    Sufficiency holds at any horizon by induction, including designations. -/
theorem jcrew_coverage_iff (r : Rules) :
    (∀ s, Reachable JCrew.deal r s → s.waived = false →
        s.ip.protected JCrew.deal JCrew.deal.ip) ↔ Coverage r := by
  constructor
  · intro safe
    have one (a : Action) (ok : objection JCrew.deal r (start JCrew.deal) a = none)
        (active : (update (start JCrew.deal) a).waived = false) :=
      safe _ (.next a .initial ok) active
    refine ⟨?_, ?_, ?_⟩
    · cases hi : r.inside with
      | true => rfl
      | false =>
        have h := one JCrew.cayman (by
          simp [objection, JCrew.cayman, JCrew.invest, JCrew.deal, start, resources, State.book,
            Book.licensed, blocker, Move.destination, covers, hi, permissions, Move.spendSpecific,
            Move.spendGeneral, Move.draw]) rfl
        have impossible : (97 : Nat) = 347 := h.1
        contradiction
    · cases he : r.exclusive with
      | true => rfl
      | false =>
        have h := one JCrew.exclusive (by
          simp [objection, JCrew.exclusive, JCrew.deal, start, resources, State.book,
            Book.licensed, blocker, Move.destination, covers, he, permissions, Move.spendSpecific,
            Move.spendGeneral, Move.draw]) rfl
        have impossible : (1 : Nat) = 0 := h.2.2.1
        contradiction
    · cases hu : r.noUnrestricted with
      | true => exact Or.inl rfl
      | false =>
        right
        constructor
        · cases hd : r.direct with
          | true => rfl
          | false =>
            have h := one (JCrew.direct 100) (by
              simp [objection, JCrew.direct, JCrew.deal, start, resources, State.book,
                Book.licensed, blocker, Move.destination, covers, hu, hd, permissions,
                Move.spendSpecific, Move.spendGeneral, Move.draw]) rfl
            have impossible : (247 : Nat) = 347 := h.1
            contradiction
        · cases hg : r.designation with
          | true => rfl
          | false =>
            have initOk : objection JCrew.deal r (start JCrew.deal) JCrew.internal = none := by
              simp [objection, JCrew.internal, JCrew.deal, start, resources, State.book,
                Book.licensed, blocker, Move.destination, covers, hu, permissions,
                Move.spendSpecific, Move.spendGeneral, Move.draw]
            have nextOk : objection JCrew.deal r (update (start JCrew.deal) JCrew.internal)
                .designate = none := by
              simp [objection, JCrew.internal, JCrew.deal, start, update, State.book, State.put,
                post, designationCheck, hg, hu, Move.spendGeneral]
            have h := safe _ (.next _ (.next _ .initial initOk) nextOk) rfl
            have impossible : (337 : Nat) = 347 := h.1
            contradiction
  · exact fun scope _ h active => l2_protects_ip (covered_history scope h active) active

end LVE
