import LVE.Perimeter

namespace LVE

/-- Conservation is separate from the permissions that allow each movement.
    The only debits leaving a loan party draw on a shared finite budget. -/
private theorem posting_balances (d : Deal) (b : Book) (m : Move)
    (ok : resources d b m = none) :
    (post b m).title = b.title ∧
    (post b m).outflow = b.outflow + m.spendSpecific + m.spendGeneral ∧
    (post b m).debtInside + (post b m).debtOutside =
      b.debtInside + b.debtOutside + m.draw := by
  cases m with
  | transfer f src dst n g =>
    cases src <;> cases dst <;>
      simp [resources, post, Book.title, Book.loanParties, Book.outflow, Book.inside,
            Move.spendSpecific, Move.spendGeneral, Move.draw] at ok ⊢ <;> omega
  | license ex dst q => cases ex <;> cases dst <;> exact ⟨rfl, rfl, rfl⟩
  | borrow dst q p =>
    cases dst <;> simp [resources, post, Book.title, Book.loanParties, Book.outflow,
      Book.inside, Move.spendSpecific, Move.spendGeneral, Move.draw] at ok ⊢ <;> omega

structure Balanced (d : Deal) (s : State) : Prop where
  ip : s.ip.title = d.ip
  operating : s.operating.title = d.operating
  baskets : s.ip.outflow + s.operating.outflow + s.specific + s.general =
    d.specific + d.general
  lending : s.ip.debtInside + s.ip.debtOutside + s.operating.debtInside +
    s.operating.debtOutside + s.credit = d.credit

theorem accounting {d : Deal} {r : Rules} {s : State}
    (h : Reachable d r s) : Balanced d s := by
  induction h with
  | initial => constructor <;> simp [start, Book.title, Book.loanParties, Book.outflow, Book.inside]
  | @next s a _ ok ih =>
    rcases ih with ⟨hi, ho, hb, hl⟩
    cases a with
    | amend c _ => cases c <;> exact ⟨hi, ho, hb, hl⟩
    | designate =>
      simp [objection, designationCheck] at ok
      constructor <;>
        simp only [update, reclassify, Book.title, Book.loanParties, Book.outflow,
          Book.inside] at * <;> omega
    | act k m =>
      simp only [objection, first_none, permissions, need_none] at ok
      obtain ⟨ht, hx, hf⟩ := posting_balances d _ _ ok.1
      cases k <;> constructor <;> simp only [State.book, State.put, update] at * <;> omega

theorem title_conserved {d : Deal} {r : Rules} {s : State} (h : Reachable d r s) :
    s.ip.title = d.ip ∧ s.operating.title = d.operating :=
  ⟨(accounting h).ip, (accounting h).operating⟩

theorem basket_bound {d : Deal} {r : Rules} {s : State} (h : Reachable d r s) :
    d.ip - (d.specific + d.general) ≤ s.ip.loanParties := by
  obtain ⟨hi, _, hb, _⟩ := accounting h
  unfold Book.title at hi
  omega

/-- No title, exclusive use, new collateral or new principal at either
    non-guarantor. The old lien is checked separately against original stock. -/
def Intact (b : Book) : Prop :=
  b.outflow = 0 ∧ b.useInside + b.useOutside = 0 ∧ b.primed = 0 ∧
    b.debtInside + b.debtOutside = 0

def FullScope (r : Rules) (k : Asset) : Prop :=
  covers r k = true ∧ r.direct = true ∧ r.onward = true ∧
  r.inside = true ∧ r.exclusive = true ∧ r.designation = true

private theorem posting_intact (d : Deal) (r : Rules) (k : Asset) (b : Book) (m : Move)
    (scope : FullScope r k) (hi : Intact b)
    (ok : resources d b m = none) (clear : blocker r k false m = none) :
    Intact (post b m) := by
  obtain ⟨hc, hd, ho, hn, he, _⟩ := scope
  cases m with
  | transfer f src dst n g =>
    cases src <;> cases dst <;>
      simp [resources, blocker, Move.destination, hc, hd, ho, hn] at ok clear <;>
      first | exact hi | split at clear <;> contradiction
  | license ex dst q =>
    cases ex <;> cases dst <;>
      simp [blocker, Move.destination, hc, he] at clear <;>
      first | exact hi | split at clear <;> contradiction
  | borrow dst q p =>
    cases dst <;> simp [resources, Book.inside, Intact, Book.outflow] at ok hi <;> omega

private theorem reclassify_intact (b : Book) (hi : Intact b) (empty : atGuarantor b = 0) :
    Intact (reclassify b) := by
  simp only [Intact, Book.outflow, Book.inside, Book.primed, reclassify, atGuarantor] at *
  omega

theorem perimeter_intact {d : Deal} {r : Rules} {s : State} {k : Asset}
    (h : Reachable d r s) (scope : FullScope r k) (active : s.waived = false) :
    Intact (s.book k) := by
  induction h with
  | initial => cases k <;> exact ⟨rfl, rfl, rfl, rfl⟩
  | @next s a _ ok ih =>
    cases a with
    | amend c v =>
      cases c with
      | waive => contradiction
      | lowerThreshold => cases k <;> exact ih active
    | designate =>
      change s.waived = false at active
      have clear := ih active
      obtain ⟨hc, _, _, _, _, hg⟩ := scope
      simp [objection, designationCheck, active, hg] at ok
      cases k with
      | ip => exact reclassify_intact s.ip clear ok.2.2.2.1.1
      | operating =>
        simp [covers] at hc
        exact reclassify_intact s.operating clear (by simpa [hc] using ok.2.2.2.1.2)
    | act asset m =>
      have ha : s.waived = false := by cases asset <;> exact active
      have clear := ih ha
      simp only [objection, first_none, ha] at ok
      cases k <;> cases asset
      · exact posting_intact d r .ip s.ip m scope clear ok.1 ok.2.1
      · exact clear
      · exact clear
      · exact posting_intact d r .operating s.operating m scope clear ok.1 ok.2.1

private theorem old_security (d : Deal) (b : Book) (n : Nat) (hi : Intact b)
    (total : b.title = n) : b.protected d n := by
  unfold Book.title at total
  obtain ⟨h, hu, hp, hf⟩ := hi
  have hl : b.loanParties = n := by omega
  have hsec : b.secured d = n := by
    simp only [Book.outflow] at h
    unfold Book.secured
    split <;> split <;> omega
  exact ⟨hl, hsec, hu, hp, hf⟩

theorem l2_protects_ip {d : Deal} {s : State} (h : Reachable d l2 s)
    (active : s.waived = false) : s.ip.protected d d.ip :=
  old_security d s.ip d.ip
    (perimeter_intact (k := .ip) h ⟨rfl, rfl, rfl, rfl, rfl, rfl⟩ active) (accounting h).ip

theorem l3_protects_assets {d : Deal} {s : State} (h : Reachable d l3 s)
    (active : s.waived = false) : s.ip.protected d d.ip ∧ s.operating.protected d d.operating :=
  ⟨old_security d s.ip d.ip
    (perimeter_intact (k := .ip) h ⟨rfl, rfl, rfl, rfl, rfl, rfl⟩ active) (accounting h).ip,
   old_security d s.operating d.operating
    (perimeter_intact (k := .operating) h ⟨rfl, rfl, rfl, rfl, rfl, rfl⟩ active)
    (accounting h).operating⟩

end LVE
