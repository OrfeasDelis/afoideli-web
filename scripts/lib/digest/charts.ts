// Colour charts a maker prints as pictures (round 17, wave 6: Zebis Smile's «Χρωματολόγιο»; the owner's answer of 22
// November, «Show them as a captioned row of pictures»). collected.json lists each chart (`collection.materialCharts`): its
// picture, one of the collection's images, and what the Records track read from it, the headings and the codes it prints.
// The sidecar gives every chart its id, its alt text and its caption: the printed headings in sentence case, the Greek the
// chart's own and the English the headings the collected options print over the chart's codes (their `group`), each checked
// letter for letter (sentence-case.ts). Every code a chart prints is an option of the record, on one chart only, and the
// option names its chart. The charts stand in the order of the options they print, so that the row reads as the options'
// list does. A sidecar that maps no chart leaves the record as it was. Pure.
import type { z } from "zod";
import type { CollectionSchema } from "../../../lib/content/schemas/records.ts";
import { fitInside } from "../scraped/translate.ts";
import { collectedImage, listed, picturePath, type Context } from "./context.ts";
import { imageRights, MAX_SIDE, pictureJob, type PictureJob } from "./media.ts";
import { optionsMode } from "./range.ts";
import type { CollectedChartEntry } from "./schemas.ts";
import { refuse } from "./schemas.ts";
import { sentenceCaseProblem } from "./sentence-case.ts";
import { typeset } from "./text.ts";

type SiteCollection = z.output<typeof CollectionSchema>;
type Option = SiteCollection["colours"][number];
type Chart = NonNullable<SiteCollection["charts"]>[number];
type SidecarChart = Context["site"]["charts"][number];

export interface ChartParts {
  /** The record's options, each that a chart prints naming it. */
  readonly colours: readonly Option[];
  /** The charts, in the order of the options they print; undefined when the sidecar maps none. */
  readonly charts: readonly Chart[] | undefined;
  readonly jobs: readonly PictureJob[];
}

/** The record's `unknown` sentence for the charts' captions. */
export const CHART_CAPTIONS_NOTE =
  "The colour charts' captions set their printed headings in sentence case (data/site.json): the Greek the charts' own, the English the headings the collected palette prints over the same codes; collected.json keeps the printed capitals.";

/** Each sidecar chart with the collected chart of its file: every collected chart once, and no other. */
function paired(ctx: Context, collected: readonly CollectedChartEntry[]): readonly { readonly entry: SidecarChart; readonly chart: CollectedChartEntry; readonly at: number }[] {
  const files = collected.map((chart) => chart.file);
  const pairs = ctx.site.charts.map((entry, at) => {
    const chart = collected.find((candidate) => candidate.file === entry.file);
    if (chart === undefined) refuse(ctx.files.site, `charts[${at}].file`, `"${entry.file}" is not a chart of collected.json (${listed(files)})`);
    if (ctx.site.charts.findIndex((other) => other.file === entry.file) !== at) refuse(ctx.files.site, `charts[${at}].file`, `"${entry.file}" is given twice`);
    return { entry, chart, at };
  });
  const missing = files.find((file) => !ctx.site.charts.some((entry) => entry.file === file));
  if (missing !== undefined) refuse(ctx.files.site, "charts", `collected.json prints the chart ${missing}; give it an entry`);
  return pairs;
}

/** Each option's chart, by the option's name: a code a chart prints is an option of the record, on one chart only. */
function chartOfCode(ctx: Context, collected: readonly CollectedChartEntry[], pairs: ReturnType<typeof paired>, names: readonly string[]): ReadonlyMap<string, string> {
  return collected.reduce((map, chart, index) => {
    const field = `collection.materialCharts[${index}].readFromPicture.codes`;
    const id = pairs.find((pair) => pair.chart === chart)?.entry.id ?? "";
    return chart.readFromPicture.codes.reduce((known, code) => {
      if (!names.includes(code)) refuse(ctx.files.collected, field, `"${code}" is not an option of the record (${listed(names)})`);
      if (known.has(code)) refuse(ctx.files.collected, field, `"${code}" is printed on two charts`);
      return new Map(known).set(code, id);
    }, map);
  }, new Map<string, string>());
}

/** The headings the collected options print over a chart's codes (their `group`), each once, in the order they come. */
function englishHeadings(ctx: Context, entry: SidecarChart, at: number, codes: readonly string[]): string {
  const { collection } = ctx.collected;
  const mode = optionsMode(ctx);
  const list = mode === "surfaces" ? collection.surfaces : mode === "finishes" ? collection.finishes : collection.colours;
  const groups = codes.map((code) => {
    const group = (list.find((option) => option.name === code) as { readonly group?: unknown } | undefined)?.group;
    if (typeof group !== "string" || group.trim() === "") refuse(ctx.files.site, `charts[${at}].caption.en`, `the palette prints no heading over "${code}" to transcribe`);
    return group;
  });
  return [...new Set(groups)].join(" · ");
}

/** The chart's caption, checked: the Greek the chart's printed headings, the English the palette's headings over its codes. */
function caption(ctx: Context, entry: SidecarChart, at: number, chart: CollectedChartEntry): SidecarChart["caption"] {
  const printed = { el: chart.readFromPicture.headings.join(" "), en: englishHeadings(ctx, entry, at, chart.readFromPicture.codes) };
  for (const lang of ["el", "en"] as const) {
    const problem = sentenceCaseProblem(printed[lang], entry.caption[lang]);
    if (problem !== null) refuse(ctx.files.site, `charts[${at}].caption.${lang}`, problem);
  }
  return typeset(entry.caption);
}

function chartRecord(ctx: Context, entry: SidecarChart, at: number, chart: CollectedChartEntry): Chart {
  const image = collectedImage(ctx, entry.file, `charts[${at}].file`);
  if (image.width == null || image.height == null) refuse(ctx.files.collected, "collection.images", `${entry.file} has no pixel size`);
  return {
    id: entry.id,
    image: { src: picturePath(ctx, entry.file), ...fitInside(image.width, image.height, MAX_SIDE), alt: entry.alt, caption: caption(ctx, entry, at, chart), ...imageRights(ctx) },
  };
}

export function mapCharts(ctx: Context, colours: readonly Option[]): ChartParts {
  if (ctx.site.charts.length === 0) return { colours, charts: undefined, jobs: [] };
  const collected = ctx.collected.collection.materialCharts ?? [];
  const pairs = paired(ctx, collected);
  const names = colours.map((option) => (typeof option.name === "string" ? option.name : option.name.en));
  const chartOf = chartOfCode(ctx, collected, pairs, names);
  const first = (id: string): number => names.findIndex((name) => chartOf.get(name) === id);
  const charts = pairs.map(({ entry, chart, at }) => chartRecord(ctx, entry, at, chart));
  const ordered = [...charts].sort((a, b) => first(a.id) - first(b.id));
  return {
    colours: colours.map((option, index) => {
      const chart = chartOf.get(names[index] ?? "");
      return chart === undefined ? option : { ...option, chart };
    }),
    charts: ordered,
    jobs: pairs.map(({ entry }) => pictureJob(ctx, entry.file)),
  };
}
