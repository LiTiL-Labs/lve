import LVE.Backing
import LVE.Locks
import LVE.RetroSearch

namespace LVE.Pluralsight
open RetroSearch

/-- A general result about the unrestricted-subsidiary ban. It uses no
    historical amounts, and holds for every positive secured draw size. -/
private theorem open_inside (d : Deal) (n g p : Nat) (qty : 0 < n + g)
    (stock : n + g ≤ d.ip) (hs : n ≤ d.specific) (hg : g ≤ d.general)
    (loan : 0 < p) (funds : p ≤ d.credit) (free : d.retainInside = false) :
    ∃ s, Reachable d noUnrestricted s ∧ priming d s ∧ s.ip.debtInside = p := by
  let a := Action.act .ip (.transfer .contribution .borrower .inside n g)
  let b := Action.act .ip (.borrow .inside (n + g) p)
  have firstOk : objection d noUnrestricted (start d) a = none := by
    simp [a, objection, resources, blocker, permissions, start, State.book, Book.licensed,
          Move.destination, Move.spendSpecific, Move.spendGeneral, Move.draw,
          noUnrestricted, covers, qty, stock, hs, hg]
  have secondOk : objection d noUnrestricted (update (start d) a) b = none := by
    simp [a, b, objection, resources, blocker, permissions, update, post,
          State.book, State.put, start, Book.inside, Move.destination,
          Move.spendSpecific, Move.spendGeneral, Move.draw, noUnrestricted,
          covers, qty, loan, funds, free]
  have reach := Reachable.next b (.next a .initial firstOk) secondOk
  refine ⟨_, reach, debt_implies_priming reach ?_, ?_⟩ <;>
    simp [a, b, update, post, State.book, State.put, start, loan]

/-- In this ledger, even removing *all* unrestricted entities leaves exactly
    these preconditions for some secured borrowing on originally pledged IP. -/
theorem no_unrestricted_priming_iff (d : Deal) :
    (∃ s, Reachable d noUnrestricted s ∧ priming d s) ↔
    0 < d.ip ∧ 0 < d.specific + d.general ∧ 0 < d.credit ∧ d.retainInside = false := by
  constructor
  · rintro ⟨s, reach, hsec, hp, hd⟩
    obtain ⟨_, _, hb, hl⟩ := accounting reach
    obtain ⟨_, hi, _, hr, _, _, _⟩ := (secured_borrowing_backed reach).1
    obtain ⟨_, _, huo, _⟩ := (no_unrestricted_destination reach).1
    unfold Book.primed at hp
    unfold Book.outflow at hb
    have free : d.retainInside = false := by
      cases hx : d.retainInside
      · rfl
      · have := hr hx
        omega
    exact ⟨by omega, by omega, by omega, free⟩
  · rintro ⟨ha, hb, hc, free⟩
    by_cases h : d.specific = 0
    · obtain ⟨s, reach, hit, _⟩ :=
        open_inside d 0 1 1 (by decide) ha (by omega) (by omega) (by decide) hc free
      exact ⟨s, reach, hit⟩
    · obtain ⟨s, reach, hit, _⟩ :=
        open_inside d 1 0 1 (by decide) ha (by omega) (by omega) (by decide) hc free
      exact ⟨s, reach, hit⟩

/-- The first solver result was saved before the separate full-draw check.
    Both actions below are taken from generated typed data. -/
theorem first_witness_primes :
    firstResult.rules = l1 ∧
    priming firstResult.deal (run firstResult.deal l1 firstResult.actions).state ∧
    (run firstResult.deal l1 firstResult.actions).state.ip.debtInside = 1 := by decide

theorem no_unrestricted_still_primes :
    let d := reportedDraw.deal
    let xs := reportedDraw.actions
    let t := run d noUnrestricted xs
    noUnrestrictedDraw.actions = xs ∧ allSendersDraw.actions = xs ∧
    t = run d l1 xs ∧ t = run d allSenders xs ∧
    t.error = none ∧ t.accepted = 2 ∧ t.state.ip.inside = 1 ∧ t.state.ip.outside = 0 ∧
    t.state.ip.pledgedInside = 1 ∧ t.state.ip.debtInside = 50 ∧
    t.state.ip.secured d = 0 ∧ priming d t.state := by decide

theorem l2_intercepts_same_witness :
    let d := reportedDraw.deal
    l2Stops.rules = l2 ∧ l2Stops.actions = reportedDraw.actions ∧
    run d l2 reportedDraw.actions = ⟨start d, 0, some .inside⟩ ∧
    (run d l2 ordinaryControl.actions).state.ip.ordinary = 1 ∧
    (run d l2 ordinaryControl.actions).state.ip.secured d = 1 := by decide

theorem l2_cannot_prime {s : State} (h : Reachable reportedDraw.deal l2 s)
    (active : s.waived = false) : ¬priming reportedDraw.deal s :=
  l2_prevents_priming h active

end LVE.Pluralsight
