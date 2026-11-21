// The Zucchetti Octo X configurator's logic, pure: from the imported supplier data and the address's query it resolves a
// selection that is always a real product, builds the steps (function → installation and type → model → finish) and
// the summary. Every combination the steps offer exists in the data: a model is chosen from the group, a finish from
// the model's own variants, and the printed code is the variant's sku, copied, never built from a model code and a
// finish code. When a choice changes, the later ones that no longer fit are replaced by the first that does.
import type { DownloadView } from "@/components/ds/Downloads";
import type { ImageView } from "@/components/ds/types";
import { sameQuery, type Query } from "./query";
import type { ConfiguratorText, StepView, SummaryList, SummaryView } from "./types";

/** The product page the configurator stands on, at its Greek address (pageHref("octoX") gives it in a language). */
export const OCTO_PATH = "/products/zucchetti-octo-x";
export const OCTO_KEYS = ["fn", "g", "m", "f"] as const;
export type OctoKey = (typeof OCTO_KEYS)[number];

export interface OctoSwatch {
  readonly src: string;
  readonly width: number;
  readonly height: number;
}
export interface OctoImage extends OctoSwatch {
  readonly alt: string;
}
export interface OctoFinish {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly swatch: OctoSwatch | null;
}
export interface OctoVariant {
  readonly finish: string;
  /** The supplier's printed code for this model in this finish. */
  readonly sku: string;
  readonly image: OctoImage | null;
}
export interface OctoModel {
  readonly code: string;
  readonly sourceUrl: string;
  readonly summary: string;
  readonly included: readonly string[];
  readonly separate: readonly string[];
  readonly combine: readonly string[];
  readonly downloads: readonly DownloadView[];
  readonly variants: readonly OctoVariant[];
}
export interface OctoGroup {
  readonly id: string;
  readonly fn: string;
  readonly label: string;
  /** The installation words the supplier uses («Χωνευτή», «2 οπών»); the ids are the supplier's («built-in»). */
  readonly installations: readonly { readonly id: string; readonly label: string }[];
  readonly models: readonly OctoModel[];
}
export interface OctoData {
  readonly name: string;
  readonly sourceUrl: string;
  readonly functions: readonly { readonly id: string; readonly label: string }[];
  readonly groups: readonly OctoGroup[];
  readonly finishes: readonly OctoFinish[];
}

export interface OctoSelection {
  readonly fn: string;
  readonly g: string;
  readonly m: string;
  readonly f: string;
}
export interface OctoResolved extends OctoSelection {
  readonly groups: readonly OctoGroup[];
  readonly group: OctoGroup;
  readonly model: OctoModel;
  readonly variant: OctoVariant;
  readonly finish: OctoFinish;
}

function pick<T>(items: readonly T[], id: string | undefined, idOf: (item: T) => string): T | undefined {
  return id === undefined ? undefined : items.find((item) => idOf(item) === id);
}

function first<T>(items: readonly T[], what: string): T {
  const [head] = items;
  if (head === undefined) throw new Error(`Octo X data has no ${what}`);
  return head;
}

/**
 * The selection a query stands for: each key that names a real option of what comes before it is kept, every other
 * one is replaced by the first real option. The result is always one product in one finish.
 */
export function resolveOcto(data: OctoData, query: Query): OctoResolved {
  const fn = (pick(data.functions, query.fn, (entry) => entry.id) ?? first(data.functions, "function")).id;
  const groups = data.groups.filter((group) => group.fn === fn);
  const group = pick(groups, query.g, (entry) => entry.id) ?? first(groups, `group for ${fn}`);
  const model = pick(group.models, query.m, (entry) => entry.code) ?? first(group.models, `model in ${group.id}`);
  const variant = pick(model.variants, query.f, (entry) => entry.finish) ?? first(model.variants, `variant of ${model.code}`);
  const finish = pick(data.finishes, variant.finish, (entry) => entry.id);
  if (finish === undefined) throw new Error(`Octo X data has no finish ${variant.finish} for ${variant.sku}`);
  return { fn, g: group.id, m: model.code, f: finish.id, groups, group, model, variant, finish };
}

/**
 * The selection a query names exactly, for an enquiry (follow-up 3 of the security re-check): null when resolveOcto would
 * replace a value with the first real option or fill in a key the query leaves out, or when the query holds a key the
 * configurator does not read. The address the configurator writes reads back as its product in its finish; any other
 * names no selection the visitor made, where the page itself would show its first options.
 */
export function exactOcto(data: OctoData, query: Query): OctoResolved | null {
  const resolved = resolveOcto(data, query);
  const { fn, g, m, f } = resolved;
  return sameQuery({ fn, g, m, f }, query) ? resolved : null;
}

/** The selection after a choice: the keys before the chosen one stay, those after it are re-resolved. */
export function chooseOcto(data: OctoData, query: Query, key: OctoKey, value: string): OctoSelection {
  const current = resolveOcto(data, query);
  const index = OCTO_KEYS.indexOf(key);
  const kept = Object.fromEntries(OCTO_KEYS.slice(0, index).map((entry) => [entry, current[entry]]));
  // The finish is kept through any change above it when the new model offers it.
  const finish: Query = key === "f" ? {} : { f: current.f };
  const next = resolveOcto(data, { ...finish, ...kept, [key]: value });
  return { fn: next.fn, g: next.g, m: next.m, f: next.f };
}

/** The address of a selection: the page's path in the page's language (`path`) with all four choices. */
export function octoHref(selection: OctoSelection, path: string): string {
  const { fn, g, m, f } = selection;
  return `${path}?${new URLSearchParams({ fn, g, m, f }).toString()}`;
}

export function octoSteps(data: OctoData, resolved: OctoResolved, text: ConfiguratorText): readonly StepView[] {
  const { t } = text;
  return [
    {
      id: "fn",
      legend: t("octo.function"),
      value: resolved.fn,
      options: data.functions.map((entry) => ({ value: entry.id, name: entry.label, swatch: null })),
    },
    {
      id: "g",
      legend: t("octo.installationType"),
      display: "list",
      value: resolved.g,
      options: resolved.groups.map((group) => ({ value: group.id, name: group.label, swatch: null })),
    },
    {
      id: "m",
      legend: t("octo.model"),
      value: resolved.m,
      options: resolved.group.models.map((model) => ({ value: model.code, name: model.code, swatch: null })),
    },
    {
      id: "f",
      legend: t("finish"),
      size: "lg",
      value: resolved.f,
      options: resolved.model.variants.flatMap((variant) => {
        const finish = pick(data.finishes, variant.finish, (entry) => entry.id);
        if (finish === undefined) return [];
        const swatch: ImageView = finish.swatch === null ? null : { ...finish.swatch, alt: "" };
        return [{ value: finish.id, name: finish.name, swatch, note: finish.code }];
      }),
    },
  ];
}

const BUILT_IN = "built-in";

/** What the source does not say, said once: never filled in. */
function silences(resolved: OctoResolved, text: ConfiguratorText): readonly string[] {
  const { model, group } = resolved;
  if (group.installations.some((entry) => entry.id === BUILT_IN) && model.separate.length === 0) return [text.t("octo.builtIn")];
  const states = model.included.length + model.separate.length + model.combine.length;
  return states === 0 ? [text.t("octo.package")] : [];
}

function listsOf(model: OctoModel, text: ConfiguratorText): readonly SummaryList[] {
  const lists: SummaryList[] = [
    { id: "included", title: text.t("octo.included"), items: model.included },
    { id: "separate", title: text.t("octo.separate"), items: model.separate },
    { id: "combine", title: text.t("octo.combine"), items: model.combine },
  ];
  return lists.filter((list) => list.items.length > 0);
}

/** The summary of a choice; its saved item leads to the configurator's page in the page's language (`path`). */
export function octoSummary(data: OctoData, resolved: OctoResolved, text: ConfiguratorText, path: string): SummaryView {
  const { t } = text;
  const { model, variant, finish, group } = resolved;
  const fnLabel = data.functions.find((entry) => entry.id === resolved.fn)?.label ?? "";
  const installation = group.installations.map((entry) => entry.label).join(" · ");
  const selection = [fnLabel, group.label, `${finish.name} (${finish.code})`, variant.sku].join(" · ");
  const id = `zucchetti-octo-x:${variant.sku}`;
  const image: ImageView = variant.image;
  return {
    brand: `Zucchetti · ${data.name}`,
    title: model.code,
    kind: group.label,
    code: variant.sku,
    image,
    imageMode: "isolated",
    caption: variant.image?.alt ?? "",
    rows: [
      { label: t("octo.function"), value: fnLabel },
      { label: t("type"), value: group.label },
      ...(installation === "" ? [] : [{ label: t("octo.installation"), value: installation }]),
      { label: t("octo.model"), value: model.code },
      { label: t("finish"), value: `${finish.name} · ${finish.code}` },
    ],
    lists: listsOf(model, text),
    notes: silences(resolved, text),
    downloads: model.downloads,
    selection,
    save: {
      id,
      kind: "selection",
      name: `${data.name} ${model.code}`,
      brand: "Zucchetti",
      ...(variant.image === null ? {} : { image: variant.image.src }),
      sel: selection,
      href: octoHref({ fn: resolved.fn, g: resolved.g, m: resolved.m, f: resolved.f }, path),
    },
    // The selection's address goes with the request; the server names the selection from this data (finding 2).
    enquiry: { id, label: `${data.name} · ${model.code} · ${selection}`, href: octoHref({ fn: resolved.fn, g: resolved.g, m: resolved.m, f: resolved.f }, path) },
    sourceUrl: model.sourceUrl,
  };
}
