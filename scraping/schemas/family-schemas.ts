// The owner's guide to the product families (round 17), docs/family-schemas.md: for each family, what the collector
// writes, the site record field the digest puts it in, the page section that shows it, whether it is required, the
// collections that prove each field and what is still open. Pure: build.mjs passes the families (categories.json) and the
// sidecars it finds (scraping/<BRAND>/<COLLECTION>/data/site.json) and writes the file.

export interface FamilyField {
  readonly key: string;
  readonly en: string;
  readonly el: string;
  readonly hint: string;
}

export interface Family {
  readonly id: string;
  readonly label: { readonly el: string; readonly en: string };
  readonly basis: "uploaded" | "proposed";
  readonly evidence: readonly string[];
  readonly formats: boolean;
  readonly technical: boolean;
  readonly scope: boolean;
  readonly specs: readonly FamilyField[];
}

/** What a sidecar says that this guide reads: its collection, its family and where its printed labels go. */
export interface Sidecar {
  readonly slug: string;
  readonly category: string;
  readonly products?: {
    readonly specs?: Readonly<Record<string, { readonly key: string; readonly label?: { readonly el: string; readonly en: string } } | { readonly leaveOut: string }>>;
  };
}

/** For each family, each field's proving collections: those whose sidecar maps a printed label to it, sorted, each once. */
export function provedFields(sidecars: readonly Sidecar[]): ReadonlyMap<string, ReadonlyMap<string, readonly string[]>> {
  const pairs = sidecars.flatMap((sidecar) =>
    Object.values(sidecar.products?.specs ?? {}).flatMap((target) => ("key" in target ? [{ family: sidecar.category, key: target.key, slug: sidecar.slug }] : [])),
  );
  const families = [...new Set(pairs.map((pair) => pair.family))];
  return new Map(
    families.map((family) => {
      const own = pairs.filter((pair) => pair.family === family);
      const keys = [...new Set(own.map((pair) => pair.key))];
      return [family, new Map(keys.map((key) => [key, [...new Set(own.filter((pair) => pair.key === key).map((pair) => pair.slug))].sort()]))];
    }),
  );
}

const SHARED = [
  "| The collector writes (`data/collected.json`) | The sidecar decides (`data/site.json`) | The site record keeps | The page shows it | Required |",
  "|---|---|---|---|---|",
  "| `collection.name` | `name.use`, when the collected name carries a remark | collection `name` | collection title, cards, search | yes |",
  "| `collection.intro`, `features` | `copy.summary`, `copy.intro` (printed sentences, shortened, and their Greek) | `summary`, `intro` | collection head, cards | yes (written in the sidecar) |",
  "| `collection.designer` | nothing | `keyFacts` row «Σχεδιαστής» | collection head | no |",
  "| `collection.finishes`, `colours`, `surfaces` | `options`, and a stated proof for each image tied to one (`optionImages`), else `untied` | `colours` with their swatches | the range, or the finishes list (taps) | no |",
  "| `collection.sizes`, `decors` | `formatGroups`, `decorProducts`, `decorLines` | `formats`, decor products and lines | sizes table, range | tiles |",
  "| `collection.technical` | `technical`: columns, fixes proved by a document's text, rows left out | `technical` | technical table | families with a technical table |",
  "| `collection.applications` | `applications` | `applications` | facts | tiles |",
  "| `collection.images` | `media.card`, `hero`, `portraits`, `wide`, each with alt text in both languages | `media` | collection stage, cards, Home | card and hero |",
  "| `collection.documents` | `downloads` (labels in both languages) | `downloads`, on request | files | no |",
  "| `products[].name`, `code` | `items[<code>].slug`, `code.leaveOut` for a misread code | product `name`, «Κωδικός» row | product title, facts | name |",
  "| `products[].type`, `description` | `items[<code>].type`, `summary`; `glossary` for the Greek | `type`, `summary` | facts («Τύπος»), cards, taps groups, title row | type; a missing summary is the labelled placeholder |",
  "| `products[].specs[]` (`label` as printed, `value`) | `products.specs`: each printed label to a field of the family, or left out with the reason | `keyFacts` rows, in the family's order | product «Στοιχεία» block | no field is required |",
  "| `products[].finishes` | proofs, as for the collection | `finishes` | product options | no |",
  "| `products[].images` | `products.imageMode`, `imageKinds`, `items[<code>].card` | `gallery`, `media.card` | product stage, cards | no (the placeholder) |",
  "| `products[].documents` | `products.documentTitles`, `glossary` | `downloads`, on request | product files | no |",
  "| anything printed that the record does not show | `leftOut` (by path) or a label's `leaveOut`, each with the reason | `unknown`, where a visitor would miss it | nowhere | every printed field is named |",
].join("\n");

/** After the shared table: an option that is an article sold separately (the site's part, branch import2/handles). */
const SEPARATE = [
  "A product's option that is an article sold separately carries `separate: true` (`lib/content/schemas/shared.ts`): a part",
  "the product takes that its maker sells as an article of its own, such as Fima's handles (F1420) and wall rosettes",
  "(F1427). It names its `group`, the list the product's sheet draws it in, after the finishes and with a choice of its",
  "own; a group is wholly such articles or wholly finishes, and a size's code and a photograph of the product name",
  "finishes only (`npm run content:check`, rule 3). The cards, the listings' counts and finish filter and the search count",
  "the product's own finishes alone. What the collector writes for such an article and what the sidecar decides is the",
  "digest's to say.",
].join("\n");

const BASIS: Readonly<Record<Family["basis"], string>> = {
  uploaded: "grounded in collected or uploaded records",
  proposed: "proposed from the category; no collection has been collected for this family",
};

function tablesOf(family: Family): string {
  const tables = [
    family.formats ? "`formats` (size rows with a code per finish: the sizes table)" : "",
    family.technical ? "`technical` (a norm or measurement table: the technical table)" : "",
    family.scope ? "`scope` (what a set includes: the product's set block)" : "",
  ].filter((entry) => entry !== "");
  return tables.length === 0 ? "Beyond the facts: none." : `Beyond the facts: ${tables.join("; ")}.`;
}

function familySection(family: Family, proved: ReadonlyMap<string, readonly string[]>, collections: readonly string[]): string {
  const rows = family.specs.map((field) => {
    const by = proved.get(field.key) ?? [];
    return `| \`${field.key}\` | ${field.en} · ${field.el} | ${field.hint} | optional | ${by.length === 0 ? "none yet" : by.join(", ")} |`;
  });
  const unproved = family.specs.filter((field) => (proved.get(field.key) ?? []).length === 0).map((field) => `\`${field.key}\``);
  const open =
    family.basis === "proposed" && collections.length === 0
      ? "Open: the fields are proposed; no collection has been collected for this family."
      : unproved.length === 0
        ? "Open: none of the fields; a sidecar maps each."
        : `Open: no sidecar maps ${unproved.join(", ")} yet; the evidence above says which of them an earlier record prints.`;
  return [
    `### ${family.label.en} · ${family.label.el} (\`${family.id}\`)`,
    "",
    `Basis: ${BASIS[family.basis]}.`,
    "",
    ...family.evidence.map((line) => `- ${line}`),
    "",
    collections.length === 0 ? "Collections digested from a sidecar: none yet." : `Collections digested from a sidecar: ${collections.join(", ")}.`,
    "",
    tablesOf(family),
    "",
    "| Field | English · Greek label | As printed | Required | Sidecars mapping it |",
    "|---|---|---|---|---|",
    ...rows,
    "",
    open,
    "",
  ].join("\n");
}

export function familySchemas(families: readonly Family[], sidecars: readonly Sidecar[]): string {
  const proved = provedFields(sidecars);
  return [
    "# Product families",
    "",
    "Generated by `node scraping/schemas/build.mjs` from `scraping/schemas/categories.json` and the sidecars",
    "`scraping/<BRAND>/<COLLECTION>/data/site.json`. Do not edit by hand: change `categories.json` or a sidecar and run it again.",
    "",
    "A collector writes what a supplier prints in `data/collected.json`; the owner's sidecar, `data/site.json`, decides",
    "what the site shows and why it leaves the rest out; `npm run digest -- scraping/<BRAND>/<COLLECTION>` writes the",
    "records in `content/` and stops on anything the sidecar does not decide. The same path serves every family.",
    "",
    "## What every family shares",
    "",
    SHARED,
    "",
    SEPARATE,
    "",
    "Each family's own fields, below, all take the same path: the collector writes them in `products[].specs[]` with the",
    "label as printed; the sidecar's `products.specs` maps that label to the field; the site record keeps it as a `keyFacts`",
    "row (the field's label or the sidecar's, the value as printed or the glossary's Greek), in the family's order; the",
    "product page shows it in its «Στοιχεία» block. A field shows only when a source prints it.",
    "",
    "## Families",
    "",
    ...families.map((family) => {
      const collections = sidecars.filter((sidecar) => sidecar.category === family.id).map((sidecar) => sidecar.slug).sort();
      return familySection(family, proved.get(family.id) ?? new Map(), collections);
    }),
  ].join("\n");
}
