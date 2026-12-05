// A product's parts sold separately that are articles a visitor picks (products.separateGroups; scraping/README.md): Fima
// Slide's handles and rosettes, which the owner chose on 2026-12-05 to see as lists of their own, each article with its
// picture and the list with a choice of its own, as in the first shape he was shown. The sidecar keys each group by the
// printed part that heads it (the block's sentence «To have a different handle order separately article F1420_ _»), as
// products.finishGroups keys its headings, with the group's id and that sentence's Greek; and names its articles, each by
// its part's printed text, the name and code that text prints and the picture the article's own page names. On a product
// that prints the heading and one of its articles at least, each article is an option of the group with `separate: true`
// (an article sold separately, not a finish of the product), after the product's own finishes, which do not change; the
// group's label is the heading as the product prints it, and the heading and the articles leave the scope's separate
// list, so that the page states each once. A product that prints the heading and no article keeps the heading as a part
// and gets no empty group. A name's Greek is the glossary's; a name that is the code stays the code. Refused: groups
// where the sidecar shows no parts; a heading no product prints, named twice, or two groups with one id or one Greek; an
// article no product prints, named twice, whose code another article has, whose name or code its part does not print, or
// whose picture collected.json does not list or ties to another article or to none (an image entry's `option`, the code
// of the article whose own page names it); an article printed without its group's heading; an article that is a finish
// of the product; a group labelled as the product's own finishes; an id two options of a product share; and another
// part that still names an article the product shows (a code with a slash or hyphen after it is another code). Without
// the sidecar's word nothing changes. Pure.
import { allImages, greek, picturePath, type Context } from "./context.ts";
import { pictureJob, type PictureJob } from "./media.ts";
import { slugify } from "./names.ts";
import type { CollectedProductEntry, SiteSidecar } from "./schemas.ts";
import { refuse } from "./schemas.ts";
import { escapeRegExp, printsWords, typeset, type Words } from "./text.ts";

type Groups = NonNullable<SiteSidecar["products"]>["separateGroups"];
type Entry = Groups[string];
type Article = Entry["articles"][number];

/** An article as the product record lists it: an option of its group, sold separately. */
export interface ArticleOption {
  readonly id: string;
  readonly name: string | Words;
  readonly swatch: string | null;
  readonly status: "documented";
  readonly note?: Words;
  readonly group: Words;
  readonly separate: true;
}

/** One of the product's own finishes as the record lists it: what an article may not repeat. */
interface Own {
  readonly id: string;
  readonly group?: Words;
}

/** A printed part of the product, with its place in the product's list. */
interface Part {
  readonly text: string;
  readonly at: number;
}

/** An article a product prints: its group's heading and entry, its printed part, its label and the field refusals name. */
interface Found {
  readonly heading: string;
  readonly entry: Entry;
  readonly article: Article;
  readonly part: Part;
  readonly label: Words;
  readonly field: string;
}

/** What a product shows of the groups: its parts, its articles in printed order, and the printed heading of each group shown. */
interface Shown {
  readonly parts: readonly Part[];
  readonly articles: readonly Found[];
  readonly headings: readonly string[];
}

const entriesOf = (ctx: Context): readonly (readonly [string, Entry])[] => Object.entries(ctx.site.products?.separateGroups ?? {});

/** A printed text with its white space made one plain space and its ends trimmed, as product-extras.ts compares parts. */
const spaced = (text: string): string => text.normalize("NFC").replace(/\s+/gu, " ").trim();

/** A code as a whole, as left-out-products.ts reads one: no letter, digit, slash or hyphen right before or after it («RH 10 LS/2» is another code). */
const wholeCode = (code: string): RegExp => new RegExp(`(?<![\\p{L}\\p{N}/-])${escapeRegExp(code)}(?![\\p{L}\\p{N}/-])`, "u");

const groupField = (heading: string): string => `products.separateGroups["${heading}"]`;

/** The group whose heading a printed part is, white space aside; none for a part that heads none. */
const headingOf = (ctx: Context, text: string): string | undefined => entriesOf(ctx).find(([heading]) => spaced(heading) === spaced(text))?.[0];

/** The product's articles, each once, in its printed order, each labelled by its group's heading as the product prints it. */
function shownOf(ctx: Context, product: CollectedProductEntry, index: number): Shown {
  const parts = (product.separate ?? []).map((part, at): Part => ({ text: part.text, at }));
  const printed = new Map(
    parts.flatMap(({ text }) => {
      const heading = headingOf(ctx, text);
      return heading === undefined ? [] : [[heading, text] as const];
    }),
  );
  const articles = parts
    .flatMap((part) =>
      entriesOf(ctx).flatMap(([heading, entry]) =>
        entry.articles.flatMap((article, a) => (spaced(article.part) === spaced(part.text) ? [{ heading, entry, article, part, field: `${groupField(heading)}.articles[${a}]` }] : [])),
      ),
    )
    .filter((found, place, all) => all.findIndex((other) => other.article === found.article) === place)
    .map((found): Found => {
      const heading = printed.get(found.heading);
      if (heading === undefined) refuse(ctx.files.collected, `products[${index}].separate[${found.part.at}]`, `"${found.part.text}" is an article of the group "${found.heading}", which "${product.name}" does not print`);
      return { ...found, label: { el: found.entry.el, en: heading } };
    });
  return { parts, articles, headings: [...printed].filter(([heading]) => articles.some((found) => found.heading === heading)).map(([, text]) => text) };
}

/**
 * The printed texts of the product's parts that its groups show, headings and articles (each with the heading that labels
 * it), which leave the scope's separate list; none without the sidecar's word, or for a product that shows no group.
 */
export function groupedParts(
  ctx: Context,
  product: CollectedProductEntry,
  index: number,
): { readonly headings: readonly string[]; readonly articles: readonly { readonly text: string; readonly heading: string }[] } {
  if (entriesOf(ctx).length === 0) return { headings: [], articles: [] };
  const { articles, headings } = shownOf(ctx, product, index);
  return { headings, articles: articles.map((found) => ({ text: found.part.text, heading: found.label.en })) };
}

/** The first of the entries before `at` that `same` finds, as refusals name it. */
const earlier = <T>(all: readonly T[], at: number, same: (other: T) => boolean): T | undefined => all.slice(0, at).find(same);

/** The sidecar's groups and their articles against collected.json, once for the record. */
export function checkSeparateGroups(ctx: Context): void {
  const entries = entriesOf(ctx);
  if (entries.length === 0) return;
  const file = ctx.files.site;
  if (ctx.site.products?.separate !== true) refuse(file, "products.separateGroups", "its articles are parts sold separately, which products.separate shows: give it");
  const printed = new Set(ctx.collected.products.flatMap((product) => (product.separate ?? []).map((part) => spaced(part.text))));
  entries.forEach(([heading, entry], at) => {
    const field = groupField(heading);
    if (!printed.has(spaced(heading))) refuse(file, field, `no product of collected.json prints the part "${heading}"`);
    const twice = earlier(entries, at, ([other]) => spaced(other) === spaced(heading));
    if (twice !== undefined) refuse(file, field, `the heading of ${groupField(twice[0])} again, with other white space`);
    const id = earlier(entries, at, ([, other]) => other.id === entry.id);
    if (id !== undefined) refuse(file, `${field}.id`, `"${entry.id}" is the id of ${groupField(id[0])}`);
    const el = earlier(entries, at, ([, other]) => other.el === entry.el);
    if (el !== undefined) refuse(file, `${field}.el`, `"${entry.el}" is the Greek of ${groupField(el[0])}`);
  });
  const images = new Set(allImages(ctx).map((image) => image.file));
  // The articles a picture is of, as collected.json ties it: the code an entry of it names in `option` (Fima's option pictures).
  const tiedTo = (file: string): readonly string[] => allImages(ctx).flatMap((image) => (image.file === file && typeof image.option === "string" ? [image.option] : []));
  const articles = entries.flatMap(([heading, entry]) => entry.articles.map((article, a) => ({ article, field: `${groupField(heading)}.articles[${a}]` })));
  articles.forEach(({ article, field }, at) => {
    if (!printed.has(spaced(article.part))) refuse(file, `${field}.part`, `no product of collected.json prints the part "${article.part}"`);
    const first = earlier(articles, at, (other) => spaced(other.article.part) === spaced(article.part));
    if (first !== undefined) refuse(file, `${field}.part`, `"${article.part}" is an article of ${first.field} already`);
    const code = earlier(articles, at, (other) => other.article.code === article.code);
    if (code !== undefined) refuse(file, `${field}.code`, `"${article.code}" is the code of ${code.field}`);
    if (headingOf(ctx, article.part) !== undefined) refuse(file, `${field}.part`, `"${article.part}" heads a group: it cannot be an article too`);
    if (!printsWords(article.part, article.name)) refuse(file, `${field}.name`, `"${article.name}" is not printed in its part "${article.part}"`);
    if (!wholeCode(article.code).test(article.part)) refuse(file, `${field}.code`, `"${article.code}" is not printed in its part "${article.part}"`);
    if (article.picture === undefined) return;
    const { image } = article.picture;
    if (!images.has(image)) refuse(file, `${field}.picture.image`, `"${image}" is not an image of collected.json`);
    const tied = tiedTo(image);
    if (tied.length === 0) refuse(file, `${field}.picture.image`, `"${image}" is a picture collected.json ties to no article: its entry names no option`);
    if (!tied.includes(article.code)) refuse(file, `${field}.picture.image`, `"${image}" is the picture collected.json ties to ${tied.join(", ")}, not to ${article.code}`);
  });
}

/** Refuses another part of the product that names an article the product shows: the page would state it twice. */
function checkStatedOnce(ctx: Context, index: number, shown: Shown): void {
  const grouped = new Set([...shown.headings, ...shown.articles.map((found) => found.part.text)]);
  shown.parts
    .filter((part) => !grouped.has(part.text) && headingOf(ctx, part.text) === undefined)
    .forEach((part) => {
      const named = shown.articles.find((found) => wholeCode(found.article.code).test(part.text));
      if (named !== undefined) refuse(ctx.files.collected, `products[${index}].separate[${part.at}]`, `"${part.text}" names ${named.article.code}, which the group "${named.heading}" shows: the page would state it twice`);
    });
}

/**
 * The product's own finishes as the record lists them, then its articles as options of their groups, in its printed
 * order; the own finishes unchanged, and nothing added for a product that shows no group.
 */
export function withArticles<T extends Own>(ctx: Context, product: CollectedProductEntry, index: number, own: readonly T[]): readonly (T | ArticleOption)[] {
  if (entriesOf(ctx).length === 0) return own;
  const shown = shownOf(ctx, product, index);
  if (shown.articles.length === 0) return own;
  checkStatedOnce(ctx, index, shown);
  const finishes = new Set(product.finishes.map((finish) => finish.name));
  const labels = new Set(own.flatMap((finish) => (finish.group === undefined ? [] : [finish.group.el, finish.group.en])));
  const ided = shown.articles.map((found) => ({ found, id: `${found.entry.id}-${slugify(found.article.name)}` }));
  ided.forEach(({ found, id }, at) => {
    if (finishes.has(found.article.name)) refuse(ctx.files.site, `${found.field}.name`, `"${found.article.name}" is a finish of "${product.name}": a group holds articles or finishes, not both`);
    const shared = [found.label.el, found.label.en].find((text) => labels.has(text));
    if (shared !== undefined) refuse(ctx.files.site, groupField(found.heading), `"${product.name}" shows its own finishes under "${shared}": a group holds articles or finishes, not both`);
    const taken = [...own.map((finish) => finish.id), ...ided.slice(0, at).map((other) => other.id)];
    if (taken.includes(id)) refuse(ctx.files.site, found.field, `its id "${id}" is the id of another option of "${product.name}"`);
  });
  const articles = ided.map(({ found: { article, label }, id }): ArticleOption => ({
    id,
    name: article.name === article.code ? article.code : typeset({ el: greek(ctx, article.name), en: article.name }),
    swatch: article.picture === undefined ? null : picturePath(ctx, article.picture.image),
    status: "documented",
    ...(article.name === article.code ? {} : { note: { el: article.code, en: article.code } }),
    group: label,
    separate: true,
  }));
  return [...own, ...articles];
}

/** The articles' pictures to write, each once, in the collection's folder. */
export function articleSwatchJobs(ctx: Context): readonly PictureJob[] {
  const images = entriesOf(ctx).flatMap(([, entry]) => entry.articles.flatMap((article) => (article.picture === undefined ? [] : [article.picture.image])));
  return [...new Set(images)].map((image) => pictureJob(ctx, image));
}
