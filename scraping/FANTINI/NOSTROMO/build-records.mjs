// Converts what scrape.py and extract_pdfs.py collected (data/) into collection-format records (records/), the format
// scraping/schemas defines for every supplier. Nothing is added that the sources do not print: a spec nothing states is
// null and the record's `unknown` list says so. Run after scrape.py and extract_pdfs.py:
//
//     node scraping/FANTINI/NOSTROMO/build-records.mjs
//     node scraping/schemas/validate.mjs scraping/FANTINI/NOSTROMO/records
//
// File paths inside a record are relative to this folder (the one holding NOSTROMO.txt).
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, extname } from "node:path";
import { SCHEMA_VERSION } from "../../schemas/model.mjs";

const here = import.meta.dirname;
const readJson = (path) => JSON.parse(readFileSync(`${here}/${path}`, "utf8"));
const writeJson = (path, value) => {
  mkdirSync(`${here}/${path.slice(0, path.lastIndexOf("/"))}`, { recursive: true });
  writeFileSync(`${here}/${path}`, `${JSON.stringify(value, null, 2)}\n`, "utf8");
};

const BRAND = "fantini";
const COLLECTION = "fantini-nostromo";
const CATEGORY = "taps";
const SUB = "fantini";
const SITE = "https://www.fantini.it";
const SOURCE_LABEL = "Fantini Rubinetti, website";
const DRAWING_NOTE = "Which dimension each number names is not in the PDF's text layer; the leader lines in the drawing say";

const slugify = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const squash = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "");

/** The supplier's full-size path: Cloudinary resize and format segments removed. */
function fullImage(url) {
  const [head, tail] = url.split("/upload/");
  if (tail === undefined) return url;
  const kept = tail.split("/").filter((part) => !/^[a-z]{1,3}_[^/]*$/.test(part) && !/^v\d+$/.test(part));
  return `${head}/upload/${kept.join("/")}`;
}

// ---------------------------------------------------------------- downloaded and extracted files
const byUrl = (entries) => new Map(entries.filter((entry) => entry.status !== "failed").map((entry) => [entry.url, entry]));
const imageFiles = byUrl(readJson("data/images-manifest.json"));
const documentFiles = byUrl(readJson("data/documents-manifest.json"));
const seriesPdf = readJson("data/series-pdf.json");
const finishTable = new Map(seriesPdf.manual.finishes.map((finish) => [finish.code, finish]));

// The catalogue names an article by its model code (the article code without its two 2-digit prefixes: 5002E904WF is E904WF).
const catalogue = readJson("data/catalogue.json");
const modelCode = (art) => art.split("+").map((part) => part.slice(4)).join("+");
const catalogueEntries = new Map();
const catalogueVariants = new Map();
for (const entry of catalogue.articles) {
  for (const code of entry.codes) if (!catalogueEntries.has(code)) catalogueEntries.set(code, entry);
  for (const variant of entry.variants) catalogueVariants.set(variant.code, { ...variant, header: entry.codes.join(" / "), page: entry.page });
}

function image(url, role, caption) {
  const file = imageFiles.get(url);
  return {
    file: file?.path ?? null,
    url,
    role,
    caption: caption || null,
    alt: null,
    width: file?.width ?? null,
    height: file?.height ?? null,
    rights: "review",
  };
}

const DOWNLOAD_RULES = [
  [/^technical design$/i, "technical-drawing"],
  [/^assembly instructions/i, "assembly-instructions"],
  [/^product details$/i, "product-details"],
  [/spare parts/i, "spare-parts"],
  [/^cad 2d$/i, "cad-2d"],
  [/^cad 3d$/i, "cad-3d"],
  [/^catalogue$/i, "catalogue"],
  [/^technical manual$/i, "technical-manual"],
];

/** `extracted` maps a downloaded file's path to what extract_pdfs.py read from it (its text file and page count). */
function download(document, extracted) {
  const kind = DOWNLOAD_RULES.find(([pattern]) => pattern.test(document.label))?.[1] ?? "other";
  const file = documentFiles.get(document.url);
  const read = file ? extracted.get(file.path) : null;
  return {
    kind,
    label: document.label,
    type: extname(document.url).slice(1).toUpperCase(),
    url: document.url,
    file: file?.path ?? null,
    textFile: read?.textFile ?? null,
    pages: read?.pages ?? null,
    sizeBytes: file?.bytes ?? null,
    languages: [],
  };
}

function extractedFiles(pdf) {
  const entries = [pdf.datasheet, pdf.spareParts, ...pdf.assembly].filter(Boolean);
  return new Map(entries.map((entry) => [entry.file, { textFile: entry.textFile, pages: entry.pages }]));
}

// ---------------------------------------------------------------- specs from the printed bullets
const SPEC_RULES = [
  ["spoutProjection", /^spout projection\s+(.+)$/i, (match) => match[1]],
  ["flowRestrictor", /^flow restrictor\s+(.+)$/i, (match) => match[1]],
  ["handle", /handle/i, (_, bullet) => bullet],
  ["cartridge", /cartridge/i, (_, bullet) => bullet],
  ["waste", /waste/i, (_, bullet) => bullet],
  ["supply", /supply lines?/i, (_, bullet) => bullet],
  ["connections", /inlets?/i, (_, bullet) => bullet],
];
const SPEC_KEYS = ["mounting", "holes", "spoutProjection", "spoutHeight", "handle", "cartridge", "flowRestrictor", "waste", "supply", "material", "hoseLength", "connections"];

/** The page's bullets, then any bullet only the datasheet prints, each once. */
function mergedBullets(product, sheet) {
  const seen = new Set(product.specs.map(squash));
  const sheetOnly = (sheet?.bullets ?? []).filter((bullet) => !seen.has(squash(bullet)));
  return [...product.specs, ...sheetOnly];
}

/** Each rule takes the first bullet it matches, as printed; the bullets no rule takes stay in features. */
function specsFrom(product, bullets) {
  const specs = Object.fromEntries(SPEC_KEYS.map((key) => [key, null]));
  const used = new Set();
  for (const [key, pattern, value] of SPEC_RULES) {
    const index = bullets.findIndex((bullet, i) => !used.has(i) && pattern.test(bullet));
    if (index === -1) continue;
    used.add(index);
    specs[key] = value(bullets[index].match(pattern), bullets[index]);
  }
  const group = product.productGroup?.split(" - ");
  specs.mounting = group?.length > 1 ? group.at(-1) : null;
  specs.holes = product.title?.match(/^(\S+-hole)\b/i)?.[1] ?? null;
  return { specs, features: bullets.filter((_, i) => !used.has(i)) };
}

// ---------------------------------------------------------------- finishes, components, tables
/** The finish-bearing part of an article: the one whose codes carry a real finish code, not "00". */
function mainPart(sheet) {
  return sheet?.finishes.find((finish) => finish.finishCode !== "00")?.part ?? null;
}

function finishesOf(product, sheet) {
  const part = mainPart(sheet);
  return product.finishes.map((swatch) => {
    const hit = sheet?.finishes.find((finish) => finish.finishName === swatch.name && finish.part === part);
    const manual = hit ? finishTable.get(hit.finishCode) : null;
    return {
      id: slugify(swatch.name),
      name: swatch.name,
      code: hit?.articleCode ?? (swatch.name === product.finish ? product.art : null),
      optionCode: hit?.finishCode ?? null,
      baseMaterial: manual?.baseMaterial ?? null,
      ral: manual?.ral ?? null,
      appliesTo: null,
      family: null,
      swatchFile: imageFiles.get(fullImage(swatch.swatch))?.path ?? null,
      swatchUrl: fullImage(swatch.swatch),
      imageFile: null,
      status: "documented",
      note: null,
    };
  });
}

function componentsOf(product, sheet) {
  const codes = product.art.split("+");
  if (codes.length < 2) return [];
  return codes.map((code) => {
    const role = sheet?.partRoles.find((entry) => code.endsWith(entry.part))?.role ?? null;
    const printed = sheet?.finishes.find((finish) => finish.finishCode === "00" && code.endsWith(finish.part));
    return { code, role, note: printed ? `The datasheet prints this code as "${printed.articleCode}"` : null };
  });
}

function flowTable(sheet) {
  const rows = sheet?.flow?.rows ?? [];
  if (!rows.length) return null;
  return {
    columns: rows.map((row) => row.pressureBar),
    source: `Fantini product details sheet ${basename(sheet.file)}: pressure (bar) in the header, flow rate (l/min) in the row`,
    rows: [{ label: "Flow rate (l/min) at pressure (bar)", norm: null, values: rows.map((row) => row.flowRate) }],
  };
}

function drawingsOf(pdf) {
  const own = pdf.technicalDrawing?.values.length
    ? [{ source: "Technical design PDF", file: pdf.technicalDrawing.file, values: pdf.technicalDrawing.values, note: DRAWING_NOTE }]
    : [];
  const sheets = (pdf.datasheet?.drawings ?? []).map((drawing) => ({
    source: `Product details sheet, page ${drawing.page}`,
    file: pdf.datasheet.file,
    values: drawing.values,
    note: DRAWING_NOTE,
  }));
  return [...own, ...sheets];
}

const sparePartsOf = (pdf) =>
  (pdf.spareParts?.parts ?? []).map((part) => ({
    position: part.position,
    code: part.code,
    description: part.description,
    validity: part.validity,
    irregular: part.irregular,
    rawLines: part.rawLines,
  }));

/** A conflict between two sources goes in flags; here, the finish codes the catalogue lists against the datasheet's. */
function flagsOf(entry, record) {
  if (!entry?.finishCodes.length) return [];
  const sheet = [...new Set(record.finishes.map((finish) => finish.optionCode).filter(Boolean))].sort();
  const printed = [...entry.finishCodes].sort();
  return JSON.stringify(sheet) === JSON.stringify(printed)
    ? []
    : [`The catalogue (p. ${entry.page}) lists finish codes ${printed.join(", ")}; the datasheet lists ${sheet.join(", ")}`];
}

function unknownOf(product, record, entry, variant) {
  const missing = product.unknown.filter((note) => /^(Product title|Product group)/.test(note));
  const odd = record.spareParts.filter((part) => part.irregular).map((part) => part.position);
  const materials = new Set(record.finishes.map((finish) => finish.baseMaterial));
  return [
    ...missing,
    !record.printedDescription && "The article page, datasheet and catalogue print no description of the article",
    entry && !entry.descriptions && `The catalogue's description of this article (p. ${entry.page}) could not be split by language; its lines are in data/catalogue.json`,
    !entry && !variant && "The catalogue does not list this article",
    "Weight is not printed on the article's datasheet, spare-parts sheet or assembly instructions, nor in the series catalogue or technical manual",
    record.drawings.length ? DRAWING_NOTE : "The article's drawings carry no readable dimension numbers in their text layer",
    !record.technical && "The datasheet prints no pressure and flow-rate table",
    materials.size > 1 && "The base material depends on the finish: see finishes[].baseMaterial",
    !record.specs.spoutHeight && "Spout height is not printed as a named value",
    !record.specs.hoseLength && "Flexible hose length is not printed",
    !record.spareParts.length && "No spare-parts sheet is listed on the article's page",
    odd.length && `Spare-part rows ${odd.join(", ")} are printed in an irregular layout; their text is kept in rawLines`,
  ].filter(Boolean);
}

// ---------------------------------------------------------------- records
function productRecord(product, pdf) {
  const slug = `${COLLECTION}-${slugify(product.art)}`;
  const sheet = pdf.datasheet;
  const main = product.images[0] ? image(product.images[0].url, "product", null) : null;
  const { specs, features: bulletFeatures } = specsFrom(product, mergedBullets(product, sheet));
  const finishes = finishesOf(product, sheet).map((finish) => ({ ...finish, imageFile: finish.name === product.finish ? (main?.file ?? null) : null }));
  const bases = new Set(finishes.map((finish) => finish.baseMaterial).filter(Boolean));
  const extracted = extractedFiles(pdf);
  const model = modelCode(product.art);
  const entry = catalogueEntries.get(model);
  const variant = catalogueVariants.get(model);
  const catalogueSpecs = { ...specs, cartridge: specs.cartridge ?? entry?.cartridge?.split(" / ").at(-1) ?? null };
  const features = variant ? [...bulletFeatures, `${variant.code} - ${variant.note}`] : bulletFeatures;
  const aerator = sheet?.flowNote && !features.some((item) => squash(item) === squash(sheet.flowNote));
  const record = {
    schemaVersion: SCHEMA_VERSION,
    recordType: "product",
    id: slug,
    slug,
    status: "review",
    category: CATEGORY,
    sub: SUB,
    brand: BRAND,
    collection: COLLECTION,
    name: product.art,
    code: product.art,
    designer: product.design,
    type: { en: product.title ?? sheet?.title ?? null, el: null },
    summary: null,
    printedDescription: entry?.descriptions?.en ?? null,
    specs: { ...catalogueSpecs, material: bases.size === 1 ? [...bases][0] : null },
    features: aerator ? [...features, sheet.flowNote] : features,
    components: componentsOf(product, sheet),
    finishes,
    technical: flowTable(sheet),
    certifications: product.certifications.map((url) => ({
      name: null,
      file: imageFiles.get(fullImage(url))?.path ?? null,
      url: fullImage(url),
    })),
    spareParts: sparePartsOf(pdf),
    drawings: drawingsOf(pdf),
    related: [],
    images: main ? [main] : [],
    downloads: product.downloads.map((document) => download(document, extracted)),
    sources: [
      { label: SOURCE_LABEL, url: product.url, file: `raw/pages/${basename(product.url)}.html`, page: product.productGroup, retrieved: product.retrieved },
      ...[
        ["Fantini product details sheet (PDF)", sheet],
        ["Fantini spare-parts sheet (PDF)", pdf.spareParts],
      ]
        .filter(([, source]) => source)
        .map(([label, source]) => ({ label, url: null, file: source.file, page: null, retrieved: product.retrieved })),
      ...(entry || variant
        ? [{ label: "Fantini Nostromo catalogue (PDF)", url: null, file: catalogue.file, page: `p. ${(entry ?? variant).page}`, retrieved: catalogue.retrieved }]
        : []),
    ],
    flags: [],
    retrieved: product.retrieved,
  };
  return { ...record, flags: flagsOf(entry, record), unknown: unknownOf(product, record, entry, variant) };
}

const uniqueByUrl = (images) => [...new Map(images.map((entry) => [entry.url, entry])).values()];

function collectionRecord(series, products) {
  const pages = Object.values(series.series);
  const concept = series.series.concept;
  const designer = products[0]?.design ?? null;
  const swatches = new Map(products.flatMap((product) => product.finishes.map((finish) => [finish.name, finish.swatch])));
  const manualDocs = concept.documents.map((document) => {
    const pdf = document.label === "Technical manual" ? seriesPdf.manual : seriesPdf.catalogue;
    return download(document, new Map([[pdf.file, { textFile: pdf.textFile, pages: pdf.pages }]]));
  });
  return {
    schemaVersion: SCHEMA_VERSION,
    recordType: "collection",
    id: COLLECTION,
    slug: COLLECTION,
    status: "review",
    category: CATEGORY,
    sub: SUB,
    brand: BRAND,
    name: concept.title,
    designer,
    summary: null,
    printedIntro: concept.text.filter((block) => block.type === "p").map((block) => block.text),
    facts: seriesPdf.manual.notes,
    colours: seriesPdf.manual.finishes.map((finish) => ({
      id: slugify(finish.name),
      name: finish.name,
      code: null,
      optionCode: finish.code,
      baseMaterial: finish.baseMaterial,
      ral: finish.ral,
      appliesTo: null,
      family: null,
      swatchFile: swatches.has(finish.name) ? (imageFiles.get(fullImage(swatches.get(finish.name)))?.path ?? null) : null,
      swatchUrl: swatches.has(finish.name) ? fullImage(swatches.get(finish.name)) : null,
      imageFile: null,
      status: "documented",
      note: null,
    })),
    surfaces: [],
    formats: {},
    formatLegend: [],
    applications: [],
    thickness: [],
    formatGroups: [],
    technical: null,
    images: uniqueByUrl(
      pages.flatMap((page) =>
        page.images.map((entry) => {
          const role = entry.caption === designer ? "portrait" : /CATALOGO/.test(entry.url) ? "cover" : "editorial";
          return image(entry.url, role, entry.caption);
        }),
      ),
    ),
    downloads: manualDocs,
    sources: [
      ...pages.map((page) => ({
        label: SOURCE_LABEL,
        url: page.url,
        file: `raw/pages/${basename(page.url)}.html`,
        page: `Nostromo series: ${basename(page.url)}`,
        retrieved: series.retrieved,
      })),
      { label: "Fantini Nostromo technical manual (PDF)", url: null, file: seriesPdf.manual.file, page: "p. 3, technical information, base materials and finishing", retrieved: seriesPdf.retrieved },
    ],
    unknown: [
      "The series' /products tab returns HTTP 500 on the supplier's server, so the product list comes from the concept page and each article page's variants list",
      "Nostromo Small is a separate series on the supplier's site and is not part of this record",
      "The catalogue's and the manual's full text is saved (textFile) but only the manual's page 3 is parsed into facts and finishes",
    ],
    flags: [],
    retrieved: series.retrieved,
  };
}

function brandRecord(series, products) {
  const sheet = readJson(`data/pdf/${products[0].art.toLowerCase()}.json`).datasheet;
  const contact = sheet?.contact ?? null;
  return {
    schemaVersion: SCHEMA_VERSION,
    recordType: "brand",
    id: BRAND,
    slug: BRAND,
    status: "review",
    name: "Fantini",
    legal: contact?.split(" Pella")[0] ?? null,
    website: SITE,
    contact,
    summary: null,
    printedDescription: null,
    images: [],
    downloads: [],
    sources: [
      { label: SOURCE_LABEL, url: SITE, file: null, page: null, retrieved: series.retrieved },
      { label: "Fantini product details sheet (PDF), footer", url: null, file: sheet?.file ?? null, page: null, retrieved: series.retrieved },
    ],
    unknown: ["The brand description is not collected: only the Nostromo series was read"],
    flags: [],
    retrieved: series.retrieved,
  };
}

const series = readJson("data/series.json");
const products = readdirSync(`${here}/data/products`)
  .filter((name) => name.endsWith(".json"))
  .sort()
  .map((name) => readJson(`data/products/${name}`));

writeJson(`records/brand/${BRAND}.json`, brandRecord(series, products));
writeJson(`records/collection/${COLLECTION}.json`, collectionRecord(series, products));
for (const product of products) {
  const record = productRecord(product, readJson(`data/pdf/${product.art.toLowerCase()}.json`));
  writeJson(`records/product/${record.slug}.json`, record);
}
process.stdout.write(`1 brand, 1 collection, ${products.length} products\n`);
