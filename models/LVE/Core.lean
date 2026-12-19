import Std

/-!
The ledger has one borrowing group, one additional guarantor that can be
redesignated, one restricted non-guarantor and an unrestricted recipient
pool. Capacities are shared across assets. No input can choose a lien release.
-/
namespace LVE

inductive Asset where
  | ip | operating
  deriving DecidableEq, Repr

inductive Form where
  | contribution | sale | distribution
  deriving DecidableEq, Repr

inductive Sender where
  | borrower | inside
  deriving DecidableEq, Repr

inductive Recipient where
  | guarantor | inside | outside
  deriving DecidableEq, Repr

/-- The two quantities are the specific and general lots. From the borrower
    they allocate capacity. From the inside subsidiary they identify the lots
    previously received. The general lot of an internal delivery costs nothing. -/
inductive Move where
  | transfer (form : Form) (src : Sender) (dst : Recipient) (specific general : Nat)
  | license (exclusive : Bool) (dst : Recipient) (units : Nat)
  | borrow (debtor : Recipient) (pledge principal : Nat)
  deriving DecidableEq, Repr

inductive Change where
  | waive | lowerThreshold
  deriving DecidableEq, Repr

/-- Written consents of two illustrative affected lenders with 51 and 49 votes. -/
structure Ballot where
  a : Bool
  b : Bool
  deriving DecidableEq, Repr

def Ballot.majority (v : Ballot) : Bool :=
  decide (50 < (if v.a then 51 else 0) + (if v.b then 49 else 0))

def Ballot.unanimous (v : Ballot) : Bool := v.a && v.b

inductive Action where
  | act (asset : Asset) (move : Move)
  | designate
  | amend (change : Change) (votes : Ballot)
  deriving DecidableEq, Repr

/-- Deal facts. Debt principal is in USD millions even in a unitized asset pool. -/
structure Deal where
  ip : Nat
  operating : Nat := 0
  specific : Nat
  general : Nat
  credit : Nat := 0
  inKind : Bool := true
  defaulted : Bool := false
  retainInside : Bool := false
  retainOutside : Bool := false
  licenseAllowed : Bool := true
  deriving DecidableEq, Repr

structure Rules where
  direct : Bool := false
  onward : Bool := false
  inside : Bool := false
  exclusive : Bool := false
  designation : Bool := false
  allMaterial : Bool := false
  entrenched : Bool := false
  noUnrestricted : Bool := false
  deriving DecidableEq, Repr

def original : Rules := {}
def l1 : Rules := { direct := true }
def allSenders : Rules := { l1 with onward := true }
def noUnrestricted : Rules := { noUnrestricted := true }
def l2 : Rules :=
  { allSenders with inside := true, exclusive := true, designation := true }
def l3 : Rules := { l2 with allMaterial := true, entrenched := true }

/-- The first five fields partition original title. The remaining fields are
    use rights and security interests, never additional title. -/
structure Book where
  home : Nat := 0
  guarantor : Nat := 0
  specific : Nat := 0
  general : Nat := 0
  outside : Nat := 0
  useGuarantor : Nat := 0
  useInside : Nat := 0
  useOutside : Nat := 0
  ordinary : Nat := 0
  pledgedInside : Nat := 0
  pledgedOutside : Nat := 0
  debtInside : Nat := 0
  debtOutside : Nat := 0
  deriving DecidableEq, Repr

def Book.inside (b : Book) := b.specific + b.general
def Book.loanParties (b : Book) := b.home + b.guarantor
def Book.outflow (b : Book) := b.inside + b.outside
def Book.title (b : Book) := b.loanParties + b.outflow
def Book.licensed (b : Book) := b.useGuarantor + b.useInside + b.useOutside

/-- Old security follows the deal's release terms, independent of the blocker. -/
def Book.secured (b : Book) (d : Deal) :=
  b.loanParties + (if d.retainInside then b.inside else 0) +
    (if d.retainOutside then b.outside else 0)

def Book.primed (b : Book) := b.pledgedInside + b.pledgedOutside

def Book.protected (b : Book) (d : Deal) (initial : Nat) : Prop :=
  b.loanParties = initial ∧ b.secured d = initial ∧
  b.useInside + b.useOutside = 0 ∧ b.primed = 0 ∧ b.debtInside + b.debtOutside = 0

structure State where
  ip : Book
  operating : Book
  specific : Nat
  general : Nat
  credit : Nat
  designated : Bool := false
  waived : Bool := false
  relaxed : Bool := false
  deriving DecidableEq, Repr

def start (d : Deal) : State :=
  { ip := { home := d.ip }, operating := { home := d.operating },
    specific := d.specific, general := d.general, credit := d.credit }

def State.book (s : State) : Asset → Book
  | .ip => s.ip
  | .operating => s.operating

def State.put (s : State) (k : Asset) (b : Book) : State :=
  match k with
  | .ip => { s with ip := b }
  | .operating => { s with operating := b }

/-- Pure accounting. Guards below the contract layer check every debit first. -/
def post (b : Book) : Move → Book
  | .transfer _ .borrower .guarantor _ g =>
      { b with home := b.home - g, guarantor := b.guarantor + g }
  | .transfer _ .borrower .inside n g =>
      { b with home := b.home - (n + g), specific := b.specific + n, general := b.general + g }
  | .transfer _ .borrower .outside _ g =>
      { b with home := b.home - g, outside := b.outside + g }
  | .transfer _ .inside .outside n g =>
      { b with specific := b.specific - n, general := b.general - g,
               outside := b.outside + (n + g) }
  | .transfer _ .inside _ _ _ => b
  | .license false _ q => { b with ordinary := b.ordinary + q }
  | .license true .guarantor q => { b with useGuarantor := b.useGuarantor + q }
  | .license true .inside q => { b with useInside := b.useInside + q }
  | .license true .outside q => { b with useOutside := b.useOutside + q }
  | .borrow .inside q p =>
      { b with pledgedInside := b.pledgedInside + q, debtInside := b.debtInside + p }
  | .borrow .outside q p =>
      { b with pledgedOutside := b.pledgedOutside + q, debtOutside := b.debtOutside + p }
  | .borrow .guarantor _ _ => b

def reclassify (b : Book) : Book :=
  { b with guarantor := 0, outside := b.outside + b.guarantor,
           useGuarantor := 0, useOutside := b.useOutside + b.useGuarantor }

def Move.spendSpecific : Move → Nat
  | .transfer _ .borrower .inside n _ => n
  | _ => 0

def Move.spendGeneral : Move → Nat
  | .transfer _ .borrower .inside _ g | .transfer _ .borrower .outside _ g => g
  | _ => 0

def Move.draw : Move → Nat
  | .borrow _ _ p => p
  | _ => 0

def update (s : State) : Action → State
  | .act k m =>
      { s.put k (post (s.book k) m) with
        specific := s.specific - m.spendSpecific,
        general := s.general - m.spendGeneral, credit := s.credit - m.draw }
  | .designate =>
      { s with ip := reclassify s.ip, operating := reclassify s.operating,
               general := s.general - (s.ip.guarantor + s.operating.guarantor), designated := true }
  | .amend .waive _ => { s with waived := true }
  | .amend .lowerThreshold _ => { s with relaxed := true }

end LVE
