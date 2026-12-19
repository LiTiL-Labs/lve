import LVE.Core

namespace LVE

inductive Stop where
  | zero | ownership | origin | encumbered | priorLien | facility | closedEntity
  | specificCap | generalCap | cashOnly | eventOfDefault | noLicense
  | direct | onward | inside | exclusive | designation | noUnrestricted
  | majority | affected
  deriving DecidableEq, Repr

/-- Left-biased so a replay has a reproducible first ground for refusal. -/
def first : Option Stop → Option Stop → Option Stop
  | some e, _ => some e
  | none, y => y

local infixr:55 " <+> " => first

def need (p : Prop) [Decidable p] (reason : Stop) : Option Stop :=
  if p then none else some reason

@[simp] theorem first_none (a b : Option Stop) :
    first a b = none ↔ a = none ∧ b = none := by cases a <;> simp [first]

@[simp] theorem need_none (p : Prop) [Decidable p] (r : Stop) :
    need p r = none ↔ p := by simp [need]

/-- Title and third-party rights. A contribution must precede any onward use.
    A new first lien is possible only where original security did not follow. -/
def resources (d : Deal) (b : Book) : Move → Option Stop
  | .transfer _ .borrower dst n g =>
      need (0 < n + g) .zero <+>
      need (dst = .inside ∨ n = 0) .origin <+>
      need (b.licensed + n + g ≤ b.home) .ownership
  | .transfer _ .inside dst n g =>
      need (dst = .outside) .origin <+> need (0 < n + g) .zero <+>
      need (n ≤ b.specific ∧ g ≤ b.general) .ownership <+>
      need (b.pledgedInside + n + g ≤ b.inside) .encumbered
  | .license _ _ q =>
      need (0 < q) .zero <+> need (b.licensed + q ≤ b.home) .ownership
  | .borrow dst q p =>
      need (0 < q ∧ 0 < p) .zero <+>
      match dst with
      | .guarantor => some .priorLien
      | .inside => need (d.retainInside = false) .priorLien <+>
                   need (b.pledgedInside + q ≤ b.inside) .encumbered
      | .outside => need (d.retainOutside = false) .priorLien <+>
                    need (b.pledgedOutside + q ≤ b.outside) .encumbered

def Move.destination : Move → Recipient
  | .transfer _ _ dst _ _ | .license _ dst _ | .borrow dst _ _ => dst

def covers (r : Rules) (k : Asset) : Bool := k == .ip || r.allMaterial

/-- Scope is independent of quantities. The published L1 cares who sends.
    A ban on unrestricted subsidiaries removes that destination entirely. -/
def blocker (r : Rules) (k : Asset) (waived : Bool) (m : Move) : Option Stop :=
  if r.noUnrestricted && m.destination == .outside then some .noUnrestricted
  else if waived || !(covers r k) then none
  else match m with
    | .transfer _ .borrower .outside _ _ => need (r.direct = false) .direct
    | .transfer _ .inside .outside _ _ => need (r.onward = false) .onward
    | .transfer _ _ .inside _ _ => need (r.inside = false) .inside
    | .license true dst _ => need (dst = .guarantor ∨ r.exclusive = false) .exclusive
    | _ => none

def permissions (d : Deal) (s : State) (m : Move) : Option Stop :=
  need (m.destination ≠ .guarantor ∨ s.designated = false) .closedEntity <+>
  need (m.spendSpecific ≤ s.specific) .specificCap <+>
  need (m.spendGeneral ≤ s.general) .generalCap <+>
  need (m.draw ≤ s.credit) .facility <+>
  match m with
  | .transfer _ .inside _ _ _ => need (d.inKind = true) .cashOnly <+>
                                  need (d.defaulted = false) .eventOfDefault
  | .transfer _ .borrower .outside _ _ => need (d.defaulted = false) .eventOfDefault
  | .license _ _ _ => need (d.licenseAllowed = true) .noLicense
  | _ => none

def atGuarantor (b : Book) := b.guarantor + b.useGuarantor

/-- Redesignation removes the guarantor's title and exclusive rights from
    the guarantee group. Its title consumes general investment capacity. -/
def designationCheck (d : Deal) (r : Rules) (s : State) : Option Stop :=
  need (s.designated = false) .closedEntity <+>
  need (r.noUnrestricted = false) .noUnrestricted <+>
  need (d.defaulted = false) .eventOfDefault <+>
  need (s.waived = true ∨ r.designation = false ∨
    (atGuarantor s.ip = 0 ∧ (r.allMaterial = false ∨ atGuarantor s.operating = 0))) .designation <+>
  need (s.ip.guarantor + s.operating.guarantor ≤ s.general) .generalCap

def objection (d : Deal) (r : Rules) (s : State) : Action → Option Stop
  | .act k m => resources d (s.book k) m <+> blocker r k s.waived m <+> permissions d s m
  | .designate => designationCheck d r s
  | .amend _ votes =>
      need (votes.majority = true) .majority <+>
      need (r.entrenched = false ∨ s.relaxed = true ∨ votes.unanimous = true) .affected

inductive Reachable (d : Deal) (r : Rules) : State → Prop where
  | initial : Reachable d r (start d)
  | next {s : State} (a : Action) :
      Reachable d r s → objection d r s a = none → Reachable d r (update s a)

/-- The rejected step is not posted. The last valid state remains visible. -/
structure Result where
  state : State
  accepted : Nat := 0
  error : Option Stop := none
  deriving DecidableEq, Repr

def replay (d : Deal) (r : Rules) (s : State) : List Action → Result
  | [] => { state := s }
  | a :: rest =>
    match objection d r s a with
    | some e => { state := s, error := some e }
    | none =>
      let tail := replay d r (update s a) rest
      { tail with accepted := tail.accepted + 1 }

def run (d : Deal) (r : Rules) := replay d r (start d)

theorem replay_sound (d : Deal) (r : Rules) (xs : List Action) {s : State}
    (h : Reachable d r s) : Reachable d r (replay d r s xs).state := by
  induction xs generalizing s with
  | nil => exact h
  | cons a xs ih =>
    simp only [replay]
    split
    · exact h
    · exact ih (.next a h (by assumption))

theorem run_sound (d : Deal) (r : Rules) (xs : List Action) :
    Reachable d r (run d r xs).state :=
  replay_sound d r xs .initial

end LVE
