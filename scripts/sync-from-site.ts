import * as fs from "node:fs";
import * as path from "node:path";
import {
  ACTIVE_LVE_ADVISORIES,
  buildRegistryIndex,
  getAdvisoriesForClass,
  getReceiptsForAdvisory,
  LVC_CLASSES,
  toCatalogJson,
  toLvcJsonRecord,
  toLveJsonRecord,
} from "../../litil-labs-site--lve-registry/app/lve/catalog";
import {
  CHECK_COPY,
  CLASS_PATTERN_SUMMARIES,
  getExploitBrief,
  PLAIN_CLASS_REMEDIATION,
  PLAIN_DOMAIN_LABELS,
  stripClassPinRevision,
} from "../../litil-labs-site--lve-registry/app/lve/exploit-briefs";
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
      return `| [\`${adv.id}\`](advisories/${year}/${adv.id}.md) | **${adv.title}** ${adv.historicalTag} | ${areas} | ${classes} | ${adv.severity} | ${adv.statusLabel} |`;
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

  return `# LVE™: Legal Vulnerabilities & Exploits™

**Legal Vulnerabilities & Exploits (LVE)** is a public catalog of real loopholes in contracts and statutes, showing how each was used, where similar language appears, and how later drafters closed it.

Live web catalog and browser-local clause scanner: **https://litil.ai/lve** (` + "`lve.litil.ai`" + `)

---

## Why LVE exists

Contracts, corporate charters, regulations, and statutes are written rules that govern money and control: who owns an asset, who gets paid first, who can block a board decision, and what a business owes in tax. The answer rarely sits in one sentence. It can turn on a defined term fifty pages earlier, a carve-out in another article, an amendment added years later, or how different courts and agencies read the same ordinary words.

Like any complex system, laws and contracts contain gaps, technicalities, and gray areas. When the stakes are high enough, creative counsel combine valid provisions to reach outcomes the drafters never anticipated and the other side assumed were off-limits. In 2016, [J.Crew](advisories/2026/LVE-2026-0006.md) paired two investment baskets in its credit agreement to move $250 million of pledged trademarks out of its lenders' collateral pool without a vote. For two decades, multinationals linked Irish residency rules, Dutch treaties, and U.S. tax elections in the [Double Irish](advisories/2026/LVE-2026-0021.md) to route billions in overseas profits to Bermuda untaxed.

Knowledge of these loopholes usually stays scattered across court dockets, client alerts, and deal war stories, while standard market forms keep repeating wording that has already failed elsewhere. **LVE** assigns each one a permanent ID in a single public catalog so lawyers can cite it by number, compare precedents, and check drafts for the same exposure.

---

## Repository layout

- [\`advisories/2026/\`](advisories/2026): Individual case and statutory loophole briefs in Markdown (\`.md\`) and structured JSON (\`.json\`).
- [\`classes/\`](classes): Recurring loophole categories (\`LVC\`) with cumulative \`L1\`, \`L2\`, and \`L3\` mitigation criteria in Markdown and JSON.
- [\`catalog.json\`](catalog.json): Complete machine-readable catalog export.
- [\`schema/v1.1/catalog.schema.json\`](schema/v1.1/catalog.schema.json): JSON Schema Draft 2020-12 specification.
- [\`CONTRIBUTING.md\`](CONTRIBUTING.md): Guidelines for submitting a new contract or statutory loophole with primary sources.

---

## Published advisories (\`LVE\`)

Each \`LVE\` entry covers a specific deal, court dispute, or statute: the operative text, the step-by-step mechanics, who lost protection, and what happened afterward.

| ID | Case / Loophole | Area | Category | Severity | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
${advRows}

---

## Recurring loophole categories (\`LVC\`)

Each \`LVC\` category groups transactions or laws built on the same drafting gap, so you can compare variations across matters and see how market clauses or statutory amendments close it.

| Class | Category | Area | Advisories |
| :--- | :--- | :--- | :--- |
${clsRows}

---

## How to read an entry

- **ID numbers (\`LVE-2026-0006\`):** \`2026\` is the year the entry was added to the catalog. The year of the deal or ruling appears in the historical tag, such as *(J.Crew, 2016)*.
- **Severity (\`Critical\`, \`High\`, \`Moderate\`):** Rates the practical harm if the loophole is used, from stripping a core right, asset, or deal down to adding procedural delay or cost.
- **Status (\`Open\`, \`Partly closed\`, \`Closed\`, \`Rejected in court\`):** Whether the loophole still works. Because a court decision binds only the parties before it, identical wording in other unamended agreements often remains open.
- **Mitigation tiers (\`L1\`, \`L2\`, \`L3\`):** Category pages organize protective language into three cumulative levels: \`L1\` blocks the direct move, \`L2\` closes indirect multi-step workarounds, and \`L3\` locks the rule against majority amendment or conflicting guidance.

---

## License, trademarks, and disclaimer

**LVE™** and **Legal Vulnerabilities & Exploits™** are service marks of Litil Labs, Inc. for online legal vulnerability research and classification services and online contract and ordinance vulnerability screening software.

Published advisories, category definitions, and JSON data in this repository are licensed under [Creative Commons Attribution 4.0 International (CC BY 4.0)](LICENSE) with attribution to \`lve.litil.ai\` (Litil Labs, Inc.). All entries examine public legal instruments, court filings, and enacted laws for research and educational reference and do not constitute legal advice.
`;
}

function buildAdvisoryMarkdown(adv: (typeof ACTIVE_LVE_ADVISORIES)[number]): string {
  const brief = getExploitBrief(adv);
  const areas = adv.domains.map((d) => PLAIN_DOMAIN_LABELS[d]).join(", ");
  const classLinks = adv.classPins
    .map((pin) => {
      const id = stripClassPinRevision(pin);
      const plain = PLAIN_CLASS_REMEDIATION[pin]?.plainClassName ?? id;
      return `[\`${id}\`](../../classes/${id}.md) (${plain})`;
    })
    .join("; ");

  const primaryExcerpt = adv.excerpts[0];
  const excerptBlock = primaryExcerpt
    ? `\n### ${brief.cleanClauseLabel} in plain English\n\n> ${deDashProse(brief.plainClauseTranslation)}\n\n<details>\n<summary>Read exact wording from the document (${primaryExcerpt.locator})</summary>\n\n> ${primaryExcerpt.text.split("\n").join("\n> ")}\n\n</details>\n`
    : "";

  const stepsBlock =
    brief.plainSteps && brief.plainSteps.length > 0
      ? `\n### Step-by-step sequence\n\n${brief.plainSteps
          .map(
            (s, idx) =>
              `${idx + 1}. **${deDashProse(s.title)}:** ${deDashProse(s.detail)} *(${deDashProse(s.foot)})*`,
          )
          .join("\n")}\n`
      : "";

  const childReceipts = getReceiptsForAdvisory(adv.id);
  const testedBlock =
    childReceipts.length > 0
      ? `\n### Tested jurisdictions (${childReceipts.length})\n\n| Jurisdiction | Status | Summary | Reviewed |\n| :--- | :--- | :--- | :--- |\n${[
          ...childReceipts,
        ]
          .sort((a, b) => b.scopeOfClaim.asOfDate.localeCompare(a.scopeOfClaim.asOfDate))
          .map((r) => {
            const plain = CHECK_COPY[r.id];
            return `| **${deDashProse(plain?.title ?? r.subject.jurisdiction)}** | \`${r.result}\` | ${deDashProse(scrubLvxProse(plain?.summary ?? r.conclusion))} | ${r.scopeOfClaim.asOfDate} |`;
          })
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

  return `# ${adv.id}: ${brief.plainTitle}

| Field | Value |
| :--- | :--- |
| **ID** | \`${adv.id}\` ${adv.historicalTag} |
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
${stepsBlock}${testedBlock}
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
  if (fs.existsSync(TARGET_DIR)) {
    for (const entry of fs.readdirSync(TARGET_DIR)) {
      if (entry === ".git") continue;
      fs.rmSync(path.join(TARGET_DIR, entry), { recursive: true, force: true });
    }
  } else {
    ensureDir(TARGET_DIR);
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

  // 5. LICENSE (CC BY 4.0 + explicit trademark reservation)
  writeText(
    "LICENSE",
    `Creative Commons Attribution 4.0 International (CC BY 4.0)
Copyright (c) 2026 Litil Labs, Inc.

Published advisories, loophole category definitions, and JSON catalog files in this
repository are licensed under the Creative Commons Attribution 4.0 International
License. To view a copy of this license, visit:
https://creativecommons.org/licenses/by/4.0/

Attribution Requirement:
Any redistribution, adaptation, derivative work, or automated ingestion of records
from this catalog must credit "LVE™ Registry by Litil Labs (https://lve.litil.ai)"
and indicate if changes were made.

Trademark Reservation:
CC BY 4.0 does not grant any trademark or service-mark license. "LVE™",
"Legal Vulnerabilities & Exploits™", and "Litil Labs™" are trademarks and service
marks of Litil Labs, Inc. for online legal vulnerability research and classification
services and online contract and ordinance vulnerability screening software.

No Legal Advice:
All records in this repository examine public legal instruments, court filings, and
enacted statutes for research and reference only and do not constitute legal advice.
`,
  );

  // 6. CONTRIBUTING.md
  writeText(
    "CONTRIBUTING.md",
    `# Contributing to LVE™

LVE catalogs real loopholes in contracts, corporate charters, regulations, and statutes using primary public records.

## What qualifies for an LVE entry

An entry must rest on verifiable public documents rather than speculation or confidential deal material:

1. **Primary public text:** Cite the exact credit agreement, indenture, merger agreement, corporate charter, judicial opinion, SEC exhibit, enacted statute, or municipal code section. Never submit confidential, privileged, or non-public client material.
2. **Concrete mechanics:** Explain plainly what protection one side relied on, which clauses or statutory provisions were combined, and what changed as a result.
3. **Accurate status:** State whether a court upheld or rejected the reading, whether a legislature amended the statute, or whether identical wording remains open in unamended contracts or local codes.
4. **Scope and non-legal-advice boundary:** List the exact documents and cutoff dates reviewed and describe historical market or legislative responses rather than offering legal advice.

## How to submit a loophole

Open an issue using the **Submit a Legal Loophole** form in \`.github/ISSUE_TEMPLATE/submit-loophole.yml\`, or open a pull request adding or updating a draft record and run:

\`\`\`bash
node scripts/validate.mjs
\`\`\`
`,
  );

  // 7. GitHub Issue Template
  writeText(
    ".github/ISSUE_TEMPLATE/submit-loophole.yml",
    `name: Submit a Legal Loophole
description: Propose a documented contract, charter, tax, or statutory loophole backed by public filings or court rulings.
title: "[Candidate LVE]: "
labels: ["candidate-lve"]
body:
  - type: markdown
    attributes:
      value: |
        **Public records only.** Cite publicly filed agreements (SEC EDGAR, court dockets), judicial opinions, or enacted laws. Do not paste confidential or privileged client documents.
  - type: input
    id: common_name
    attributes:
      label: Common practitioner name
      description: How lawyers refer to the case, deal, or loophole in practice.
      placeholder: "e.g., The J.Crew Trapdoor, The Serta Uptier, The Moelis Stockholder Veto"
    validations:
      required: true
  - type: dropdown
    id: area
    attributes:
      label: Practice area
      options:
        - Loans & Bonds
        - Mergers & Buyouts
        - Board & Founder Control
        - Taxes & Housing Laws
        - Other (specify below)
    validations:
      required: true
  - type: input
    id: instrument_and_law
    attributes:
      label: Instrument or statute & governing law
      placeholder: "e.g., 2016 First-Lien Credit Agreement (New York) or DGCL Section 141(a) (Delaware)"
    validations:
      required: true
  - type: textarea
    id: loophole_mechanics
    attributes:
      label: How the loophole worked
      description: Explain in plain English what protection was expected, which provisions were combined, and what outcome followed.
    validations:
      required: true
  - type: textarea
    id: primary_sources
    attributes:
      label: Primary public sources
      description: Links or docket citations to the public filing, judicial opinion, or enacted code.
    validations:
      required: true
  - type: textarea
    id: status_and_mitigation
    attributes:
      label: Current status & market or legislative response
      description: Was it upheld, struck down, or amended by statute, and how have later drafters addressed it?
    validations:
      required: false
`,
  );

  // 8. Zero-dependency Node validator + GitHub Actions workflow + package.json + .gitignore
  writeText(
    "package.json",
    JSON.stringify(
      {
        name: "@litil-labs/lve",
        version: "1.1.0",
        private: true,
        description: "LVE™ (Legal Vulnerabilities & Exploits™) catalog and JSON Schema by Litil Labs",
        license: "CC-BY-4.0",
        scripts: {
          validate: "node scripts/validate.mjs",
        },
      },
      null,
      2,
    ) + "\n",
  );

  writeText(".gitignore", "node_modules/\n.DS_Store\n");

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
  } else if (nodeSchema.type === "integer") {
    assert.ok(Number.isInteger(value), \`\${loc}: expected integer\`);
    if (nodeSchema.minimum !== undefined) assert.ok(value >= nodeSchema.minimum, \`\${loc}: minimum\`);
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

// Validate individual advisory & class files
const advDir = path.join(ROOT, "advisories/2026");
const clsDir = path.join(ROOT, "classes");
const advJsonFiles = fs.readdirSync(advDir).filter((f) => f.endsWith(".json"));
const clsJsonFiles = fs.readdirSync(clsDir).filter((f) => f.endsWith(".json"));

assert.equal(advJsonFiles.length, 18, "Expected 18 active advisory JSON files");
assert.equal(clsJsonFiles.length, 18, "Expected 18 class JSON files");

for (const file of advJsonFiles) {
  const rec = JSON.parse(fs.readFileSync(path.join(advDir, file), "utf-8"));
  validateNode(rec, schema.$defs.lveAdvisory, \`advisories/2026/\${file}\`);
  const mdFile = file.replace(/\\.json$/, ".md");
  assert.ok(fs.existsSync(path.join(advDir, mdFile)), \`Missing Markdown file \${mdFile}\`);
}

for (const file of clsJsonFiles) {
  const rec = JSON.parse(fs.readFileSync(path.join(clsDir, file), "utf-8"));
  validateNode(rec, schema.$defs.lvcClass, \`classes/\${file}\`);
  const mdFile = file.replace(/\\.json$/, ".md");
  assert.ok(fs.existsSync(path.join(clsDir, mdFile)), \`Missing Markdown file \${mdFile}\`);
}

// Validate Markdown links, zero LVX prose leaks, and zero em-dashes in top docs
const mdFiles = [
  path.join(ROOT, "README.md"),
  path.join(ROOT, "CONTRIBUTING.md"),
  ...fs.readdirSync(advDir).filter((f) => f.endsWith(".md")).map((f) => path.join(advDir, f)),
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
  \`LVE catalog validation passed: \${advJsonFiles.length} advisories, \${clsJsonFiles.length} classes, \${mdFiles.length} Markdown documents.\`,
);
`,
  );

  writeText(
    ".github/workflows/validate.yml",
    `name: Validate LVE Catalog

on:
  push:
    branches: [main]
  pull_request:

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
      - run: node scripts/validate.mjs
`,
  );

  console.log("EXPORTED LVE REPO TO:", TARGET_DIR);
}

main();
