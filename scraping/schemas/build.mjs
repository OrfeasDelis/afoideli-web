// Generates every collector-facing file from categories.json and model.mjs, so the schemas, the blank templates and the
// field guide cannot drift apart. Run after changing categories.json or model.mjs:
//
//     node scraping/schemas/build.mjs
//
// Writes generated/*.schema.json (JSON Schema 2020-12), templates/*.json (blank records), FIELDS.md, the two readable
// schema files that sit beside the supplier lists (FAUCETS SCHEMA.txt, KITCHENS SCHEMA.txt) and, since round 17, the
// owner's guide to the families, docs/family-schemas.md, which also reads the sidecars (data/site.json) to name the
// collections that prove each field.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { familySchemas } from "./family-schemas.ts";
import {
  CATEGORIES,
  DOWNLOAD_KINDS,
  MEDIA_ROLES,
  blankBrand,
  blankCollection,
  blankProduct,
  brandSchema,
  collectionSchema,
  jsonSchema,
  productSchema,
} from "./model.mjs";

const here = import.meta.dirname;
const root = `${here}/../..`;
const SUPPLIER_TEXT_FILES = {
  taps: `${root}/scraping/FANTINI/NOSTROMO/FAUCETS SCHEMA.txt`,
  kitchens: `${root}/scraping/SCAVOLINI/POETICA/KITCHENS SCHEMA.txt`,
};

function write(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content.endsWith("\n") ? content : `${content}\n`, "utf8");
}

const json = (value) => JSON.stringify(value, null, 2);

function writeSchemasAndTemplates() {
  write(`${here}/generated/brand.schema.json`, json(jsonSchema(brandSchema())));
  write(`${here}/generated/collection.schema.json`, json(jsonSchema(collectionSchema())));
  write(`${here}/templates/brand.json`, json(blankBrand()));
  write(`${here}/templates/collection.json`, json(blankCollection()));
  for (const category of CATEGORIES) {
    write(`${here}/generated/product.${category.id}.schema.json`, json(jsonSchema(productSchema(category))));
    write(`${here}/templates/product.${category.id}.json`, json(blankProduct(category)));
  }
}

const BASIS = {
  uploaded: "Grounded in records already on the site or scraped from a supplier",
  proposed: "Proposed from the category: no supplier data yet, so a first real record should confirm or change these fields",
};

function specTable(category) {
  const rows = category.specs.map((f) => `| \`${f.key}\` | ${f.en} | ${f.el} | ${f.list ? "list" : "text"} | ${f.hint} |`);
  return ["| Key | English label | Greek label | Value | As printed |", "|---|---|---|---|---|", ...rows].join("\n");
}

function categorySection(category) {
  const extras = [
    category.formats && "`formats` (size rows with a code per finish)",
    category.technical && "`technical` (norm table)",
    category.scope && "`scope` (what is included, sold separately, shown)",
  ].filter(Boolean);
  return [
    `### ${category.label.en} (\`${category.id}\`)`,
    "",
    `**Basis:** ${BASIS[category.basis]}.`,
    "",
    ...category.evidence.map((line) => `- ${line}`),
    "",
    extras.length ? `Also uses: ${extras.join(", ")}.` : "No formats, technical table or scope.",
    "",
    specTable(category),
    "",
  ].join("\n");
}

const COMMON_FIELDS = [
  "| Field | Rule |",
  "|---|---|",
  "| `schemaVersion` | `1` |",
  "| `recordType` | `product`, `collection` or `brand` |",
  "| `id`, `slug` | Equal. Lowercase letters and digits in hyphen groups: `<brand>-<collection>-<code>` for a product. A code with `+` or `/` becomes hyphens; the printed code stays in `code` |",
  "| `status` | `review` once collected, `placeholder` for copy that is not a fact. Never `published`: the site decides that |",
  "| `category`, `sub` | A category id from `content/taxonomy/categories.json`; `sub` is one of its sub ids or `null` |",
  "| `brand`, `collection` | Ids of the brand and collection records; `collection` is `null` for a product that belongs to none |",
  "| `name`, `code` | As the manufacturer writes them. `code` is the printed article code |",
  "| `type`, `summary` | `{ en, el }`. `en` as printed; `el` stays `null` until translated; the site's Greek is written in the sidecar (`data/site.json`), never guessed |",
  "| `printedDescription` | The supplier's own description, verbatim |",
  "| `specs` | The category's fields below. Always present, `null` when the source is silent, never omitted |",
  "| `features` | Printed statements that no spec field takes, verbatim, one per entry |",
  "| `components` | Parts of a composed article, each with its printed code and role |",
  "| `finishes` | One entry per finish or colour the source lists: `id`, printed `name`, `code` (the article code in this finish), `optionCode` (the supplier's code for the finish itself), `baseMaterial`, `ral`, `swatchFile`, `imageFile` and a `status`: `documented` (a source lists this exact option), `unavailable` (the source says it does not exist) or `unknown` |",
  "| `technical` | Categories that carry a norm or measurement table (taps: pressure and flow rate): `columns`, `source`, `rows` |",
  "| `spareParts` | One entry per row of the supplier's spare-parts sheet: position, code, description in the sheet's three languages, validity note. `irregular` rows keep their `rawLines` |",
  "| `drawings` | Numbers and labels printed in a technical drawing, in reading order. The text layer does not say which dimension each one is, so none is named |",
  `| \`images\` | \`file\` (path inside the supplier folder), \`url\`, \`role\` (${MEDIA_ROLES.join(", ")}), printed \`caption\`, pixel size, \`rights\`. Rights are \`review\` until the supplier or client clears them |`,
  `| \`downloads\` | \`kind\` (${DOWNLOAD_KINDS.join(", ")}), printed \`label\`, \`type\` (PDF, DWG, DXF, 3DS, ZIP), \`url\`, local \`file\` or \`null\`, \`textFile\` (its extracted text), \`pages\`, \`sizeBytes\`, \`languages\` |`,
  "| `sources` | At least one: `label`, `url`, `file`, `page`, `retrieved` (`YYYY-MM-DD`) |",
  "| `unknown` | One sentence for each fact the sources do not state |",
  "| `flags` | A conflict inside or between sources. A flagged record is not published until it is resolved |",
  "| `retrieved` | The date the data was collected, `YYYY-MM-DD` |",
].join("\n");

const SITE_MAPPING = [
  "| Collected field | Site record field |",
  "|---|---|",
  "| `specs.<key>` | `keyFacts` row: label `{ el, en }` from the table, value as printed |",
  "| `finishes[]` | `finishes` (`ProductOption`): `id`, `name`, `swatch` as a `/media/...` path, `status`, `note`, `image` as the index in the gallery |",
  "| `images[]` (not swatch or certification) | `gallery` (`ImageRef`) with `alt` and `caption` in both languages and `rights` |",
  "| `downloads[]` | `downloads`: `label`, `type`, `status: request`, `file: null` until the file's rights are cleared |",
  "| `formats`, `technical`, `scope` | the same-named site fields |",
  "| `components`, `features` | `features`, or `scope.included` when the source says a part is included |",
  "| `sources`, `unknown`, `flags` | unchanged |",
].join("\n");

function fieldGuide() {
  return [
    "# Collection schemas: field guide",
    "",
    "Generated by `node scraping/schemas/build.mjs` from `categories.json` and `model.mjs`. Do not edit by hand.",
    "",
    "One record per file. Three record types, as on the site: a **brand**, a **collection** (a series or programme) and a",
    "**product** (one article or model). The product record differs by category only in its `specs` block and in whether it",
    "carries `formats`, `technical` and `scope`.",
    "",
    "## Rules for every value",
    "",
    "- Supplier values are stored exactly as printed: units, decimal commas, capitals and typos included. Never round, convert, translate or tidy.",
    "- A fact the source does not state is `null` (or an empty list) and gets a sentence in `unknown`. Never a plausible value.",
    "- A fact that two sources state differently goes in `flags`, and the record is not published until it is resolved.",
    "- No prices, stock, delivery times, ratings or claims the supplier does not make.",
    "",
    "## Fields in every record",
    "",
    COMMON_FIELDS,
    "",
    "## How a collected record becomes a site record",
    "",
    SITE_MAPPING,
    "",
    "## Categories",
    "",
    ...CATEGORIES.map(categorySection),
  ].join("\n");
}

function categoryText(category) {
  return [
    `${category.label.en.toUpperCase()} SCHEMA (${category.id})`,
    `Basis: ${BASIS[category.basis]}.`,
    "",
    "Record: scraping/schemas/templates/product." + `${category.id}.json (copy it, one file per article)`,
    "Check:  node scraping/schemas/validate.mjs <record.json>",
    "Fields: scraping/schemas/FIELDS.md",
    "",
    "specs (each value as the supplier prints it, null if the source is silent):",
    ...category.specs.map((f) => `  ${f.key.padEnd(18)} ${f.en} / ${f.el}${f.list ? "  [list]" : ""}\n  ${"".padEnd(18)} ${f.hint}`),
    "",
    "Also in every product record: finishes, images, downloads, certifications, components, features, sources, unknown, flags.",
    category.formats ? "Also: formats (size rows with a code per finish)." : "",
    category.technical ? "Also: technical (norm table)." : "",
    category.scope ? "Also: scope (included, separate, shown)." : "",
    "",
    "Generated by scraping/schemas/build.mjs. Edit categories.json, not this file.",
  ]
    .filter((line, index, all) => line !== "" || all[index - 1] !== "")
    .join("\n");
}

/**
 * Every digested sidecar of the supplier folders: scraping/<BRAND>/<COLLECTION>/data/site.json, or each
 * data/site.<name>.json of a folder that holds several collections (Decor Walther), in folder order; a sidecar whose
 * collection has no record in content/collections yet (written, not digested) is not listed.
 */
function sidecars() {
  const scraping = `${root}/scraping`;
  const folders = readdirSync(scraping, { withFileTypes: true }).filter((entry) => entry.isDirectory() && entry.name !== "schemas");
  return folders.flatMap((brand) =>
    readdirSync(`${scraping}/${brand.name}`, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .flatMap((collection) => {
        const data = `${scraping}/${brand.name}/${collection.name}/data`;
        if (!existsSync(data)) return [];
        return readdirSync(data)
          .filter((name) => /^site(\.[a-z0-9-]+)?\.json$/.test(name))
          .sort()
          .map((name) => `${data}/${name}`);
      })
      .sort()
      .map((file) => JSON.parse(readFileSync(file, "utf8")))
      .filter((sidecar) => existsSync(`${root}/content/collections/${sidecar.slug}.json`)),
  );
}

writeSchemasAndTemplates();
write(`${here}/FIELDS.md`, fieldGuide());
write(`${root}/docs/family-schemas.md`, familySchemas(CATEGORIES, sidecars()));
for (const [id, path] of Object.entries(SUPPLIER_TEXT_FILES)) {
  write(path, categoryText(CATEGORIES.find((category) => category.id === id)));
}
process.stdout.write(
  `${CATEGORIES.length + 2} schemas, ${CATEGORIES.length + 2} templates, FIELDS.md, ${Object.keys(SUPPLIER_TEXT_FILES).length} supplier schema files, docs/family-schemas.md\n`,
);
