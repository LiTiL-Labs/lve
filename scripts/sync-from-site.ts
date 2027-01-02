import * as fs from "node:fs";
import * as path from "node:path";
import {
  ACTIVE_LVE_ADVISORIES,
  buildRegistryIndex,
  getAdvisoriesForClass,
  getDiscoverySource,
  LVC_CLASSES,
  LVE_LICENSE_SCOPE,
  toCatalogJson,
  toLvcJsonRecord,
  toLveJsonRecord,
} from "../../litil-labs-site--lve-registry/app/lve/catalog";
import {
  CLASS_PATTERN_SUMMARIES,
  getExploitBrief,
  PLAIN_CLASS_REMEDIATION,
  PLAIN_DOMAIN_LABELS,
  stripClassPinRevision,
} from "../../litil-labs-site--lve-registry/app/lve/exploit-briefs";
import { MUNICIPAL_EXAMPLES } from "../../litil-labs-site--lve-registry/app/lve/municipal-examples-data";
import {
  BESPOKE_POC_SPECS,
  type BespokePocSpec,
} from "../../litil-labs-site--lve-registry/app/lve/poc-visual-specs";
import { buildLveCatalogSchema } from "../../litil-labs-site--lve-registry/app/lve/schema-def";

const TARGET_DIR = "/Users/akmac/src/litil/lve";

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeText(relPath: string, content: string) {
  const full = path.join(TARGET_DIR, relPath);
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, content, "utf-8");
}

function deDashProse(text: string): string {
  return text.replace(/\s*\u2014\s*/g, "; ").replace(/\s*\u2013\s*/g, " to ");
}

function scrubLvxProse(text: string): string {
  return text
    .replace(/\s*\((?:evaluated in |see )?LVX-\d{4}-\d{4}[^)]*\)/gi, "")
    .replace(/\bExposure Receipts?\s*\(LVX-[^)]+\)\s*/gi, "tested city records ")
    .replace(/\bLVX-\d{4}-\d{4}(?:@\d+)?\b/g, "city record")
    .replace(/\bLVX\s+receipts?\b/gi, "city records")
    .replace(/\bLVX\b/g, "record");
}

function mq(text: string): string {
  return deDashProse(text)
    .replace(/"/g, "'")
    .replace(/\|/g, "/")
    .replace(/[[\]]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function buildMermaidBlock(advId: string, spec: BespokePocSpec | undefined): string {
  if (advId === "LVE-2026-0006") {
    return `\`\`\`mermaid
flowchart LR
  subgraph G["BORROWER AND RESTRICTED SUBSIDIARIES"]
    A["1 · J.Crew Loan Parties · $347M U.S. Trademarks Pledged"] -->|"§ 7.02(c)(iv)+(n) · $250M (72.04%)"| B["2 · J.Crew Cayman · Non-Guarantor Restricted Sub"]
  end
  B -->|"§ 7.02(t) Pass-Through"| C["3 · J.Crew Brand LLC · Unrestricted Sub · § 9.11 Lien Release Asserted"]
  A -.->|"X Direct transfer capped at $100M"| C
\`\`\``;
  }

  if (advId === "LVE-2026-0021") {
    return `\`\`\`mermaid
flowchart LR
  A["1 · Non-U.S. Customers · EMEA & APAC Revenue"] -->|"Sales Revenue"| B["2 · Irish OpCo · Taxed in Ireland · Deducts Royalties"]
  B -->|"Qualifying 0% Royalty Relief"| C["3 · Dutch Conduit BV · EU Bridge · 0% Pre-2021 Dutch Outbound WHT"]
  C -->|"Sublicense Royalty"| D["4 · Irish HoldCo (Managed in Bermuda) · 0% Irish Tax & U.S. Tax Deferred"]
\`\`\``;
  }

  if (!spec) return "";

  if (spec.kind === "priority-stack") {
    const moverHead = spec.moverHeadings?.[1] ?? "1st Priority";
    const exclEdge = spec.noJump ? "Diluted / Exposed" : "Subordinated";
    const exclHead = spec.excludedHeadings?.[1] ?? "Demoted Rung";
    return `\`\`\`mermaid
flowchart LR
  P["${mq(spec.poolLabel)} · ${mq(spec.poolRuleTag)}"] -->|"${mq(spec.clauseTag)}"| M["${mq(moverHead)}: ${mq(spec.moverName)} · ${mq(spec.moverAfter)}"]
  P -->|"${exclEdge}"| E["${mq(exclHead)}: ${mq(spec.excludedName)} · ${mq(spec.excludedAfter)}"]
  M --> O["${mq(spec.outcomeStamp)}"]
\`\`\``;
  }

  if (spec.kind === "vote-threshold") {
    return `\`\`\`mermaid
flowchart LR
  S["Start (${spec.votePcts[0]}%): ${mq(spec.leftBoxTitle)} · ${mq(spec.leftBoxSubs[0])}"] -->|"${mq(spec.arrowClause)}"| T["Step 2: ${spec.votePcts[1]}% vs ${spec.thresholdPct}% (${mq(spec.thresholdLabel)})"]
  T --> R["${mq(spec.rightBoxTitle)} · ${mq(spec.rightBoxSubs[2])}"]
\`\`\``;
  }

  if (spec.kind === "perimeter-handoff") {
    return `\`\`\`mermaid
flowchart LR
  subgraph G["${mq(spec.perimeterLabel)}"]
    N1["${mq(spec.node1Tag)} · ${mq(spec.node1Name)} (${mq(spec.node1Foot)})"]
  end
  N1 -->|"${mq(spec.arrow1Label)}"| N2["${mq(spec.node2Tag)} · ${mq(spec.node2Name)} (${mq(spec.node2Foot)})"]
  N2 -->|"${mq(spec.arrow2Label)}"| N3["${mq(spec.node3Tag)} · ${mq(spec.node3Name)} (${mq(spec.node3Labels[2])})"]
  N1 -.->|"${mq(spec.blockedArcLabel)}"| N3
\`\`\``;
  }

  if (spec.kind === "clause-collision") {
    return `\`\`\`mermaid
flowchart LR
  A["${mq(spec.anchorTag)}: ${mq(spec.anchorTitle)}"] --> U["${mq(spec.upperTag)}: ${mq(spec.upperTitle)} (${mq(spec.upperBlockedStamp)})"]
  A --> L["${mq(spec.lowerTag)}: ${mq(spec.lowerTitle)} (${mq(spec.lowerClause)})"]
  L --> R["${mq(spec.resultTag)}: ${mq(spec.resultTitles[2])} · ${mq(spec.resultSubs[2])}"]
\`\`\``;
  }

  return `\`\`\`mermaid
flowchart LR
  E["${mq(spec.ticks[0])}: ${mq(spec.entryTitle)}"] -.->|"${mq(spec.topLaneStatus)}"| T["${mq(spec.topLaneTag)}: ${mq(spec.topLaneTitle)}"]
  E -->|"${mq(spec.ticks[1])}"| B["${mq(spec.bottomLaneTag)}: ${mq(spec.bottomLaneTitle)}"]
  B -->|"${mq(spec.ticks[2])}"| O["${mq(spec.outcomeTitle)} · ${mq(spec.outcomeSub)}"]
\`\`\``;
}

function buildReadme(): string {
  const regIndex = buildRegistryIndex();

  const advRows = regIndex.advisories
    .map((adv) => {
      const year = adv.id.split("-")[1] ?? "2026";
      const areas = adv.domains.map((d) => PLAIN_DOMAIN_LABELS[d]).join(", ");
      const classes = adv.classPins
        .map((pin) => {
          const id = stripClassPinRevision(pin);
          return `[\`${id}\`](classes/${id}.md)`;
        })
        .join(", ");
      const provenanceTag =
        adv.discoverySource === "litil-discovery" ? " · `Litil Labs Discovery`" : "";
      return `| [\`${adv.id}\`](advisories/${year}/${adv.id}.md) | **${adv.title}** ${adv.historicalTag}${provenanceTag} | ${areas} | ${classes} | ${adv.severity} | ${adv.statusLabel} |`;
    })
    .join("\n");

  const clsRows = regIndex.classes
    .map((cls) => {
      const areas = cls.domains.map((d) => PLAIN_DOMAIN_LABELS[d]).join(", ");
      const linked = getAdvisoriesForClass(cls.pin)
        .filter((a) => a.state === "published")
        .map((a) => {
          const year = a.id.split("-")[1] ?? "2026";
          return `[\`${a.id}\`](advisories/${year}/${a.id}.md)`;
        })
        .join(", ");
      return `| [\`${cls.id}\`](classes/${cls.id}.md) | **${cls.title}** | ${areas} | ${linked || "None"} |`;
    })
    .join("\n");

  const countsByYear = new Map<string, number>();
  for (const adv of regIndex.advisories) {
    const yr = adv.id.split("-")[1] ?? "2026";
    countsByYear.set(yr, (countsByYear.get(yr) ?? 0) + 1);
  }
  const yearDirLines = [...countsByYear.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(
      ([yr, count]) =>
        `- [\`advisories/${yr}/\`](advisories/${yr}): ${count} ${yr}-cohort case, filing, and statutory loophole briefs in Markdown (\`.md\`, each with an embedded Mermaid mechanical diagram) and structured JSON (\`.json\`).`,
    )
    .join("\n");

  return `# LVE™: Legal Vulnerabilities & Exploits™

**Legal Vulnerabilities & Exploits (LVE)** is a public registry of how parties exploit contracts, corporate charters, and statutes. Each record documents the operative text, the outcome in court or the market, and whether precedent, legislation, or tighter clauses closed the opening.

Live web registry: **https://litil.ai/lve** (\`lve.litil.ai\`)

---

## Why LVE exists

Contracts, corporate charters, regulations, and statutes are written rules that govern money and control: who owns an asset, who gets paid first, who can block a board decision, and what a business owes in tax. The answer rarely sits in one sentence. It can turn on a defined term fifty pages earlier, a carve-out in another article, an amendment added years later, or how different courts and agencies read the same ordinary words.

Commercial documents and public laws fail under pressure in two ways, which is why the catalog covers both **vulnerabilities** and **exploits**. Sometimes counsel chains valid provisions or open-textured terms across an agreement or code to execute a move the counterparty assumed was off-limits: in 2016, [J.Crew](advisories/2026/LVE-2026-0006.md) combined two investment baskets with a pass-through clause to transfer a 72% stake in its U.S. trademarks ($250 million) into an unrestricted subsidiary and assert a collateral release under Section 9.11, and for two decades multinationals paired Irish corporate-residence rules, Dutch conduits, and U.S. entity elections in the [Double Irish](advisories/2026/LVE-2026-0021.md) to shift billions in foreign royalties to Bermuda. Other times, a litigator enforces a plain statute in court and breaks a standard market clause that hundreds of deals relied on, as when Delaware courts invalidated off-charter stockholder vetoes in [Moelis](advisories/2026/LVE-2026-0014.md).

In bilateral contracts and charters, one side's vulnerability is often the other side's bargained-for flexibility. Every **LVE** record documents both chairs at the table alongside primary filings, judicial outcomes, and later market or statutory responses, assigning each mechanism a permanent ID so lawyers can cite it by number and trace how workarounds evolved across deals, courts, and statutes.

---

## Repository layout

${yearDirLines}
- [\`classes/\`](classes): ${regIndex.classes.length} recurring loophole categories (\`LVC\`) with cumulative \`L1\`, \`L2\`, and \`L3\` mitigation criteria in Markdown and JSON.
- [\`catalog.json\`](catalog.json): Complete machine-readable catalog export.
- [\`schema/v1.1/catalog.schema.json\`](schema/v1.1/catalog.schema.json): JSON Schema Draft 2020-12 specification.
- [\`CONTRIBUTING.md\`](CONTRIBUTING.md): Guidelines for submitting a new contract or statutory loophole with primary sources.

---

## Published advisories (\`LVE\` · ${regIndex.advisories.length})

Each \`LVE\` entry covers a specific deal, court dispute, or statute: the operative text, the visual proof-of-concept mechanics, who lost protection, and what happened afterward.

| ID | Case / Loophole | Area | Category | Severity | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
${advRows}

---

## Recurring loophole categories (\`LVC\` · ${regIndex.classes.length})

Each \`LVC\` category groups deals, disputes, or laws built on the same structural mechanism, so you can trace how a pattern evolved across matters and see how market clauses, court rulings, or statutory amendments addressed it.

| Class | Category | Area | Advisories |
| :--- | :--- | :--- | :--- |
${clsRows}

---

## How to read an entry

- **ID numbers (\`LVE-2026-0006\`):** \`2026\` is the year the entry was added to the catalog. The year of the deal or ruling appears in the historical tag, such as *(J.Crew, 2016)*.
- **Severity (\`Critical\`, \`High\`, \`Moderate\`):** Rates the practical harm if the loophole is used, from stripping a core right, asset, or deal down to adding procedural delay or cost.
- **Status (\`Open\`, \`Partly closed\`, \`Closed\`, \`Rejected in court\`):** Whether the loophole still works. A judgment resolves the dispute before the court, and a controlling appellate decision can govern later cases in that jurisdiction, yet whether the same approach remains open elsewhere depends on governing law, exact contract wording, and statutory amendments.
- **Mitigation tiers (\`L1\`, \`L2\`, \`L3\`):** Category pages organize protective language into three cumulative levels: \`L1\` blocks the direct move, \`L2\` closes indirect multi-step workarounds, and \`L3\` locks the rule against majority amendment or conflicting guidance.

---

## License, trademarks, and disclaimer

**LVE™** and **Legal Vulnerabilities & Exploits™** are service marks of Litil Labs, Inc. for online legal vulnerability research, registry, and classification services.

${deDashProse(LVE_LICENSE_SCOPE).replace("Creative Commons Attribution 4.0 International (CC BY 4.0)", "[Creative Commons Attribution 4.0 International (CC BY 4.0)](LICENSE)")} All entries examine public legal instruments, court filings, and enacted laws for research and educational reference and do not constitute legal advice.
`;
}

function buildAdvisoryMarkdown(adv: (typeof ACTIVE_LVE_ADVISORIES)[number]): string {
  const brief = getExploitBrief(adv);
  const spec = BESPOKE_POC_SPECS[adv.id];
  const areas = adv.domains.map((d) => PLAIN_DOMAIN_LABELS[d]).join(", ");
  const classLinks = adv.classPins
    .map((pin) => {
      const id = stripClassPinRevision(pin);
      const plain = PLAIN_CLASS_REMEDIATION[pin]?.plainClassName ?? id;
      return `[\`${id}\`](../../classes/${id}.md) (${plain})`;
    })
    .join("; ");

  const primaryExcerpt = adv.excerpts[0];
  const excerptSummaryHeading =
    primaryExcerpt?.treatment === "verbatim"
      ? `Read exact wording from the document (${primaryExcerpt.locator})`
      : `Read reviewed summary of the source (${primaryExcerpt?.locator ?? ""})`;
  const excerptBlock = primaryExcerpt
    ? `\n### ${brief.cleanClauseLabel} in plain English\n\n> ${deDashProse(brief.plainClauseTranslation)}\n\n<details>\n<summary>${excerptSummaryHeading}</summary>\n\n> ${primaryExcerpt.text.split("\n").join("\n> ")}\n\n</details>\n`
    : "";

  const mermaidDiagram = buildMermaidBlock(adv.id, spec);
  const stepLines = spec
    ? spec.steps
        .map((s, idx) => `${idx + 1}. **${deDashProse(s.mobileTitle)}:** ${deDashProse(s.caption)}`)
        .join("\n")
    : brief.plainSteps && brief.plainSteps.length > 0
      ? brief.plainSteps
          .map(
            (s, idx) =>
              `${idx + 1}. **${deDashProse(s.title)}:** ${deDashProse(s.detail)} *(${deDashProse(s.foot)})*`,
          )
          .join("\n")
      : adv.mechanics.map((m, idx) => `${idx + 1}. ${deDashProse(m)}`).join("\n");

  const pocBlock = `\n### Visual Proof of Concept\n\n${mermaidDiagram}\n\n${stepLines}\n`;

  const muniExamples = MUNICIPAL_EXAMPLES[adv.id] ?? [];
  const testedBlock =
    muniExamples.length > 0
      ? `\n### Reviewed municipal codes (${muniExamples.length})\n\n| Jurisdiction | Status | Summary | Reviewed |\n| :--- | :--- | :--- | :--- |\n${muniExamples
          .map(
            (r) =>
              `| **${deDashProse(r.jurisdiction)}** | \`${r.badgeLabel}\` | ${deDashProse(scrubLvxProse(r.summary))} | ${r.asOfDate} |`,
          )
          .join("\n")}\n`
      : "";

  const tierBlocks = adv.classPins
    .map((pin) => {
      const id = stripClassPinRevision(pin);
      const rem = PLAIN_CLASS_REMEDIATION[pin];
      if (!rem) return "";
      return `### Safeguard tiers for [\`${id}\`](../../classes/${id}.md) (${rem.plainClassName})

- **L1 (Block the direct move):** ${deDashProse(rem.levels.L1.summary)}
- **L2 (Block indirect detours):** ${deDashProse(rem.levels.L2.summary)}
- **L3 (Lock the rule):** ${deDashProse(rem.levels.L3.summary)}`;
    })
    .filter(Boolean)
    .join("\n\n");

  const activeIds = new Set(ACTIVE_LVE_ADVISORIES.map((a) => a.id));
  const relatedItems =
    brief.graphLinks.length > 0
      ? brief.graphLinks.map((g) => {
          if (g.lveId && activeIds.has(g.lveId)) {
            const yr = g.lveId.split("-")[1] ?? "2026";
            return `- [\`${g.lveId}\`](../../advisories/${yr}/${g.lveId}.md) **${deDashProse(g.title)}**: ${deDashProse(g.note)}`;
          }
          return `- **${deDashProse(g.title)}**: ${deDashProse(g.note)}`;
        })
      : adv.relatedAdvisories
          .filter((rid) => activeIds.has(rid))
          .map((rid) => {
            const yr = rid.split("-")[1] ?? "2026";
            return `- [\`${rid}\`](../../advisories/${yr}/${rid}.md)`;
          });

  const relatedSection =
    relatedItems.length > 0 ? `\n## Related cases and loopholes\n\n${relatedItems.join("\n")}\n` : "";

  const sourcesList = adv.scopeOfClaim.reviewedSources
    .map((s) => {
      const cite = s.citation ? ` (${deDashProse(s.citation)})` : "";
      const link = s.url ? ` [Source](${s.url})` : "";
      return `- **${deDashProse(s.title)}**${cite}.${link}`;
    })
    .join("\n");

  const provenanceLabel =
    getDiscoverySource(adv) === "litil-discovery"
      ? "**Litil Labs Discovery** (first-party primary-record finding)"
      : "Public precedent";

  return `# ${adv.id}: ${brief.plainTitle}

| Field | Value |
| :--- | :--- |
| **ID** | \`${adv.id}\` ${adv.historicalTag} |
| **Provenance** | ${provenanceLabel} |
| **Practice area** | ${areas} |
| **Governing law** | ${deDashProse(adv.governingLaw)} |
| **Severity** | **${brief.severity}**: ${deDashProse(brief.severityReason)} |
| **Status** | **${deDashProse(brief.statusLabel)}**: ${deDashProse(brief.statusDetail)} |
| **First discovered** | ${deDashProse(brief.firstDiscovered)} (${deDashProse(brief.discoveredVia)}) |
| **Where it showed up** | ${deDashProse(brief.instrumentShort)} |
| **Clause used** | \`${deDashProse(brief.vulnerableProvision)}\` |
| **Category** | ${classLinks} |
| **Who loses protection** | ${deDashProse(brief.exposedShort)} |
| **Who can trigger it** | ${deDashProse(brief.triggeredByShort)} |
| **At stake** | ${deDashProse(brief.atStakeShort)} |
| **JSON record** | [\`${adv.id}.json\`](${adv.id}.json) |

## The loophole

${deDashProse(brief.theLoophole)}
${excerptBlock}
## How it was used and found

${deDashProse(brief.usedAndFound)}
${pocBlock}${testedBlock}
## Mitigation

${deDashProse(brief.mitigation)}

${tierBlocks}

*Historical summary of public court rulings, statutes, and market practice; not legal advice.*
${relatedSection}
## Primary sources and Scope of Claim

- **Record reviewed as of:** ${adv.scopeOfClaim.asOfDate}
- **Scope:** ${deDashProse(scrubLvxProse(adv.scopeOfClaim.jurisdictionAndVintage))}

### Reviewed documents

${sourcesList}
`;
}

function buildClassMarkdown(cls: (typeof LVC_CLASSES)[number]): string {
  const plain = PLAIN_CLASS_REMEDIATION[cls.pin];
  const plainName = plain?.plainClassName ?? cls.title;
  const summary = CLASS_PATTERN_SUMMARIES[cls.pin] ?? cls.mechanism;
  const areas = cls.domains.map((d) => PLAIN_DOMAIN_LABELS[d]).join(", ");

  const linked = getAdvisoriesForClass(cls.pin).filter((a) => a.state === "published");
  const linkedBlock =
    linked.length > 0
      ? linked
          .map((a) => {
            const yr = a.id.split("-")[1] ?? "2026";
            const b = getExploitBrief(a);
            return `- [\`${a.id}\`](../advisories/${yr}/${a.id}.md) **${b.plainTitle}** ${a.historicalTag}: ${deDashProse(b.severityReason)}`;
          })
          .join("\n")
      : "- No active advisories currently reference this category.";

  const parentRow = cls.parent
    ? `\n| **Parent category** | [\`${stripClassPinRevision(cls.parent)}\`](${stripClassPinRevision(cls.parent)}.md) |`
    : "";

  const variantsRow =
    cls.includedVariants && cls.includedVariants.length > 0
      ? `\n| **Sub-categories** | ${cls.includedVariants
          .map((v) => `[\`${stripClassPinRevision(v)}\`](${stripClassPinRevision(v)}.md)`)
          .join(", ")} |`
      : "";

  const renderTier = (lvl: "L1" | "L2" | "L3", label: string) => {
    const spec = cls.closure[lvl];
    const plainLvl = plain?.levels[lvl];
    return `### ${lvl}: ${label}

${plainLvl ? `${deDashProse(plainLvl.summary)}\n\n` : ""}**Requirement:** ${deDashProse(spec.requirement)}

**Verification criteria:**
${spec.criteria.map((c) => `- ${deDashProse(c)}`).join("\n")}

<details>
<summary>Illustrative drafting / statutory language (${lvl})</summary>

\`\`\`text
${spec.rider}
\`\`\`

</details>

*Residual exposure at ${lvl}:* ${deDashProse(spec.residualRisk)}`;
  };

  return `# ${cls.id}: ${plainName}

| Field | Value |
| :--- | :--- |
| **Category ID** | \`${cls.id}\` |
| **Technical title** | ${deDashProse(cls.title)} |
| **Practice area** | ${areas} |${parentRow}${variantsRow}
| **JSON record** | [\`${cls.id}.json\`](${cls.id}.json) |

## Pattern summary

${deDashProse(summary)}

${plain ? `**Market and legislative response:** ${deDashProse(plain.marketResponseSummary)}\n` : ""}
## Review focus and blocking conditions

${deDashProse(cls.detectionFocus)}

### Conditions that close this loophole

${cls.defeatingConditions.map((c) => `- ${deDashProse(c)}`).join("\n")}

## Mitigation tiers (L1 to L3)

Each tier builds on the protections below it. These summaries describe historical contract clauses and legislative fixes and are not legal advice.

${renderTier("L1", "Block the direct move")}

${renderTier("L2", "Block indirect detours")}

${renderTier("L3", "Lock the rule")}

## Published advisories in this category

${linkedBlock}
`;
}

function main() {
  ensureDir(TARGET_DIR);
  for (const dir of ["advisories", "classes", "schema"]) {
    fs.rmSync(path.join(TARGET_DIR, dir), { recursive: true, force: true });
  }

  // 1. catalog.json & schema
  const catalog = toCatalogJson();
  const schema = buildLveCatalogSchema();
  writeText("catalog.json", JSON.stringify(catalog, null, 2) + "\n");
  writeText("schema/v1.1/catalog.schema.json", JSON.stringify(schema, null, 2) + "\n");

  // 2. Active advisories (Markdown + JSON)
  for (const adv of ACTIVE_LVE_ADVISORIES) {
    const year = adv.id.split("-")[1] ?? "2026";
    writeText(`advisories/${year}/${adv.id}.md`, buildAdvisoryMarkdown(adv));
    writeText(`advisories/${year}/${adv.id}.json`, JSON.stringify(toLveJsonRecord(adv), null, 2) + "\n");
  }

  // 3. Classes (Markdown + JSON)
  for (const cls of LVC_CLASSES) {
    writeText(`classes/${cls.id}.md`, buildClassMarkdown(cls));
    writeText(`classes/${cls.id}.json`, JSON.stringify(toLvcJsonRecord(cls), null, 2) + "\n");
  }

  // 4. README.md
  writeText("README.md", buildReadme());

  // 5. Zero-dependency Node validator
  writeText(
    "scripts/validate.mjs",
    `import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const schema = JSON.parse(
  fs.readFileSync(path.join(ROOT, "schema/v1.1/catalog.schema.json"), "utf-8"),
);
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "catalog.json"), "utf-8"));

function resolveRef(ref) {
  assert.ok(ref.startsWith("#/$defs/"), \`Unsupported $ref: \${ref}\`);
  const key = ref.slice("#/$defs/".length);
  const target = schema.$defs?.[key];
  assert.ok(target, \`Missing $defs.\${key}\`);
  return target;
}

function validateNode(value, nodeSchema, loc) {
  if (!nodeSchema || typeof nodeSchema !== "object") return;
  if (nodeSchema.$ref) {
    validateNode(value, resolveRef(nodeSchema.$ref), loc);
  }
  if (nodeSchema.const !== undefined) {
    assert.deepEqual(value, nodeSchema.const, \`\${loc}: expected const \${JSON.stringify(nodeSchema.const)}\`);
  }
  if (nodeSchema.enum) {
    assert.ok(nodeSchema.enum.includes(value), \`\${loc}: \${JSON.stringify(value)} not in enum\`);
  }
  if (nodeSchema.oneOf) {
    const matches = nodeSchema.oneOf.filter((sub) => {
      try {
        validateNode(value, sub, loc);
        return true;
      } catch {
        return false;
      }
    });
    assert.equal(matches.length, 1, \`\${loc}: expected 1 oneOf branch, matched \${matches.length}\`);
    return;
  }
  if (nodeSchema.type === "string") {
    assert.equal(typeof value, "string", \`\${loc}: expected string\`);
    if (nodeSchema.minLength !== undefined) assert.ok(value.length >= nodeSchema.minLength, \`\${loc}: minLength\`);
    if (nodeSchema.pattern) assert.ok(new RegExp(nodeSchema.pattern).test(value), \`\${loc}: pattern mismatch\`);
  } else if (nodeSchema.type === "integer" || nodeSchema.type === "number") {
    assert.equal(typeof value, "number", \`\${loc}: expected number\`);
    if (nodeSchema.type === "integer") assert.ok(Number.isInteger(value), \`\${loc}: expected integer\`);
    if (nodeSchema.minimum !== undefined) assert.ok(value >= nodeSchema.minimum, \`\${loc}: minimum\`);
    if (nodeSchema.maximum !== undefined) assert.ok(value <= nodeSchema.maximum, \`\${loc}: maximum\`);
  } else if (nodeSchema.type === "boolean") {
    assert.equal(typeof value, "boolean", \`\${loc}: expected boolean\`);
  } else if (nodeSchema.type === "array") {
    assert.ok(Array.isArray(value), \`\${loc}: expected array\`);
    if (nodeSchema.minItems !== undefined) assert.ok(value.length >= nodeSchema.minItems, \`\${loc}: minItems\`);
    if (nodeSchema.maxItems !== undefined) assert.ok(value.length <= nodeSchema.maxItems, \`\${loc}: maxItems\`);
    if (nodeSchema.items) {
      value.forEach((item, idx) => validateNode(item, nodeSchema.items, \`\${loc}[\${idx}]\`));
    }
  } else if (nodeSchema.type === "object") {
    assert.ok(value && typeof value === "object" && !Array.isArray(value), \`\${loc}: expected object\`);
    for (const reqKey of nodeSchema.required ?? []) {
      assert.ok(reqKey in value, \`\${loc}: missing required key "\${reqKey}"\`);
    }
    if (nodeSchema.additionalProperties === false && nodeSchema.properties) {
      for (const k of Object.keys(value)) {
        assert.ok(k in nodeSchema.properties, \`\${loc}: unexpected key "\${k}"\`);
      }
    }
    for (const [propKey, propSchema] of Object.entries(nodeSchema.properties ?? {})) {
      if (propKey in value && value[propKey] !== undefined) {
        validateNode(value[propKey], propSchema, \`\${loc}.\${propKey}\`);
      }
    }
  }
}

validateNode(catalog, schema, "catalog");

// Validate individual advisory & class files across all year cohorts (advisories/YYYY/)
const advRootDir = path.join(ROOT, "advisories");
const clsDir = path.join(ROOT, "classes");
const advYearDirs = fs
  .readdirSync(advRootDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && /^\\d{4}$/.test(d.name))
  .map((d) => d.name)
  .sort();
const advJsonEntries = advYearDirs.flatMap((yr) =>
  fs
    .readdirSync(path.join(advRootDir, yr))
    .filter((f) => f.endsWith(".json"))
    .map((file) => ({ yr, file, dir: path.join(advRootDir, yr) })),
);
const clsJsonFiles = fs.readdirSync(clsDir).filter((f) => f.endsWith(".json"));

assert.equal(advJsonEntries.length, ${ACTIVE_LVE_ADVISORIES.length}, "Expected ${ACTIVE_LVE_ADVISORIES.length} active advisory JSON files");
assert.equal(clsJsonFiles.length, ${LVC_CLASSES.length}, "Expected ${LVC_CLASSES.length} class JSON files");

for (const { yr, file, dir } of advJsonEntries) {
  const rec = JSON.parse(fs.readFileSync(path.join(dir, file), "utf-8"));
  assert.ok(schema.$defs.LveRecord, "Missing schema.$defs.LveRecord");
  validateNode(rec, schema.$defs.LveRecord, \`advisories/\${yr}/\${file}\`);
  assert.equal(rec.id.split("-")[1], yr, \`Advisory \${rec.id} placed in wrong year folder \${yr}\`);
  const mdFile = file.replace(/\\.json$/, ".md");
  const mdPath = path.join(dir, mdFile);
  assert.ok(fs.existsSync(mdPath), \`Missing Markdown file \${mdFile}\`);
  const mdRaw = fs.readFileSync(mdPath, "utf-8");
  assert.ok(mdRaw.includes("\`\`\`mermaid\\nflowchart LR"), \`Missing Mermaid PoC diagram in \${mdFile}\`);
}

for (const file of clsJsonFiles) {
  const rec = JSON.parse(fs.readFileSync(path.join(clsDir, file), "utf-8"));
  assert.ok(schema.$defs.LvcRecord, "Missing schema.$defs.LvcRecord");
  validateNode(rec, schema.$defs.LvcRecord, \`classes/\${file}\`);
  const mdFile = file.replace(/\\.json$/, ".md");
  assert.ok(fs.existsSync(path.join(clsDir, mdFile)), \`Missing Markdown file \${mdFile}\`);
}

// Validate Markdown links, zero LVX prose leaks, and zero em-dashes in top docs
const advMdFiles = advYearDirs.flatMap((yr) =>
  fs
    .readdirSync(path.join(advRootDir, yr))
    .filter((f) => f.endsWith(".md"))
    .map((f) => path.join(advRootDir, yr, f)),
);
const mdFiles = [
  path.join(ROOT, "README.md"),
  path.join(ROOT, "CONTRIBUTING.md"),
  ...advMdFiles,
  ...fs.readdirSync(clsDir).filter((f) => f.endsWith(".md")).map((f) => path.join(clsDir, f)),
];

const linkRe = /\\[[^\\]]+\\]\\(([^)]+)\\)/g;
for (const mdPath of mdFiles) {
  const raw = fs.readFileSync(mdPath, "utf-8");
  const relName = path.relative(ROOT, mdPath);
  assert.ok(!/\\bLVX\\b/.test(raw), \`\${relName} contains LVX reference\`);
  if (relName === "README.md" || relName === "CONTRIBUTING.md") {
    assert.ok(!raw.includes("\\u2014"), \`\${relName} contains prose em-dash\`);
  }
  for (const match of raw.matchAll(linkRe)) {
    const target = match[1].split("#")[0];
    if (!target || target.startsWith("http://") || target.startsWith("https://") || target.startsWith("mailto:")) {
      continue;
    }
    const resolved = path.resolve(path.dirname(mdPath), target);
    assert.ok(fs.existsSync(resolved), \`Broken relative link in \${relName}: \${target}\`);
  }
}

console.log(
  \`LVE catalog validation passed: \${advJsonEntries.length} advisories (${ACTIVE_LVE_ADVISORIES.length}/${ACTIVE_LVE_ADVISORIES.length} with Mermaid visual PoCs across [\${advYearDirs.join(", ")}]), \${clsJsonFiles.length} classes, \${mdFiles.length} Markdown documents.\`,
);
`,
  );

  console.log("EXPORTED LVE REPO TO:", TARGET_DIR);
}

main();
