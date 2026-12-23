# Contributing to LVE™

LVE is a public registry of how parties exploit contracts, corporate charters, and statutes, grounded strictly in primary public records.

## What qualifies for an LVE entry

An entry must rest on verifiable public documents rather than speculation or confidential deal material:

1. **Primary public text:** Cite the exact credit agreement, indenture, merger agreement, corporate charter, judicial opinion, SEC exhibit, enacted statute, or municipal code section. Never submit confidential, privileged, or non-public client material.
2. **Concrete mechanics:** Explain plainly what protection one side relied on, which clauses or statutory provisions were combined, and what changed as a result.
3. **Accurate status:** State whether a court upheld or rejected the reading, whether a legislature amended the statute, or whether identical wording remains open in unamended contracts or local codes.
4. **Scope and non-legal-advice boundary:** List the exact documents and cutoff dates reviewed and describe historical market or legislative responses rather than offering legal advice.

## How to submit an LVE

- Submit directly on the web at **https://litil.ai/lve/submit** (\`lve.litil.ai/submit\`), or
- Open an issue using the **Submit a Legal Loophole** form in \`.github/ISSUE_TEMPLATE/submit-loophole.yml\`, or
- Open a pull request adding or updating a draft record and run:

\`\`\`bash
node scripts/validate.mjs
\`\`\`
