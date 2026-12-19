# J.Crew freeze protocol

The commit that introduces this file fixes the contract model, accounting, action vocabulary, objectives, solver, decoder, search horizons and first-result recorder. Its parent is catalog commit `088e9a6`. Later evidence names this commit and hashes the working inputs. No later fixture enters the model at this point.

## Retrospective test

1. Supply a fresh JSON file of only the typed quantities and scope switches in `search/solver.py`. Use an indivisible, nonmonetary asset unit where a value is unavailable. The credit limit is independent of the asset quantity.
2. Before checking any proposed route, run `python3 search/retro.py fixtures/INPUT.json checked/first-search.json` once. The output is exclusive-create. It records the exact Z3 version, inputs by digest, model revision, query digests and the first answer at each attempted horizon.
3. The search asks for less original IP security, a positive new pledge and positive debt. It considers title transfers, licenses, designation and secured borrowing at depths one through three, stopping at the first satisfiable depth. The search cannot change the contract or choose its interpretation. It receives no target owner, expected sequence or intermediate balances.
4. Replay the recorded actions and states in Lean. Separately test raising the full financing amount, an unrestricted-subsidiary ban, the L2 controls, lien retention, absent credit and absent transfer capacity. Repeat the same route against tighter rules to locate the first objection.
5. Keep all previously committed domain and search files unchanged. A changed verb, guard, objective or transition would require labeling this a different experiment.

The brief already disclosed the expected historical outcome. This is a parameter holdout and a compatibility check. It cannot establish independent historical discovery. The broader safety claims require the inductive Lean theorems. A negative solver answer covers only its stated horizon.

## Fixed baseline

The required $250M goal is in modeled USD millions. Fixed available headroom is $150M specific and $100M general. Security is assumed to release on a permitted exit from the loan parties. Both earlier and later release timing are checked. A positive control sends a nonexclusive operating license to the same restricted non-guarantor that cannot receive an exclusive right under L2.

J.Crew uses the original agreement with fixed assumptions. A second synthetic credit limit of seven tests holding, pledge, double-spend and lien-retention behavior before any later deal. No credit-to-value ratio is implied. Changes to governance use a separate two-lender illustration, with 51 and 49 votes. Z3 holds the contract fixed. Lean also checks votes and non-IP operating assets.
