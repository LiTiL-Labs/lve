# LVE™: Legal Vulnerabilities & Exploits™

**Legal Vulnerabilities & Exploits (LVE)** is a public catalog of real loopholes in contracts and statutes, showing how each was used, where similar language appears, and how later drafters closed it.

Live web catalog and browser-local clause scanner: **https://litil.ai/lve** (`lve.litil.ai`)

---

## Why LVE exists

Contracts, corporate charters, regulations, and statutes are written rules that govern money and control: who owns an asset, who gets paid first, who can block a board decision, and what a business owes in tax. The answer rarely sits in one sentence. It can turn on a defined term fifty pages earlier, a carve-out in another article, an amendment added years later, or how different courts and agencies read the same ordinary words.

Like any complex system, laws and contracts contain gaps, technicalities, and gray areas. When the stakes are high enough, creative counsel combine valid provisions to reach outcomes the drafters never anticipated and the other side assumed were off-limits. In 2016, [J.Crew](advisories/2026/LVE-2026-0006.md) paired two investment baskets in its credit agreement to move $250 million of pledged trademarks out of its lenders' collateral pool without a vote. For two decades, multinationals linked Irish residency rules, Dutch treaties, and U.S. tax elections in the [Double Irish](advisories/2026/LVE-2026-0021.md) to route billions in overseas profits to Bermuda untaxed.

Knowledge of these loopholes usually stays scattered across court dockets, client alerts, and deal war stories, while standard market forms keep repeating wording that has already failed elsewhere. **LVE** assigns each one a permanent ID in a single public catalog so lawyers can cite it by number, compare precedents, and check drafts for the same exposure.

---

## Repository layout

- [`advisories/2026/`](advisories/2026): Individual case and statutory loophole briefs in Markdown (`.md`) and structured JSON (`.json`).
- [`classes/`](classes): Recurring loophole categories (`LVC`) with cumulative `L1`, `L2`, and `L3` mitigation criteria in Markdown and JSON.
- [`catalog.json`](catalog.json): Complete machine-readable catalog export.
- [`schema/v1.1/catalog.schema.json`](schema/v1.1/catalog.schema.json): JSON Schema Draft 2020-12 specification.
- [`CONTRIBUTING.md`](CONTRIBUTING.md): Guidelines for submitting a new contract or statutory loophole with primary sources.

---

## Published advisories (`LVE`)

Each `LVE` entry covers a specific deal, court dispute, or statute: the operative text, the step-by-step mechanics, who lost protection, and what happened afterward.

| ID | Case / Loophole | Area | Category | Severity | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [`LVE-2026-0006`](advisories/2026/LVE-2026-0006.md) | **The J.Crew Trapdoor** (J.Crew, 2016) | Loans & Bonds | [`LVC-1001`](classes/LVC-1001.md) | Critical | Open in unpatched loans |
| [`LVE-2026-0021`](advisories/2026/LVE-2026-0021.md) | **The Double Irish with a Dutch Sandwich** (Double Irish, 1997 to 2020) | Taxes & Housing Laws | [`LVC-1016`](classes/LVC-1016.md) | Critical | Partly closed by law |
| [`LVE-2026-0007`](advisories/2026/LVE-2026-0007.md) | **The Serta Uptier** (Serta, 2020) | Loans & Bonds | [`LVC-1002.1`](classes/LVC-1002.1.md) | Critical | Court rejected this use |
| [`LVE-2026-0008`](advisories/2026/LVE-2026-0008.md) | **The Mitel Uptier** (Mitel, 2024) | Loans & Bonds | [`LVC-1002.2`](classes/LVC-1002.2.md), [`LVC-1003`](classes/LVC-1003.md) | Critical | Open in unpatched loans |
| [`LVE-2026-0009`](advisories/2026/LVE-2026-0009.md) | **The Incora Vote-Rigging Uptier** (Incora, 2022) | Loans & Bonds | [`LVC-1004`](classes/LVC-1004.md) | Critical | Open in unpatched bonds |
| [`LVE-2026-0010`](advisories/2026/LVE-2026-0010.md) | **The "Con Ed" Lost-Premium Provision** (Crispo, 2023) | Mergers & Buyouts | [`LVC-1005`](classes/LVC-1005.md) | High | Partly closed by law |
| [`LVE-2026-0011`](advisories/2026/LVE-2026-0011.md) | **AB Stable Ordinary-Course Termination** (AB Stable, 2021) | Mergers & Buyouts | [`LVC-1006`](classes/LVC-1006.md) | Critical | Open in unpatched mergers |
| [`LVE-2026-0012`](advisories/2026/LVE-2026-0012.md) | **Activision Draft-Merger Board Approval** (Activision, 2024) | Mergers & Buyouts, Board & Founder Control | [`LVC-1007`](classes/LVC-1007.md) | Moderate | Partly closed by law |
| [`LVE-2026-0013`](advisories/2026/LVE-2026-0013.md) | **The Auris 510(k) Earnout Milestone** (Auris, 2024) | Mergers & Buyouts | [`LVC-1008`](classes/LVC-1008.md) | High | Open in narrow payout deals |
| [`LVE-2026-0014`](advisories/2026/LVE-2026-0014.md) | **The Moelis Stockholder Veto** (Moelis, 2024) | Board & Founder Control | [`LVC-1009`](classes/LVC-1009.md) | High | Partly closed by law |
| [`LVE-2026-0001`](advisories/2026/LVE-2026-0001.md) | **California SB 684 Starter-Home Hearing Holdovers** (California SB 684, 2024) | Taxes & Housing Laws | [`LVC-1010`](classes/LVC-1010.md) | Moderate | Open in some city codes |
| [`LVE-2026-0002`](advisories/2026/LVE-2026-0002.md) | **California SB 9 Urban Lot-Split Hearing Holdovers** (California SB 9, 2022) | Taxes & Housing Laws | [`LVC-1010`](classes/LVC-1010.md) | Moderate | Open in some city codes |
| [`LVE-2026-0015`](advisories/2026/LVE-2026-0015.md) | **The Revlon "Sham Revolver" Drop-Down** (Revlon BrandCo, 2020) | Loans & Bonds | [`LVC-1015`](classes/LVC-1015.md), [`LVC-1001`](classes/LVC-1001.md) | Critical | Open in unpatched loans |
| [`LVE-2026-0016`](advisories/2026/LVE-2026-0016.md) | **The Container Store Serta-Blocker Bypass** (Container Store, 2024) | Loans & Bonds | [`LVC-1003`](classes/LVC-1003.md) | High | Open in weak Serta blockers |
| [`LVE-2026-0017`](advisories/2026/LVE-2026-0017.md) | **Spirit Airlines Add-On Notes Dilution** (Spirit Airlines, 2022) | Loans & Bonds | [`LVC-1015`](classes/LVC-1015.md), [`LVC-1014`](classes/LVC-1014.md) | High | Open in single-class bonds |
| [`LVE-2026-0018`](advisories/2026/LVE-2026-0018.md) | **Akorn Material Adverse Effect Termination** (Akorn, 2018) | Mergers & Buyouts | [`LVC-1011`](classes/LVC-1011.md) | Critical | Open in buyer-friendly mergers |
| [`LVE-2026-0019`](advisories/2026/LVE-2026-0019.md) | **The CB&I Working-Capital True-Up** (CB&I v. Westinghouse, 2017) | Mergers & Buyouts | [`LVC-1012`](classes/LVC-1012.md) | Critical | Court rejected this use |
| [`LVE-2026-0020`](advisories/2026/LVE-2026-0020.md) | **The Rent-A-Center End-Date Notice** (Rent-A-Center, 2019) | Mergers & Buyouts | [`LVC-1013`](classes/LVC-1013.md) | Critical | Open when notice is manual |

---

## Recurring loophole categories (`LVC`)

Each `LVC` category groups transactions or laws built on the same drafting gap, so you can compare variations across matters and see how market clauses or statutory amendments close it.

| Class | Category | Area | Advisories |
| :--- | :--- | :--- | :--- |
| [`LVC-1001`](classes/LVC-1001.md) | **Moving key assets out of loan collateral** | Loans & Bonds | [`LVE-2026-0006`](advisories/2026/LVE-2026-0006.md), [`LVE-2026-0015`](advisories/2026/LVE-2026-0015.md) |
| [`LVC-1002`](classes/LVC-1002.md) | **Selective loan buybacks skipping equal sharing** | Loans & Bonds | [`LVE-2026-0007`](advisories/2026/LVE-2026-0007.md), [`LVE-2026-0008`](advisories/2026/LVE-2026-0008.md) |
| [`LVC-1002.1`](classes/LVC-1002.1.md) | **Undefined 'open market purchase' carve-out** | Loans & Bonds | [`LVE-2026-0007`](advisories/2026/LVE-2026-0007.md) |
| [`LVC-1002.2`](classes/LVC-1002.2.md) | **Unrestricted private loan buybacks by the borrower** | Loans & Bonds | [`LVE-2026-0008`](advisories/2026/LVE-2026-0008.md) |
| [`LVC-1003`](classes/LVC-1003.md) | **100%-vote rule covering only 'direct' changes** | Loans & Bonds | [`LVE-2026-0008`](advisories/2026/LVE-2026-0008.md), [`LVE-2026-0016`](advisories/2026/LVE-2026-0016.md) |
| [`LVC-1004`](classes/LVC-1004.md) | **Printing extra debt to rig a two-thirds vote** | Loans & Bonds, Board & Founder Control | [`LVE-2026-0009`](advisories/2026/LVE-2026-0009.md) |
| [`LVC-1005`](classes/LVC-1005.md) | **No one legally allowed to collect lost buyout premium** | Mergers & Buyouts | [`LVE-2026-0010`](advisories/2026/LVE-2026-0010.md) |
| [`LVC-1006`](classes/LVC-1006.md) | **'Run like normal' rule overriding crisis protections** | Mergers & Buyouts | [`LVE-2026-0011`](advisories/2026/LVE-2026-0011.md) |
| [`LVC-1007`](classes/LVC-1007.md) | **Approving an unfinished merger draft or fine-print trap** | Mergers & Buyouts, Board & Founder Control | [`LVE-2026-0012`](advisories/2026/LVE-2026-0012.md) |
| [`LVC-1008`](classes/LVC-1008.md) | **Acquisition bonus tied to only one regulator track** | Mergers & Buyouts | [`LVE-2026-0013`](advisories/2026/LVE-2026-0013.md) |
| [`LVC-1009`](classes/LVC-1009.md) | **Founder or investor vetoes kept out of the public charter** | Board & Founder Control | [`LVE-2026-0014`](advisories/2026/LVE-2026-0014.md) |
| [`LVC-1010`](classes/LVC-1010.md) | **Old city hearing rules blocking fast-track state housing** | Taxes & Housing Laws | [`LVE-2026-0001`](advisories/2026/LVE-2026-0001.md), [`LVE-2026-0002`](advisories/2026/LVE-2026-0002.md) |
| [`LVC-1011`](classes/LVC-1011.md) | **Erasing 'material' cushions at closing to cancel a buyout** | Mergers & Buyouts | [`LVE-2026-0018`](advisories/2026/LVE-2026-0018.md) |
| [`LVC-1012`](classes/LVC-1012.md) | **Using a routine 90-day cash check-up to reopen old accounting** | Mergers & Buyouts | [`LVE-2026-0019`](advisories/2026/LVE-2026-0019.md) |
| [`LVC-1013`](classes/LVC-1013.md) | **Losing a merger over one missed deadline-extension email** | Mergers & Buyouts | [`LVE-2026-0020`](advisories/2026/LVE-2026-0020.md) |
| [`LVC-1014`](classes/LVC-1014.md) | **Majority vote overriding an individual bondholder's right to payment** | Loans & Bonds | [`LVE-2026-0017`](advisories/2026/LVE-2026-0017.md) |
| [`LVC-1015`](classes/LVC-1015.md) | **Adding friendly new debt or credit lines to swing a vote** | Loans & Bonds | [`LVE-2026-0015`](advisories/2026/LVE-2026-0015.md), [`LVE-2026-0017`](advisories/2026/LVE-2026-0017.md) |
| [`LVC-1016`](classes/LVC-1016.md) | **Different countries tax the same royalty differently** | Taxes & Housing Laws | [`LVE-2026-0021`](advisories/2026/LVE-2026-0021.md) |

---

## How to read an entry

- **ID numbers (`LVE-2026-0006`):** `2026` is the year the entry was added to the catalog. The year of the deal or ruling appears in the historical tag, such as *(J.Crew, 2016)*.
- **Severity (`Critical`, `High`, `Moderate`):** Rates the practical harm if the loophole is used, from stripping a core right, asset, or deal down to adding procedural delay or cost.
- **Status (`Open`, `Partly closed`, `Closed`, `Rejected in court`):** Whether the loophole still works. Because a court decision binds only the parties before it, identical wording in other unamended agreements often remains open.
- **Mitigation tiers (`L1`, `L2`, `L3`):** Category pages organize protective language into three cumulative levels: `L1` blocks the direct move, `L2` closes indirect multi-step workarounds, and `L3` locks the rule against majority amendment or conflicting guidance.

---

## License, trademarks, and disclaimer

**LVE™** and **Legal Vulnerabilities & Exploits™** are service marks of Litil Labs, Inc. for online legal vulnerability research and classification services and online contract and ordinance vulnerability screening software.

Published advisories, category definitions, and JSON data in this repository are licensed under [Creative Commons Attribution 4.0 International (CC BY 4.0)](LICENSE) with attribution to `lve.litil.ai` (Litil Labs, Inc.). All entries examine public legal instruments, court filings, and enacted laws for research and educational reference and do not constitute legal advice.
