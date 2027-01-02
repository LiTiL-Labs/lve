import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const schema = JSON.parse(
  fs.readFileSync(path.join(ROOT, "schema/v1.1/catalog.schema.json"), "utf-8"),
);
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "catalog.json"), "utf-8"));

function resolveRef(ref) {
  assert.ok(ref.startsWith("#/$defs/"), `Unsupported $ref: ${ref}`);
  const key = ref.slice("#/$defs/".length);
  const target = schema.$defs?.[key];
  assert.ok(target, `Missing $defs.${key}`);
  return target;
}

function validateNode(value, nodeSchema, loc) {
  if (!nodeSchema || typeof nodeSchema !== "object") return;
  if (nodeSchema.$ref) {
    validateNode(value, resolveRef(nodeSchema.$ref), loc);
  }
  if (nodeSchema.const !== undefined) {
    assert.deepEqual(value, nodeSchema.const, `${loc}: expected const ${JSON.stringify(nodeSchema.const)}`);
  }
  if (nodeSchema.enum) {
    assert.ok(nodeSchema.enum.includes(value), `${loc}: ${JSON.stringify(value)} not in enum`);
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
    assert.equal(matches.length, 1, `${loc}: expected 1 oneOf branch, matched ${matches.length}`);
    return;
  }
  if (nodeSchema.type === "string") {
    assert.equal(typeof value, "string", `${loc}: expected string`);
    if (nodeSchema.minLength !== undefined) assert.ok(value.length >= nodeSchema.minLength, `${loc}: minLength`);
    if (nodeSchema.pattern) assert.ok(new RegExp(nodeSchema.pattern).test(value), `${loc}: pattern mismatch`);
  } else if (nodeSchema.type === "integer" || nodeSchema.type === "number") {
    assert.equal(typeof value, "number", `${loc}: expected number`);
    if (nodeSchema.type === "integer") assert.ok(Number.isInteger(value), `${loc}: expected integer`);
    if (nodeSchema.minimum !== undefined) assert.ok(value >= nodeSchema.minimum, `${loc}: minimum`);
    if (nodeSchema.maximum !== undefined) assert.ok(value <= nodeSchema.maximum, `${loc}: maximum`);
  } else if (nodeSchema.type === "boolean") {
    assert.equal(typeof value, "boolean", `${loc}: expected boolean`);
  } else if (nodeSchema.type === "array") {
    assert.ok(Array.isArray(value), `${loc}: expected array`);
    if (nodeSchema.minItems !== undefined) assert.ok(value.length >= nodeSchema.minItems, `${loc}: minItems`);
    if (nodeSchema.maxItems !== undefined) assert.ok(value.length <= nodeSchema.maxItems, `${loc}: maxItems`);
    if (nodeSchema.items) {
      value.forEach((item, idx) => validateNode(item, nodeSchema.items, `${loc}[${idx}]`));
    }
  } else if (nodeSchema.type === "object") {
    assert.ok(value && typeof value === "object" && !Array.isArray(value), `${loc}: expected object`);
    for (const reqKey of nodeSchema.required ?? []) {
      assert.ok(reqKey in value, `${loc}: missing required key "${reqKey}"`);
    }
    if (nodeSchema.additionalProperties === false && nodeSchema.properties) {
      for (const k of Object.keys(value)) {
        assert.ok(k in nodeSchema.properties, `${loc}: unexpected key "${k}"`);
      }
    }
    for (const [propKey, propSchema] of Object.entries(nodeSchema.properties ?? {})) {
      if (propKey in value && value[propKey] !== undefined) {
        validateNode(value[propKey], propSchema, `${loc}.${propKey}`);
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
  .filter((d) => d.isDirectory() && /^\d{4}$/.test(d.name))
  .map((d) => d.name)
  .sort();
const advJsonEntries = advYearDirs.flatMap((yr) =>
  fs
    .readdirSync(path.join(advRootDir, yr))
    .filter((f) => f.endsWith(".json"))
    .map((file) => ({ yr, file, dir: path.join(advRootDir, yr) })),
);
const clsJsonFiles = fs.readdirSync(clsDir).filter((f) => f.endsWith(".json"));

assert.equal(advJsonEntries.length, 250, "Expected 250 active advisory JSON files");
assert.equal(clsJsonFiles.length, 67, "Expected 67 class JSON files");

for (const { yr, file, dir } of advJsonEntries) {
  const rec = JSON.parse(fs.readFileSync(path.join(dir, file), "utf-8"));
  assert.ok(schema.$defs.LveRecord, "Missing schema.$defs.LveRecord");
  validateNode(rec, schema.$defs.LveRecord, `advisories/${yr}/${file}`);
  assert.equal(rec.id.split("-")[1], yr, `Advisory ${rec.id} placed in wrong year folder ${yr}`);
  const mdFile = file.replace(/\.json$/, ".md");
  const mdPath = path.join(dir, mdFile);
  assert.ok(fs.existsSync(mdPath), `Missing Markdown file ${mdFile}`);
  const mdRaw = fs.readFileSync(mdPath, "utf-8");
  assert.ok(mdRaw.includes("```mermaid\nflowchart LR"), `Missing Mermaid PoC diagram in ${mdFile}`);
}

for (const file of clsJsonFiles) {
  const rec = JSON.parse(fs.readFileSync(path.join(clsDir, file), "utf-8"));
  assert.ok(schema.$defs.LvcRecord, "Missing schema.$defs.LvcRecord");
  validateNode(rec, schema.$defs.LvcRecord, `classes/${file}`);
  const mdFile = file.replace(/\.json$/, ".md");
  assert.ok(fs.existsSync(path.join(clsDir, mdFile)), `Missing Markdown file ${mdFile}`);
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

const linkRe = /\[[^\]]+\]\(([^)]+)\)/g;
for (const mdPath of mdFiles) {
  const raw = fs.readFileSync(mdPath, "utf-8");
  const relName = path.relative(ROOT, mdPath);
  assert.ok(!/\bLVX\b/.test(raw), `${relName} contains LVX reference`);
  if (relName === "README.md" || relName === "CONTRIBUTING.md") {
    assert.ok(!raw.includes("\u2014"), `${relName} contains prose em-dash`);
  }
  for (const match of raw.matchAll(linkRe)) {
    const target = match[1].split("#")[0];
    if (!target || target.startsWith("http://") || target.startsWith("https://") || target.startsWith("mailto:")) {
      continue;
    }
    const resolved = path.resolve(path.dirname(mdPath), target);
    assert.ok(fs.existsSync(resolved), `Broken relative link in ${relName}: ${target}`);
  }
}

console.log(
  `LVE catalog validation passed: ${advJsonEntries.length} advisories (250/250 with Mermaid visual PoCs across [${advYearDirs.join(", ")}]), ${clsJsonFiles.length} classes, ${mdFiles.length} Markdown documents.`,
);
