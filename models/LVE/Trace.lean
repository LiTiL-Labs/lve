import Lean.Data.Json
import LVE.Locks

namespace LVE

open Lean
deriving instance ToJson for Asset, Form, Sender, Recipient, Move, Change, Ballot, Action
deriving instance ToJson for Book, State, Deal, Rules, Stop

/-- The kernel compares every state after each accepted solver action.
    No missing or extra step and no early refusal can satisfy this check. -/
def matchesTrace (d : Deal) (r : Rules) (s : State) : List Action → List State → Bool
  | [], [] => true
  | a :: xs, t :: ts =>
    decide (objection d r s a = none) && decide (update s a = t) && matchesTrace d r t xs ts
  | _, _ => false

theorem trace_sound (d : Deal) (r : Rules) (s : State) (xs : List Action) (ts : List State)
    (h : matchesTrace d r s xs ts = true) :
    (replay d r s xs).error = none ∧ (replay d r s xs).accepted = xs.length ∧
    (replay d r s xs).state = ts.getLast?.getD s := by
  induction xs generalizing s ts with
  | nil => cases ts <;> simp_all [matchesTrace, replay]
  | cons a xs ih =>
    cases ts with
    | nil => contradiction
    | cons t ts =>
      simp only [matchesTrace, Bool.and_eq_true, decide_eq_true_eq] at h
      obtain ⟨⟨ho, rfl⟩, ht⟩ := h
      obtain ⟨he, hn, hs⟩ := ih _ _ ht
      simp only [replay, ho, he, hn, hs, List.length_cons]
      rw [List.getLast?_cons]
      simp

def frames (d : Deal) (r : Rules) (s : State) : List Action → List Json
  | [] => []
  | a :: xs =>
    let reason := objection d r s a
    let t := if reason.isSome then s else update s a
    let item := Json.mkObj [
      ("action", toJson a), ("refusal", toJson reason), ("after", toJson t),
      ("ipSecured", toJson (t.ip.secured d)), ("ipPrimed", toJson t.ip.primed)]
    item :: (if reason.isSome then [] else frames d r t xs)

def report (name : String) (d : Deal) (r : Rules) (xs : List Action) : Json :=
  let y := run d r xs
  Json.mkObj [
    ("name", toJson name), ("deal", toJson d), ("rules", toJson r),
    ("opening", toJson (start d)), ("proposed", toJson xs),
    ("steps", toJson (frames d r (start d) xs)), ("accepted", toJson y.accepted),
    ("firstFailure", toJson (y.error.map fun _ => y.accepted + 1)), ("reason", toJson y.error)]

structure Trial where
  name : String
  deal : Deal
  rules : Rules
  actions : List Action
  expected : List State
  stop : Option Stop

def Trial.check (c : Trial) : Bool :=
  matchesTrace c.deal c.rules (start c.deal) (c.actions.take c.expected.length) c.expected &&
  (if c.stop.isSome then decide (c.expected.length < c.actions.length)
   else decide (c.actions.length = c.expected.length)) &&
  decide (run c.deal c.rules c.actions =
    ⟨c.expected.getLast?.getD (start c.deal), c.expected.length, c.stop⟩)

theorem check_sound (c : Trial) (h : c.check = true) :
    run c.deal c.rules c.actions =
      ⟨c.expected.getLast?.getD (start c.deal), c.expected.length, c.stop⟩ := by
  simp only [Trial.check, Bool.and_eq_true, decide_eq_true_eq] at h
  exact h.2

def Trial.json (c : Trial) := report c.name c.deal c.rules c.actions

end LVE
