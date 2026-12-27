# J.Crew and Pluralsight | Milestone 1

**Banning unrestricted subsidiaries stops the second transfer. It can leave the first transfer intact.** At that point, the IP can already be in a restricted subsidiary that did not guarantee the loan. In the secured-loan scenario, that subsidiary can pledge the IP to a new lender. L2 stops the first transfer and still allows an ordinary nonexclusive operating license to that same company.

Checks the stated rule math inside a simplified deal model. Does not model court equity, good faith, or omitted contract clauses.

## Six checks

| Check | Result | Principal Lean declarations |
| --- | --- | --- |
| Direct transfer | $100M passes. $101M and $250M fail the shared general limit. No debit posts on refusal. | [direct_250_fails, direct_boundary](LVE/JCrew.lean#L28), [direct_amount_iff](LVE/Capacity.lean) |
| Two baskets | $150M of specific capacity plus $100M of general capacity funds Cayman. With in-kind proceeds eligible, Cayman passes the same $250M onward. | [both_baskets_fund_cayman, funded_onward](LVE/JCrew.lean#L35), [cayman_250_iff](LVE/Capacity.lean#L88) |
| Published L1 | The $100M direct control now fails the sender restriction. The unchanged two-hop route succeeds. | [l1_stops_direct_only](LVE/JCrew.lean#L46) |
| No unrestricted subsidiary | The Cayman route stops at step two. The inside non-guarantor can still borrow $50M in the later scenario. | [no_unrestricted_stops_second_hop](LVE/JCrew.lean#L66), [no_unrestricted_destination](LVE/Locks.lean), [no_unrestricted_still_primes](LVE/Pluralsight.lean#L63) |
| L2, with the rule in force | Both routes stop at step one. Title, original security and exclusive use stay protected. The nonexclusive license passes. | [l2_protects_ip](LVE/Invariants.lean#L133), [l2_intercepts_same_witness](LVE/Pluralsight.lean), [l2_allows_ordinary_course](LVE/JCrew.lean), [l2_keeps_license](LVE/Capacity.lean#L128) |
| Retrospective check | Frozen search found a transfer and a positive secured draw in two steps. A separate query exhausted the $50M facility. | [first_witness_primes, no_unrestricted_priming_iff](LVE/Pluralsight.lean), [first search](checked/first-search.json) |

## Follow the money and the IP

J.Crew figures below are USD millions. Each row is an independent replay from the same opening state. The operating license does not transfer title.

| Last accepted state | Loan parties | Cayman, restricted | Unrestricted | Specific left | General left | Original IP security |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Opening or rejected direct $250M | 347 | 0 | 0 | 150 | 100 | 347 |
| Direct $100M under original terms | 247 | 0 | 100 | 150 | 0 | 247 |
| First hop, also the stopping point under the structural ban | 97 | 250 | 0 | 0 | 0 | 97 |
| After onward transfer under original terms or L1 | 97 | 0 | 250 | 0 | 0 | 97 |
| L2 refusal of first hop or completed ordinary license | 347 | 0 | 0 | 150 | 100 | 347 |

Cayman is the restricted non-guarantor. The outside bucket combines the unrestricted brand entities. The first transfer may be booked together or split. The second consumes only lots actually received. It cannot create another $250M. On a cash-only reading, the second step fails. If the original lien instead follows title into Cayman, secured IP remains $347M at step one and falls to $97M at step two. Retaining that lien prevents a new first pledge there.

[The ledger](LVE/Core.lean) separates title, exclusive use, old security, new collateral and principal. [The contract checks](LVE/Perimeter.lean) test available property, scope, remaining baskets and credit before posting. [The proofs](LVE/Invariants.lean) conserve title across every accepted history. IP and other assets draw on the same investment limits. At least $97M of J.Crew IP stays with loan parties even across arbitrary splits. [The backing proof](LVE/Backing.lean) rules out double pledging. A finding of priming needs a decrease in old secured IP, a positive new pledge and positive new debt.

## What is assumed

- [LVE-2026-0006@1](../advisories/2026/LVE-2026-0006.md) supplies the $347M appraisal and the $250M move. The [company filing](https://www.sec.gov/Archives/edgar/data/1513842/000119312519244895/d741756ds1.htm) reports an undivided 72.04% interest. The rounded dollar ratio 250 / 347 is approximately 72.0461%. The model uses dollars and does not infer the legal percentage from that ratio.
- In the [March 5, 2014 term loan agreement, Exhibit 10.2](https://www.sec.gov/Archives/edgar/data/1051251/000156459014000667/jcg-ex10_201403057.htm), § 7.02(c)(iv)(B) uses the greater of $150M and 4% of total assets, plus an Available Amount component. Section 7.02(n) uses the greater of $100M and 3.25% plus a conditional component. The fixture fixes unused capacity at the dollar floors, with no Available Amount, § 7.02(i)(B) funding, recycling or additional permissions. The $100M direct limit is conditional on those inputs.
- Former § 7.02(t) lets the recipient use proceeds of specified investments. The main run treats contributed IP as eligible. The cash-only control changes just that premise. The [2017 redline](https://www.sec.gov/Archives/edgar/data/1051251/000156459017013589/jcg-ex101_11.htm) shows the deletion. Sections 7.05(d) and (e) link dispositions to permitted investments. There is no finding about which reading would prevail in court.
- The baseline applies § 9.11(a)(ii) at the first permitted transfer out of the protected group. That release was J.Crew's reading. Under UCC § 9-315(a)(1) a security interest survives a disposition unless the secured party authorized disposition free of the lien, and dissenting lenders contested the transfer before the July 2017 settlement. No court ruled on it. Separate retention switches test the lien-survives reading and different lien timing. There is no standalone release instruction. The model assumes no disqualifying default and treats other designation conditions in § 6.14 as satisfied. It charges the title moved on designation to remaining general capacity. It does not compute leverage, corporate approvals, other debt or actual fair value.
- The ordinary control assumes a permitted nonexclusive license for one unit of IP, in the ordinary course without material interference under § 7.05(h). A nonexclusive license records activity while leaving title and exclusivity in place. Exclusive licenses consume available rights and are tested separately with underlying permission assumed. The $12M equipment sale, $10M internal move, $7M credit and 51/49 votes are synthetic controls.

## Routes outside this model

The protection theorems cover every sequence of the moves listed in [Core.lean](LVE/Core.lean): transfers by the borrower or the inside subsidiary, licenses, secured borrowing, designation of the guarantor, waivers and amendments. They say nothing about moves the model does not contain. Known routes left out:

- **Guarantor release by partial equity sale.** A guarantor holding IP stops guaranteeing when it ceases to be wholly owned. That is [LVC-1017](../classes/LVC-1017.md) (PetSmart / Chewy) and is not blocked by any LVC-1001 tier.
- **Dividends or other restricted payments of IP to a parent above the borrower.** These run through the restricted-payments covenant, which this model does not represent.
- **Mergers, consolidations and dissolutions** that move IP by operation of law.

A green result on the site therefore means "none of the modeled moves gets through," not "the IP is safe."

## What changes between safeguards

[LVC-1001@1](../classes/LVC-1001.md#L43) limits L1 by sender. `allSenders` also blocks transfers onward to unrestricted subsidiaries. `noUnrestricted` removes that destination, including designation. Neither extension prevents a restricted non-guarantor from receiving title. L2 adds that recipient, exclusive licenses and designation.

[The scope theorem](LVE/Scope.lean#L71) characterizes complete protection of the starting J.Crew inventory while terms remain in force. Block inside transfers and exclusive rights, then either remove unrestricted subsidiaries or block both direct transfers and designation. An additional onward restriction is redundant in that specific initial state because the intermediary starts empty and cannot receive the IP. This conclusion would need a new proof for a subsidiary that already holds IP.

[The waiver test](LVE/JCrew.lean#L102) lets the 51% voter waive unentrenched L2. L3 extends the protected assets and requires both affected lenders to approve a waiver or a lower approval threshold. [l3_without_unanimity](LVE/Locks.lean) covers every history lacking such approval. A unanimous waiver works, and the underlying basket limits still apply.

## Pluralsight and the freeze

1. Commit `224546e5dd975fb35ba8467f198360e10b9244dc` locked J.Crew, the ledger, generic borrowing, clause switches, Z3 encoding, objective and [first-search protocol](LOCK.md).
2. The [later input](fixtures/LVE-2026-0024.json) contains only deal parameters and rule switches. Commit `a6f1ed1bf7007757433bc42d4a688d2acbc9b237` records that file and the [original response](checked/first-search.json). The brief disclosed the historical outcome in advance. Only the parameters were held out of the executable experiment. This tests transfer to another deal without claiming blind discovery.
3. The first query asks for loss of original IP security, a positive new pledge and positive secured debt. It names no destination, sequence or loan amount. One step was unsatisfiable. At two steps Z3 transferred the lot to the restricted non-guarantor and raised $1M. The separate full draw test reached $50M against that lot. The same two actions fail at step one under L2, or step two if the old lien follows. Another control provides only general capacity and reaches the same destination.
4. The [retrospective tests](tests/test_retro.py) verify the recorded hashes, Git order where history is present, solver output and all balances. Later proofs and tests use the frozen definitions. No new deal-specific action, transition or objective was added.

[LVE-2026-0024@1](../advisories/2026/LVE-2026-0024.md) describes a private facility. The later fixture assumes one indivisible lot of software IP, one lot of available restricted non-guarantor investment capacity, no other investment headroom relied on and a $50M facility. The IP value and actual basket sizes are unknown. No loan-to-value ratio is inferred. [CreditSights](https://know.creditsights.com/insights/is-pluralsight-the-proverbial-canary-in-the-mine-of-liability-management-exercises-lmes-in-private-credit/) and [Sidley](https://www.sidley.com/en/insights/newsupdates/2025/07/liability-management-transactions-with-nonloanparty-subsidiaries) describe the debt route. [Goodwin, note 9](https://www.goodwinlaw.com/en/insights/publications/2024/08/alerts-privateequity-ma-pluralsight-change-of-control-transaction) reports conflicting accounts of debt versus preferred equity. The proof addresses the secured-loan scenario only. It ends at the draw, before any upstream payment or change of control.

## Reproduce

Use the pinned Lean 4.14.0 toolchain with Lake and no external Lean libraries. The scripts call the installed `z3` executable directly. The recorded solver is Z3 5.5.0, build a73b5d76. Other versions may find a different first witness. Python 3, pytest 8.4.2, jsonschema 4.25.1 and Node with npm were used. The Python scripts do not call a hosted provider.

```sh
cd /Users/akmac/src/litil/lve/models
./verify.sh --fresh
```

`python3 search/mutate.py` weakens one safeguard or accounting rule at a time (nine mutations, such as dropping L2's coverage of inside subsidiaries, letting a basket be reused, or letting a subsidiary pledge IP it never received) and confirms each one breaks a proof. A mutation that still compiled would mean a theorem did not depend on that rule. All nine currently fail to compile, as they should.

`./verify.sh` runs the same checks without the second compilation. The fresh run uses a separate empty library directory under ignored `.local/`. Both modes compare the saved results without replacing them. `pytest -q` works from the catalog root or this directory and asks Lake to build before replay. To inspect one solver input and its answer, run

```sh
python3 search/solver.py fixtures/LVE-2026-0006.json --goal outside --amount 250 --depth 2 --titles --emit-smt | z3 -in -smt2
python3 search/solver.py fixtures/LVE-2026-0024.json --goal fullDraw --depth 2
```

[Terminal output](checked/verification.txt) · [Theorem names, line numbers and axiom dependencies](checked/theorems.txt) · [J.Crew traces](checked/LVE-2026-0006.json) · [Pluralsight traces](checked/LVE-2026-0024.json) · [Trace schema](schema/checked-model-v1.json)

The primary records contain 43 and 26 fixed-rule Z3 queries and 40 and 13 typed Lean replays respectively. The replays include refused attempts with their last accepted state. [Trial.check](LVE/Trace.lean) compares every state, accepted length and first refusal. JSON exports come from Lean. In the eight title rows the bits are direct, onward and inside in that order. The ordinary license is a separate control.

Z3 searches a bounded IP-only projection with positive initial stock, fixed covenants and no opening operating assets. Its negative answers apply to the specified horizons. Lean separately proves the unbounded claims and covers votes, non-IP assets, zero inventory and the different transfer forms. [Additional tests](tests/test_scope.py) compare 64 combinations of protection terms, 128 cases for outside title and 32 financing cases against the closed forms. They check agreement on those inputs. Equivalence of the two implementations for every possible input is unproved.
