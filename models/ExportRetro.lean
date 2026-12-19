import LVE.RetroSearch

open Lean LVE

def main : IO Unit := do
  let rows := RetroSearch.trials.map Trial.json
  IO.println (toJson rows).compress
