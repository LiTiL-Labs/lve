import LVE.JCrewSearch

open Lean LVE

def main : IO Unit := do
  let rows := JCrewSearch.trials.map Trial.json
  IO.println (toJson rows).compress
