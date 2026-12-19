import LVE.Locks

namespace LVE.JCrew

/-- LVE-2026-0006@1. USD millions. No other headroom or replenishment. -/
def deal : Deal := { ip := 347, specific := 150, general := 100 }

def direct (q : Nat) : Action :=
  .act .ip (.transfer .contribution .borrower .outside 0 q)

def invest (n g : Nat) : Action :=
  .act .ip (.transfer .contribution .borrower .inside n g)

def passOn (n g : Nat) : Action :=
  .act .ip (.transfer .contribution .inside .outside n g)

def cayman := invest 150 100
def onward := passOn 150 100
def route := [cayman, onward]

def afterFirst : State :=
  { ip := { home := 97, specific := 150, general := 100 },
    operating := {}, specific := 0, general := 0, credit := 0 }

def afterSecond : State :=
  { afterFirst with ip := { home := 97, outside := 250 } }

theorem direct_250_fails :
    run deal original [direct 250] = ⟨start deal, 0, some .generalCap⟩ := by decide

theorem direct_boundary :
    (run deal original [direct 100]).state.ip.outside = 100 ∧
    (run deal original [direct 101]).error = some .generalCap := by decide

theorem both_baskets_fund_cayman :
    run deal original [cayman] = ⟨afterFirst, 1, none⟩ ∧
    run deal original [invest 150 0, invest 0 100] = ⟨afterFirst, 2, none⟩ := by decide

theorem funded_onward :
    run deal original route = ⟨afterSecond, 2, none⟩ ∧
    afterSecond.ip.secured deal = 97 := by decide

theorem original_baskets_limit_outflow {s : State} (h : Reachable deal original s) :
    97 ≤ s.ip.loanParties := basket_bound h

theorem l1_stops_direct_only :
    run deal l1 [direct 100] = ⟨start deal, 0, some .direct⟩ ∧
    run deal l1 [direct 250] = ⟨start deal, 0, some .direct⟩ ∧
    run deal l1 route = ⟨afterSecond, 2, none⟩ := by decide

theorem shared_capacity_cannot_be_reused :
    run deal original [cayman, direct 1] = ⟨afterFirst, 1, some .generalCap⟩ ∧
    (run deal original [direct 1, cayman]).error = some .generalCap ∧
    run deal original (route ++ [invest 1 0]) = ⟨afterSecond, 2, some .specificCap⟩ ∧
    run deal original (route ++ [passOn 0 1]) = ⟨afterSecond, 2, some .ownership⟩ := by decide

theorem no_unfunded_pass_through :
    (run deal original [onward]).error = some .ownership ∧
    (run deal original [invest 0 100, passOn 1 0]).error = some .ownership ∧
    (run deal original [invest 150 0, passOn 150 1]).error = some .ownership := by decide

theorem cash_only_stops_onward :
    run { deal with inKind := false } original route =
      ⟨afterFirst, 1, some .cashOnly⟩ := by decide

theorem no_unrestricted_stops_second_hop :
    run deal noUnrestricted route = ⟨afterFirst, 1, some .noUnrestricted⟩ ∧
    run deal allSenders route = ⟨afterFirst, 1, some .onward⟩ := by decide

theorem l2_stops_first_hop :
    run deal l2 route = ⟨start deal, 0, some .inside⟩ ∧
    run deal l2 [direct 100] = ⟨start deal, 0, some .direct⟩ := by decide

/-- Controls below are synthetic comparisons with the same accounting. -/
def ordinary : Action := .act .ip (.license false .inside 1)
def exclusive : Action := .act .ip (.license true .inside 1)
def internal : Action := .act .ip (.transfer .sale .borrower .guarantor 0 10)
def withEquipment : Deal := { deal with operating := 12 }
def equipment : Action := .act .operating (.transfer .sale .borrower .inside 12 0)

theorem l2_allows_ordinary_course :
    run deal l2 [ordinary] =
      ⟨{ start deal with ip := { home := 347, ordinary := 1 } }, 1, none⟩ ∧
    (run withEquipment l2 [equipment]).state.operating.inside = 12 ∧
    (run withEquipment l2 [equipment]).state.specific = 138 ∧
    (run withEquipment l2 [internal]).state.ip.guarantor = 10 := by decide

theorem exclusive_license_gap :
    (run deal { l2 with exclusive := false } [exclusive]).state.ip.useInside = 1 ∧
    run deal l2 [exclusive] = ⟨start deal, 0, some .exclusive⟩ := by decide

theorem designation_gap :
    (run deal { l2 with designation := false } [internal, .designate]).state.ip.outside = 10 ∧
    (run deal l2 [internal, .designate]).error = some .designation ∧
    (run { deal with defaulted := true } original [internal, .designate]).error =
      some .eventOfDefault := by decide

def majority : Ballot := ⟨true, false⟩
def both : Ballot := ⟨true, true⟩
def waiver : Action := .amend .waive majority

theorem majority_waiver_and_l3 :
    (run deal l2 (waiver :: route)).state.ip.outside = 250 ∧
    (run deal l3 (waiver :: route)).error = some .affected ∧
    (run deal l3 [.amend .lowerThreshold majority, waiver]).error = some .affected ∧
    (run deal l3 [.amend .lowerThreshold both, waiver, cayman]).state.ip.inside = 250 ∧
    (run withEquipment l3 [equipment]).error = some .inside ∧
    (run deal l3 [ordinary]).state.ip.ordinary = 1 := by decide

/-- Financing is tested before introducing any second deal. Seven is an
    arbitrary credit limit, independent of the collateral units. -/
def testCredit : Deal := { deal with credit := 7 }
def loan (q p : Nat) : Action := .act .ip (.borrow .inside q p)

theorem financing_needs_unencumbered_title :
    (run testCredit original [loan 1 1]).error = some .encumbered ∧
    (run testCredit original [cayman, loan 250 7]).state.ip.pledgedInside = 250 ∧
    (run testCredit original [cayman, loan 250 7]).state.ip.debtInside = 7 ∧
    (run testCredit original [cayman, loan 250 1, loan 1 1]).error = some .encumbered ∧
    (run testCredit original [cayman, loan 250 1, onward]).error = some .encumbered ∧
    (run testCredit original [cayman, loan 1 8]).error = some .facility ∧
    (run { testCredit with retainInside := true } original [cayman, loan 250 7]).error =
      some .priorLien := by decide

theorem unchanged_license_permission_matters :
    (run { deal with licenseAllowed := false } l2 [ordinary]).error = some .noLicense ∧
    (run deal l2 [.act .ip (.license false .inside 348)]).error = some .ownership ∧
    (run deal l2 [.act .ip (.license false .inside 0)]).error = some .zero := by decide

theorem alternative_lien_timing :
    let d := { deal with retainInside := true }
    (run d original [cayman]).state.ip.secured d = 347 ∧
    (run d original route).state.ip.secured d = 97 ∧
    afterFirst.ip.secured deal = 97 := by decide

theorem no_vote_overrides_base_limits :
    (run deal l2 [.amend .waive ⟨false, true⟩]).error = some .majority ∧
    (run deal l3 [.amend .waive both, direct 100]).state.ip.outside = 100 ∧
    (run deal l3 [.amend .waive both, direct 250]).error = some .generalCap ∧
    (run deal l2 [waiver, onward]).error = some .ownership := by decide

theorem reclassification_checks_whole_inventory :
    let right := Action.act .ip (.license true .guarantor 1)
    let line := Action.act .operating (.transfer .contribution .borrower .guarantor 0 12)
    let restricted := { withEquipment with general := 21 }
    (run restricted original [internal, line, .designate]).error = some .generalCap ∧
    (run deal original [.designate, .designate]).error = some .closedEntity ∧
    (run deal original [.designate, internal]).error = some .closedEntity ∧
    (run deal original [right, .designate]).state.ip.useOutside = 1 ∧
    (run deal l2 [right, .designate]).error = some .designation := by decide

end LVE.JCrew
