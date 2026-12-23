# LVE™: Legal Vulnerabilities & Exploits™

**Legal Vulnerabilities & Exploits (LVE)** is a public registry of how parties exploit contracts, corporate charters, and statutes. Each record documents the operative text, the outcome in court or the market, and whether precedent, legislation, or tighter clauses closed the opening.

- Live web registry and browser-local clause scanner: **https://litil.ai/lve** (`lve.litil.ai`)
- Submit a new LVE with primary public records: **https://litil.ai/lve/submit** (`lve.litil.ai/submit`) or [open a GitHub submission issue](https://github.com/LiTiL-Labs/lve/issues/new?template=submit-loophole.yml)

---

## Why LVE exists

Contracts, corporate charters, regulations, and statutes are written rules that govern money and control: who owns an asset, who gets paid first, who can block a board decision, and what a business owes in tax. The answer rarely sits in one sentence. It can turn on a defined term fifty pages earlier, a carve-out in another article, an amendment added years later, or how different courts and agencies read the same ordinary words.

Like any complex system, laws and contracts contain gaps, technicalities, and gray areas. When the stakes are high enough, creative counsel combine valid provisions to reach outcomes the drafters never anticipated and the other side assumed were off-limits. In 2016, [J.Crew](advisories/2026/LVE-2026-0006.md) combined two investment baskets with a pass-through clause to transfer a 72% stake in its U.S. trademarks ($250 million) into an unrestricted subsidiary and assert a collateral release under Section 9.11 (a reading dissenting lenders contested). For two decades, multinationals combined Irish corporate-residence rules, Dutch royalty conduits, and U.S. entity-classification elections in the [Double Irish](advisories/2026/LVE-2026-0021.md) to shift billions in foreign royalty income to Bermuda and defer U.S. taxation.

Knowledge of these loopholes usually stays scattered across court dockets, client alerts, and deal war stories, while standard market forms keep repeating wording that has already failed elsewhere. **LVE** assigns each one a permanent ID in a single public catalog so lawyers can cite it by number, compare precedents, and check drafts for the same exposure.

---

## Repository layout

- [`advisories/2026/`](advisories/2026): 50 individual case and statutory loophole briefs in Markdown (`.md`, each with an embedded Mermaid mechanical diagram) and structured JSON (`.json`).
- [`classes/`](classes): 29 recurring loophole categories (`LVC`) with cumulative `L1`, `L2`, and `L3` mitigation criteria in Markdown and JSON.
- [`catalog.json`](catalog.json): Complete machine-readable catalog export.
- [`schema/v1.1/catalog.schema.json`](schema/v1.1/catalog.schema.json): JSON Schema Draft 2020-12 specification.
- [`CONTRIBUTING.md`](CONTRIBUTING.md): Guidelines for submitting a new contract or statutory loophole with primary sources.

---

## Published advisories (`LVE` · 50)

Each `LVE` entry covers a specific deal, court dispute, or statute: the operative text, the visual proof-of-concept mechanics, who lost protection, and what happened afterward.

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
| [`LVE-2026-0022`](advisories/2026/LVE-2026-0022.md) | **The PetSmart / Chewy Guarantee Release** (PetSmart / Chewy, 2018) | Loans & Bonds | [`LVC-1017`](classes/LVC-1017.md), [`LVC-1001`](classes/LVC-1001.md) | Critical | Open without Chewy blocker |
| [`LVE-2026-0023`](advisories/2026/LVE-2026-0023.md) | **The At Home Double-Dip Financing** (At Home, 2023) | Loans & Bonds | [`LVC-1018`](classes/LVC-1018.md) | High | Open without double-dip cap |
| [`LVE-2026-0024`](advisories/2026/LVE-2026-0024.md) | **The Pluralsight Non-Guarantor Drop-Down** (Pluralsight, 2024) | Loans & Bonds | [`LVC-1001`](classes/LVC-1001.md) | High | Open in narrow J.Crew blockers |
| [`LVE-2026-0025`](advisories/2026/LVE-2026-0025.md) | **The Windstream Net-Short Default** (Windstream / Aurelius, 2019) | Loans & Bonds | [`LVC-1019`](classes/LVC-1019.md) | Critical | Open without repose & CDS rules |
| [`LVE-2026-0026`](advisories/2026/LVE-2026-0026.md) | **The Caesars Parent-Guarantee Strip** (Caesars, 2015) | Loans & Bonds | [`LVC-1017`](classes/LVC-1017.md), [`LVC-1014`](classes/LVC-1014.md) | Critical | Survived dismissal; $5B+ deal |
| [`LVE-2026-0027`](advisories/2026/LVE-2026-0027.md) | **The United Rentals / Cerberus Specific-Performance Trap** (United Rentals, 2007) | Mergers & Buyouts | [`LVC-1020`](classes/LVC-1020.md) | Critical | Open when remedies conflict |
| [`LVE-2026-0028`](advisories/2026/LVE-2026-0028.md) | **Hexion v. Huntsman Insolvency-Opinion Walk** (Hexion v. Huntsman, 2008) | Mergers & Buyouts | [`LVC-1021`](classes/LVC-1021.md) | Critical | Court stripped fee cap |
| [`LVE-2026-0029`](advisories/2026/LVE-2026-0029.md) | **The Snow Phipps Debt-Expiration Squeeze** (Snow Phipps, 2021) | Mergers & Buyouts | [`LVC-1021`](classes/LVC-1021.md) | High | Court forced closing |
| [`LVE-2026-0030`](advisories/2026/LVE-2026-0030.md) | **Garfield v. Boxed Dual-Class Share-Vote Defect** (Garfield v. Boxed, 2022) | Board & Founder Control, Mergers & Buyouts | [`LVC-1022`](classes/LVC-1022.md) | High | Partly closed by law |
| [`LVE-2026-0031`](advisories/2026/LVE-2026-0031.md) | **CBS v. National Amusements Controller-Dilution Race** (CBS v. National Amusements, 2018) | Board & Founder Control | [`LVC-1009`](classes/LVC-1009.md) | High | Open when § 228 is unlocked |
| [`LVE-2026-0032`](advisories/2026/LVE-2026-0032.md) | **The "Zeroed-Out" Walton GRAT** (Walton GRAT, 2000) | Taxes & Housing Laws | [`LVC-1023`](classes/LVC-1023.md) | Critical | Open in U.S. tax law |
| [`LVE-2026-0033`](advisories/2026/LVE-2026-0033.md) | **California's "Builder's Remedy" Zoning Bypass** (Builder's Remedy, 2022) | Taxes & Housing Laws | [`LVC-1010`](classes/LVC-1010.md) | High | Bounded by 2025 state law |
| [`LVE-2026-0034`](advisories/2026/LVE-2026-0034.md) | **The Boardriders Open-Market Uptier** (Boardriders, 2020) | Loans & Bonds | [`LVC-1002.1`](classes/LVC-1002.1.md), [`LVC-1003`](classes/LVC-1003.md) | Critical | NY denied dismissal; settled |
| [`LVE-2026-0035`](advisories/2026/LVE-2026-0035.md) | **The TriMark "Self-Pardon" No-Action Uptier** (TriMark, 2020) | Loans & Bonds | [`LVC-1003`](classes/LVC-1003.md), [`LVC-1002.1`](classes/LVC-1002.1.md) | Critical | Suit ban voided; par rollup |
| [`LVE-2026-0036`](advisories/2026/LVE-2026-0036.md) | **The TPC Group 67% Supermajority Priming Notes** (TPC Group, 2022) | Loans & Bonds | [`LVC-1003`](classes/LVC-1003.md), [`LVC-1014`](classes/LVC-1014.md) | Critical | Upheld in Bankr. D. Del. |
| [`LVE-2026-0037`](advisories/2026/LVE-2026-0037.md) | **The Robertshaw "Required Lender" Prepayment Vote-Flip** (Robertshaw, 2023) | Loans & Bonds | [`LVC-1015`](classes/LVC-1015.md), [`LVC-1004`](classes/LVC-1004.md) | Critical | Upheld without void clause |
| [`LVE-2026-0038`](advisories/2026/LVE-2026-0038.md) | **The Envision / AmSurg Multi-Basket Drop-Down** (Envision, 2022) | Loans & Bonds | [`LVC-1001`](classes/LVC-1001.md) | Critical | Open without Envision blocker |
| [`LVE-2026-0039`](advisories/2026/LVE-2026-0039.md) | **The AMC "Muvico" 175-Theater & Brand Drop-Down** (AMC Entertainment, 2024) | Loans & Bonds | [`LVC-1001`](classes/LVC-1001.md) | Critical | Settled July 2025 w/ new cash |
| [`LVE-2026-0040`](advisories/2026/LVE-2026-0040.md) | **The DISH / EchoStar Spectrum & 3M-Subscriber Drop-Down** (DISH / EchoStar, 2024) | Loans & Bonds | [`LVC-1001`](classes/LVC-1001.md) | Critical | S.D.N.Y. denied dismissal |
| [`LVE-2026-0041`](advisories/2026/LVE-2026-0041.md) | **The Sabre "Pari-Plus" Intercompany Double-Dip** (Sabre, 2023) | Loans & Bonds | [`LVC-1018`](classes/LVC-1018.md) | High | Open in unpatched loans |
| [`LVE-2026-0042`](advisories/2026/LVE-2026-0042.md) | **The Momentive Bankruptcy Make-Whole Wipeout** (Momentive, 2017) | Loans & Bonds | [`LVC-1024`](classes/LVC-1024.md) | Critical | Open without Momentive rider |
| [`LVE-2026-0043`](advisories/2026/LVE-2026-0043.md) | **The Hertz Solvent-Debtor Make-Whole Wipeout Attempt** (Hertz, 2024) | Loans & Bonds | [`LVC-1024`](classes/LVC-1024.md) | High | >$270M ordered; cert. denied |
| [`LVE-2026-0044`](advisories/2026/LVE-2026-0044.md) | **The Williams v. Energy Transfer Tax-Opinion Walk** (Williams / ETE, 2016) | Mergers & Buyouts | [`LVC-1011`](classes/LVC-1011.md) | Critical | Upheld by Del. Supreme Ct. |
| [`LVE-2026-0045`](advisories/2026/LVE-2026-0045.md) | **The Victoria's Secret Pandemic Ordinary-Course Walk** (L Brands / Sycamore, 2020) | Mergers & Buyouts | [`LVC-1006`](classes/LVC-1006.md) | Critical | Forced $0 mutual walk-away |
| [`LVE-2026-0046`](advisories/2026/LVE-2026-0046.md) | **Twitter v. Musk Information-Covenant & Bot-Count Walk Attempt** (Twitter / Musk, 2022) | Mergers & Buyouts | [`LVC-1011`](classes/LVC-1011.md), [`LVC-1006`](classes/LVC-1006.md) | High | Forced $44B full-price close |
| [`LVE-2026-0047`](advisories/2026/LVE-2026-0047.md) | **The Desktop Metal CFIUS Clock-Stall Walk Attempt** (Desktop Metal, 2025) | Mergers & Buyouts | [`LVC-1013`](classes/LVC-1013.md) | High | 48-hr decree; forced close |
| [`LVE-2026-0048`](advisories/2026/LVE-2026-0048.md) | **The Anthem / Cigna $1.85B Breakup-Fee Termination Race** (Anthem / Cigna, 2020) | Mergers & Buyouts | [`LVC-1013`](classes/LVC-1013.md), [`LVC-1020`](classes/LVC-1020.md) | Critical | $1.85B wiped; $0 to both |
| [`LVE-2026-0049`](advisories/2026/LVE-2026-0049.md) | **The Kellner "Daisy-Chain" Advance-Notice Bylaw** (Kellner / AIM, 2024) | Board & Founder Control | [`LVC-1025`](classes/LVC-1025.md) | High | Cloudy-day tripwires struck |
| [`LVE-2026-0050`](advisories/2026/LVE-2026-0050.md) | **The TripAdvisor Delaware-to-Nevada Controller Exit** (TripAdvisor, 2025) | Board & Founder Control | [`LVC-1026`](classes/LVC-1026.md) | High | Upheld 5-0 by Del. Supr. Ct. |
| [`LVE-2026-0051`](advisories/2026/LVE-2026-0051.md) | **The Fox & Snap Non-Voting Class A Officer-Exculpation Bypass** (Fox / Snap, 2024) | Board & Founder Control | [`LVC-1022`](classes/LVC-1022.md), [`LVC-1026`](classes/LVC-1026.md) | Moderate | 0% Class A vote upheld |
| [`LVE-2026-0052`](advisories/2026/LVE-2026-0052.md) | **The ETF "Heartbeat Trade" Capital-Gains Purge** (ETF Heartbeat Trades, 1969 to 2026) | Taxes & Housing Laws | [`LVC-1027`](classes/LVC-1027.md) | Critical | Open in U.S. tax code |
| [`LVE-2026-0053`](advisories/2026/LVE-2026-0053.md) | **The Leveraged Spin-Off "Boot Purge" & Debt-for-Debt Exchange** (IRC §§ 355 & 361 Spin-Offs, 1988 to 2026) | Taxes & Housing Laws, Mergers & Buyouts | [`LVC-1027`](classes/LVC-1027.md) | Critical | IRS crackdown withdrawn 2025 |

---

## Recurring loophole categories (`LVC` · 29)

Each `LVC` category groups transactions or laws built on the same drafting gap, so you can compare variations across matters and see how market clauses or statutory amendments close it.

| Class | Category | Area | Advisories |
| :--- | :--- | :--- | :--- |
| [`LVC-1001`](classes/LVC-1001.md) | **Moving key assets out of loan collateral** | Loans & Bonds | [`LVE-2026-0006`](advisories/2026/LVE-2026-0006.md), [`LVE-2026-0015`](advisories/2026/LVE-2026-0015.md), [`LVE-2026-0022`](advisories/2026/LVE-2026-0022.md), [`LVE-2026-0024`](advisories/2026/LVE-2026-0024.md), [`LVE-2026-0038`](advisories/2026/LVE-2026-0038.md), [`LVE-2026-0039`](advisories/2026/LVE-2026-0039.md), [`LVE-2026-0040`](advisories/2026/LVE-2026-0040.md) |
| [`LVC-1002`](classes/LVC-1002.md) | **Selective loan buybacks skipping equal sharing** | Loans & Bonds | [`LVE-2026-0007`](advisories/2026/LVE-2026-0007.md), [`LVE-2026-0008`](advisories/2026/LVE-2026-0008.md), [`LVE-2026-0034`](advisories/2026/LVE-2026-0034.md), [`LVE-2026-0035`](advisories/2026/LVE-2026-0035.md) |
| [`LVC-1002.1`](classes/LVC-1002.1.md) | **Undefined 'open market purchase' carve-out** | Loans & Bonds | [`LVE-2026-0007`](advisories/2026/LVE-2026-0007.md), [`LVE-2026-0034`](advisories/2026/LVE-2026-0034.md), [`LVE-2026-0035`](advisories/2026/LVE-2026-0035.md) |
| [`LVC-1002.2`](classes/LVC-1002.2.md) | **Unrestricted private loan buybacks by the borrower** | Loans & Bonds | [`LVE-2026-0008`](advisories/2026/LVE-2026-0008.md) |
| [`LVC-1003`](classes/LVC-1003.md) | **100%-vote rule covering only 'direct' changes** | Loans & Bonds | [`LVE-2026-0008`](advisories/2026/LVE-2026-0008.md), [`LVE-2026-0016`](advisories/2026/LVE-2026-0016.md), [`LVE-2026-0034`](advisories/2026/LVE-2026-0034.md), [`LVE-2026-0035`](advisories/2026/LVE-2026-0035.md), [`LVE-2026-0036`](advisories/2026/LVE-2026-0036.md) |
| [`LVC-1004`](classes/LVC-1004.md) | **Printing extra debt to rig a two-thirds vote** | Loans & Bonds, Board & Founder Control | [`LVE-2026-0009`](advisories/2026/LVE-2026-0009.md), [`LVE-2026-0037`](advisories/2026/LVE-2026-0037.md) |
| [`LVC-1005`](classes/LVC-1005.md) | **No one legally allowed to collect lost buyout premium** | Mergers & Buyouts | [`LVE-2026-0010`](advisories/2026/LVE-2026-0010.md) |
| [`LVC-1006`](classes/LVC-1006.md) | **'Run like normal' rule overriding crisis protections** | Mergers & Buyouts | [`LVE-2026-0011`](advisories/2026/LVE-2026-0011.md), [`LVE-2026-0045`](advisories/2026/LVE-2026-0045.md), [`LVE-2026-0046`](advisories/2026/LVE-2026-0046.md) |
| [`LVC-1007`](classes/LVC-1007.md) | **Approving an unfinished merger draft or fine-print trap** | Mergers & Buyouts, Board & Founder Control | [`LVE-2026-0012`](advisories/2026/LVE-2026-0012.md) |
| [`LVC-1008`](classes/LVC-1008.md) | **Acquisition bonus tied to only one regulator track** | Mergers & Buyouts | [`LVE-2026-0013`](advisories/2026/LVE-2026-0013.md) |
| [`LVC-1009`](classes/LVC-1009.md) | **Founder or investor vetoes kept out of the public charter** | Board & Founder Control | [`LVE-2026-0014`](advisories/2026/LVE-2026-0014.md), [`LVE-2026-0031`](advisories/2026/LVE-2026-0031.md) |
| [`LVC-1010`](classes/LVC-1010.md) | **Old city hearing rules blocking fast-track state housing** | Taxes & Housing Laws | [`LVE-2026-0001`](advisories/2026/LVE-2026-0001.md), [`LVE-2026-0002`](advisories/2026/LVE-2026-0002.md), [`LVE-2026-0033`](advisories/2026/LVE-2026-0033.md) |
| [`LVC-1011`](classes/LVC-1011.md) | **Erasing 'material' cushions at closing to cancel a buyout** | Mergers & Buyouts | [`LVE-2026-0018`](advisories/2026/LVE-2026-0018.md), [`LVE-2026-0044`](advisories/2026/LVE-2026-0044.md), [`LVE-2026-0046`](advisories/2026/LVE-2026-0046.md) |
| [`LVC-1012`](classes/LVC-1012.md) | **Using a routine 90-day cash check-up to reopen old accounting** | Mergers & Buyouts | [`LVE-2026-0019`](advisories/2026/LVE-2026-0019.md) |
| [`LVC-1013`](classes/LVC-1013.md) | **Losing a merger over one missed deadline-extension email** | Mergers & Buyouts | [`LVE-2026-0020`](advisories/2026/LVE-2026-0020.md), [`LVE-2026-0047`](advisories/2026/LVE-2026-0047.md), [`LVE-2026-0048`](advisories/2026/LVE-2026-0048.md) |
| [`LVC-1014`](classes/LVC-1014.md) | **Majority vote overriding an individual bondholder's right to payment** | Loans & Bonds | [`LVE-2026-0017`](advisories/2026/LVE-2026-0017.md), [`LVE-2026-0026`](advisories/2026/LVE-2026-0026.md), [`LVE-2026-0036`](advisories/2026/LVE-2026-0036.md) |
| [`LVC-1015`](classes/LVC-1015.md) | **Adding friendly new debt or credit lines to swing a vote** | Loans & Bonds | [`LVE-2026-0015`](advisories/2026/LVE-2026-0015.md), [`LVE-2026-0017`](advisories/2026/LVE-2026-0017.md), [`LVE-2026-0037`](advisories/2026/LVE-2026-0037.md) |
| [`LVC-1016`](classes/LVC-1016.md) | **Different countries tax the same royalty differently** | Taxes & Housing Laws | [`LVE-2026-0021`](advisories/2026/LVE-2026-0021.md) |
| [`LVC-1017`](classes/LVC-1017.md) | **Releasing a subsidiary's loan guarantee by moving a minority stock slice** | Loans & Bonds | [`LVE-2026-0022`](advisories/2026/LVE-2026-0022.md), [`LVE-2026-0026`](advisories/2026/LVE-2026-0026.md) |
| [`LVC-1018`](classes/LVC-1018.md) | **Using a non-guarantor subsidiary to create two senior claims from one loan** | Loans & Bonds | [`LVE-2026-0023`](advisories/2026/LVE-2026-0023.md), [`LVE-2026-0041`](advisories/2026/LVE-2026-0041.md) |
| [`LVC-1019`](classes/LVC-1019.md) | **Calling a years-old technical bond default to trigger a credit-default-swap payout** | Loans & Bonds | [`LVE-2026-0025`](advisories/2026/LVE-2026-0025.md) |
| [`LVC-1020`](classes/LVC-1020.md) | **Subordinating forced-closing remedies to a breakup-fee cap** | Mergers & Buyouts | [`LVE-2026-0027`](advisories/2026/LVE-2026-0027.md), [`LVE-2026-0048`](advisories/2026/LVE-2026-0048.md) |
| [`LVC-1021`](classes/LVC-1021.md) | **Sabotaging or running out the clock on committed buyout debt** | Mergers & Buyouts | [`LVE-2026-0028`](advisories/2026/LVE-2026-0028.md), [`LVE-2026-0029`](advisories/2026/LVE-2026-0029.md) |
| [`LVC-1022`](classes/LVC-1022.md) | **Skipping a separate Class A shareholder vote when expanding dual-class shares** | Board & Founder Control, Mergers & Buyouts | [`LVE-2026-0030`](advisories/2026/LVE-2026-0030.md), [`LVE-2026-0051`](advisories/2026/LVE-2026-0051.md) |
| [`LVC-1023`](classes/LVC-1023.md) | **Valuing a short-term retained annuity at ~100% so the remainder gift is priced near zero** | Taxes & Housing Laws | [`LVE-2026-0032`](advisories/2026/LVE-2026-0032.md) |
| [`LVC-1024`](classes/LVC-1024.md) | **Wiping out bond make-whole call premiums via automatic bankruptcy acceleration** | Loans & Bonds | [`LVE-2026-0042`](advisories/2026/LVE-2026-0042.md), [`LVE-2026-0043`](advisories/2026/LVE-2026-0043.md) |
| [`LVC-1025`](classes/LVC-1025.md) | **Using sprawling advance-notice bylaw tripwires to knock rival board nominees off the ballot** | Board & Founder Control | [`LVE-2026-0049`](advisories/2026/LVE-2026-0049.md) |
| [`LVC-1026`](classes/LVC-1026.md) | **Using super-voting insider stock to move incorporation out of Delaware over minority opposition** | Board & Founder Control | [`LVE-2026-0050`](advisories/2026/LVE-2026-0050.md), [`LVE-2026-0051`](advisories/2026/LVE-2026-0051.md) |
| [`LVC-1027`](classes/LVC-1027.md) | **Using statutory tax nonrecognition carve-outs to flush ETF gains or monetize spin-offs above basis** | Taxes & Housing Laws | [`LVE-2026-0052`](advisories/2026/LVE-2026-0052.md), [`LVE-2026-0053`](advisories/2026/LVE-2026-0053.md) |

---

## How to read an entry

- **ID numbers (`LVE-2026-0006`):** `2026` is the year the entry was added to the catalog. The year of the deal or ruling appears in the historical tag, such as *(J.Crew, 2016)*.
- **Severity (`Critical`, `High`, `Moderate`):** Rates the practical harm if the loophole is used, from stripping a core right, asset, or deal down to adding procedural delay or cost.
- **Status (`Open`, `Partly closed`, `Closed`, `Rejected in court`):** Whether the loophole still works. A judgment resolves the dispute before the court, and a controlling appellate decision can govern later cases in that jurisdiction, yet whether the same approach remains open elsewhere depends on governing law, exact contract wording, and statutory amendments.
- **Mitigation tiers (`L1`, `L2`, `L3`):** Category pages organize protective language into three cumulative levels: `L1` blocks the direct move, `L2` closes indirect multi-step workarounds, and `L3` locks the rule against majority amendment or conflicting guidance.

---

## License, trademarks, and disclaimer

**LVE™** and **Legal Vulnerabilities & Exploits™** are service marks of Litil Labs, Inc. for online legal vulnerability research and classification services and online contract and ordinance vulnerability screening software.

CC-BY-4.0 applies to Litil Labs' original vulnerability analyses, class definitions, remediation riders, and catalog metadata. Quoted statutory, judicial, regulatory, municipal, and third-party contract excerpts remain subject to their respective public-domain or copyright terms. All entries examine public legal instruments, court filings, and enacted laws for research and educational reference and do not constitute legal advice.
