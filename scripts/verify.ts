// npm run verify: the site's four guarantees, checked against content/ and the production build in .next/.
//   1. Every brand, collection and product in content/ has a page, in Greek and in English, that answers 200, or
//      leads with a permanent redirect to one that does (a kitchen composition leads to its place on its collection's
//      page). The summary counts those redirects, and a record whose address answers a temporary one says so.
//   2. Every internal link of every page the site serves points to an existing route, and every same-page
//      anchor points to an id on that page.
// Pages are rendered per request, so checks 1 and 2 ask the build itself: it is started on a free port of this machine,
// with the site password and the agent API off, and every page reached from the home pages and the record pages is
// asked for as a browser asks for it (scripts/lib/verify/site.ts). Of each page only its links and its ids are kept, so
// that the run's memory does not grow with the pages' HTML, and the crawl's limit follows the records.
//   3. No colour value or font family is hardcoded outside the site's one token file, styles/tokens.css, and the
//      original design packages (design-system/), which carry their own and are not loaded as stylesheets. The
//      documentation (docs/), the makers' logo files (public/brands/) and the makers' collected data (scraping/) are no
//      source of styles and are not scanned. It reads the files git tracks and the new ones git would track, never a
//      file git ignores, such as the evidence folders reference/ and product-pages-drafts/ on the owner's computer.
//   4. Every spec value in content/ is "[PLACEHOLDER]" (a null value renders as [PLACEHOLDER]) or belongs
//      to a record that names a source.
// Run it after `npm run build`. It exits 1 when a check fails or when the build is older than the source.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { crawl, startSite } from "./lib/verify/site.ts";

export const ROOT = join(import.meta.dirname, "..");
const DEFAULT_LOCALE = "el";
const LOCALES = [DEFAULT_LOCALE, "en"] as const;
const PLACEHOLDER = "[PLACEHOLDER]";
const MAX_LISTED = 40;

/** Content folders whose records each own a page, and that page's path segment. */
export const RECORD_PAGES = [
  { folder: "brands", segment: "brands" },
  { folder: "collections", segment: "collections" },
  { folder: "products", segment: "products" },
] as const;

/**
 * Sources the build is made from; a file here newer than the build makes the check meaningless. The build imports from
 * design-system/ the fonts, the logos and the gallery's demo data and images, and from configurator-data/ the two
 * configurators' data; the server reads content/ and the picture list (generated/) as it starts, as it reads public/.
 */
const SOURCE_PATHS = [
  "app", "components", "lib", "i18n", "messages", "styles", "content", "configurator-data", "generated", "public", "design-system", "proxy.ts",
  "next.config.ts",
];

export interface CheckResult {
  readonly title: string;
  readonly summary: string;
  readonly problems: readonly string[];
}

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export type JsonObject = { [key: string]: Json };

export function isObject(value: Json | undefined): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toPosix(path: string): string {
  return path.split(sep).join("/");
}

function walk(dir: string, skipDirs: ReadonlySet<string> = new Set()): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return skipDirs.has(entry.name) ? [] : walk(full, skipDirs);
    return entry.isFile() ? [full] : [];
  });
}

export function readRecords(contentDir: string, folder: string): { file: string; record: JsonObject }[] {
  return walk(join(contentDir, folder))
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => {
      const parsed = JSON.parse(readFileSync(file, "utf8")) as Json;
      if (!isObject(parsed)) throw new Error(`${file}: a record must be a JSON object`);
      return { file: toPosix(relative(ROOT, file)), record: parsed };
    });
}

// ---------------------------------------------------------------- the pages the site serves

/** What checks 1 and 2 read of a page: the hrefs extractHrefs finds, and the id of every element. */
export interface PageFacts {
  readonly hrefs: readonly string[];
  readonly ids: ReadonlySet<string>;
}

/** The pages the running build served, each by its route ("/el/brands/x", "/en"), with what the checks read of it. */
export interface SiteOutput {
  readonly served: ReadonlySet<string>;
  readonly pages: ReadonlyMap<string, PageFacts>;
  /** Each route that leads to another with a permanent redirect, by its route. */
  readonly redirects?: ReadonlyMap<string, string>;
  /** Each route that was asked for and did not answer 200 with a page, with its status (0: no answer). */
  readonly unserved?: ReadonlyMap<string, number>;
  /** Why the crawl itself fell short, if it did. */
  readonly shortfall: readonly string[];
}

/** Pages asked for at once. */
const CONCURRENCY = 6;

/** The site's own pages a crawl may ask for beyond twice the record pages: its indexes, categories, looks and the like. */
const OWN_PAGES = 1000;

/**
 * The most pages one run asks for: twice the record pages, and a thousand more. The site serves one page per record per
 * language and some fifty of its own, so only a crawl that never ends meets it, and it says so. A fixed limit would not
 * follow the catalogue: 5,000 stopped a catalogue ten times the size of the present one, whose record pages alone are
 * 7,236.
 */
export function crawlLimit(recordPages: number): number {
  return 2 * recordPages + OWN_PAGES;
}

/** The paths of the site's pages a page links to: internal links, less files, Next.js's own and /el-prefixed ones. */
function pageLinks(publicDir: string, origins: readonly string[]): (page: PageFacts) => string[] {
  return ({ hrefs }) =>
    hrefs.flatMap((href) => {
      const target = classifyHref(href, origins);
      if (target.kind !== "internal") return [];
      const path = target.pathname.length > 1 ? target.pathname.replace(/\/+$/u, "") : target.pathname;
      if (path.startsWith("/_next/") || path === `/${DEFAULT_LOCALE}` || path.startsWith(`/${DEFAULT_LOCALE}/`) || publicFileExists(publicDir, path)) return [];
      return [path];
    });
}

/** The record pages, by the address a visitor asks for, in both languages. */
function recordPagePaths(contentDir: string): string[] {
  return RECORD_PAGES.flatMap(({ folder, segment }) =>
    readRecords(contentDir, folder).flatMap(({ record }) => (typeof record.slug === "string" ? LOCALES.map((locale) => publicPath(`/${locale}/${segment}/${record.slug}`)) : [])),
  );
}

/** Starts the build, asks for every page reached from the home pages and the record pages, and stops it. */
export async function readSite(root: string, origins: readonly string[]): Promise<SiteOutput> {
  const publicDir = join(root, "public");
  const recordPages = recordPagePaths(join(root, "content"));
  const maxPages = crawlLimit(recordPages.length);
  const site = await startSite(root);
  try {
    const result = await crawl(site.origin, ["/", "/en", ...recordPages], { concurrency: CONCURRENCY, maxPages, read: pageFacts, next: pageLinks(publicDir, origins) });
    const entries = [...result.pages.entries()].map(([path, facts]) => [toInternalRoute(path), facts] as const);
    const redirects = new Map([...result.redirects.entries()].map(([path, to]) => [toInternalRoute(path), toInternalRoute(to)] as const));
    const unserved = new Map([...result.failures.entries()].map(([path, status]) => [toInternalRoute(path), status] as const));
    const shortfall = result.truncated ? [`the crawl stopped at ${maxPages} pages (twice the ${recordPages.length} record pages, and ${OWN_PAGES} more)`] : [];
    return { served: new Set(entries.map(([route]) => route)), pages: new Map(entries), redirects, unserved, shortfall };
  } finally {
    site.stop();
  }
}

/** "/el/x" -> "/x", "/el" -> "/", anything else unchanged: the address a visitor sees. */
export function publicPath(route: string): string {
  if (route === `/${DEFAULT_LOCALE}`) return "/";
  return route.startsWith(`/${DEFAULT_LOCALE}/`) ? route.slice(DEFAULT_LOCALE.length + 1) : route;
}

/** The address a visitor sees -> the route the build prerendered (Greek is served unprefixed). */
export function toInternalRoute(pathname: string): string {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (LOCALES.some((locale) => path === `/${locale}` || path.startsWith(`/${locale}/`))) return path;
  return path === "/" ? `/${DEFAULT_LOCALE}` : `/${DEFAULT_LOCALE}${path}`;
}

// ---------------------------------------------------------------- 1. record pages

/** A temporary redirect promises nothing: a record whose address answers one is a problem, and its line says so. */
const TEMPORARY_REDIRECTS: ReadonlySet<number> = new Set([302, 303, 307]);

/**
 * A record has its page when its address answers 200, or leads with a permanent redirect to a page that does: a kitchen
 * composition's address leads to its place on its collection's page, by the owner's decision. The summary counts the
 * records that lead so, and `unserved` gives the status each other address answered.
 */
export function checkRecordPages(
  contentDir: string,
  served: ReadonlySet<string>,
  redirects: ReadonlyMap<string, string> = new Map(),
  unserved: ReadonlyMap<string, number> = new Map(),
): CheckResult {
  const problems: string[] = [];
  let records = 0;
  let redirected = 0;
  for (const { folder, segment } of RECORD_PAGES) {
    for (const { file, record } of readRecords(contentDir, folder)) {
      records += 1;
      const slug = record.slug;
      if (typeof slug !== "string" || slug === "") {
        problems.push(`${file}: the record has no slug`);
        continue;
      }
      for (const locale of LOCALES) {
        const route = `/${locale}/${segment}/${slug}`;
        if (served.has(route)) continue;
        const to = redirects.get(route);
        if (to !== undefined && served.has(to)) {
          redirected += 1;
          continue;
        }
        const status = unserved.get(route);
        const temporary = status !== undefined && TEMPORARY_REDIRECTS.has(status) ? ` (it answers ${status}, a temporary redirect)` : "";
        problems.push(`${file}: no page answers 200 at ${publicPath(route)}${temporary}`);
      }
    }
  }
  return {
    title: "Every brand, collection and product in content/ has a page",
    summary:
      `${records} records × ${LOCALES.length} languages (${LOCALES.join(", ")}) = ${records * LOCALES.length} pages` +
      (redirected === 0 ? "" : `, ${redirected} of them ${redirected === 1 ? "a permanent redirect to its page" : "permanent redirects to their pages"}`),
    problems,
  };
}

// ---------------------------------------------------------------- 2. internal links

const ANCHOR_HREF = /<a\b[^>]*?\shref\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
const LINK_TAG = /<link\b[^>]*>/gi;
const ATTR = (name: string): RegExp => new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i");

export function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

/** Every href of an anchor, plus canonical and alternate link tags. */
export function extractHrefs(html: string): string[] {
  const anchors = [...html.matchAll(ANCHOR_HREF)].map((m) => m[1] ?? m[2] ?? "");
  const links = [...html.matchAll(LINK_TAG)].flatMap((m) => {
    const tag = m[0];
    const rel = ATTR("rel").exec(tag);
    const relValue = (rel?.[1] ?? rel?.[2] ?? "").toLowerCase();
    if (relValue !== "canonical" && relValue !== "alternate") return [];
    const href = ATTR("href").exec(tag);
    return href ? [href[1] ?? href[2] ?? ""] : [];
  });
  return [...anchors, ...links].map(decodeEntities);
}

export type HrefKind =
  | { kind: "fragment"; id: string }
  | { kind: "internal"; pathname: string; id: string }
  | { kind: "external" }
  | { kind: "invalid"; reason: string };

export function classifyHref(href: string, origins: readonly string[]): HrefKind {
  const value = href.trim();
  if (value === "") return { kind: "invalid", reason: "empty href" };
  if (value.startsWith("#")) return { kind: "fragment", id: decodeURIComponent(value.slice(1)) };
  if (/^(mailto|tel|sms):/i.test(value)) return { kind: "external" };
  if (/^javascript:/i.test(value)) return { kind: "invalid", reason: "javascript: link" };
  if (value.startsWith("//")) return { kind: "external" };
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    const url = new URL(value);
    if (!origins.includes(url.origin)) return { kind: "external" };
    return { kind: "internal", pathname: url.pathname, id: decodeURIComponent(url.hash.slice(1)) };
  }
  if (!value.startsWith("/")) return { kind: "invalid", reason: "relative link" };
  const url = new URL(value, "http://site.invalid");
  return { kind: "internal", pathname: url.pathname, id: decodeURIComponent(url.hash.slice(1)) };
}

export function hasId(html: string, id: string): boolean {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\sid\\s*=\\s*("|')${escaped}\\1`).test(html);
}

/**
 * Every value an id attribute takes on the page, as hasId would find it: each `id=` is read where it starts, so an
 * attribute that a broken one runs into is found as well.
 */
const ID_ATTRIBUTE = /\sid\s*=\s*(?=("|')(.*?)\1)/gs;

/**
 * Strings of their own, copied out of a page. A regular expression's match is, in V8, a slice that keeps the whole string
 * it was taken from alive: kept as matched, the links and ids of a catalogue ten times the present one held every page
 * in memory, 4.5 GB, as keeping the HTML itself had. One JSON round trip per page copies them all.
 */
const ownCopies = (strings: readonly string[]): string[] => JSON.parse(JSON.stringify(strings)) as string[];

/** What checks 1 and 2 read of a page's HTML, which is then dropped: its hrefs and its ids, copied out of it. */
export function pageFacts(html: string): PageFacts {
  return { hrefs: ownCopies(extractHrefs(html)), ids: new Set(ownCopies([...html.matchAll(ID_ATTRIBUTE)].map((match) => match[2] ?? ""))) };
}

function publicFileExists(publicDir: string, pathname: string): boolean {
  const file = join(publicDir, decodeURIComponent(pathname));
  return existsSync(file) && statSync(file).isFile();
}

export function checkLinks(build: SiteOutput, publicDir: string, origins: readonly string[]): CheckResult {
  const problems: string[] = [...build.shortfall];
  let links = 0;
  for (const [route, facts] of build.pages) {
    const page = publicPath(route);
    for (const href of facts.hrefs) {
      links += 1;
      const target = classifyHref(href, origins);
      if (target.kind === "external") continue;
      if (target.kind === "invalid") {
        problems.push(`${page}: ${target.reason} (${JSON.stringify(href)})`);
      } else if (target.kind === "fragment") {
        if (target.id && !facts.ids.has(target.id)) problems.push(`${page}: #${target.id} names no element on the page`);
      } else {
        problems.push(...checkInternal(page, href, target, build, publicDir));
      }
    }
  }
  return {
    title: "Every internal link points to an existing route",
    summary: `${links} links on ${build.pages.size} served pages`,
    problems,
  };
}

function checkInternal(
  page: string,
  href: string,
  target: { pathname: string; id: string },
  build: SiteOutput,
  publicDir: string,
): string[] {
  const { pathname, id } = target;
  if (pathname === `/${DEFAULT_LOCALE}` || pathname.startsWith(`/${DEFAULT_LOCALE}/`)) {
    return [`${page}: ${href} uses the /${DEFAULT_LOCALE} prefix, which only redirects; link the unprefixed path`];
  }
  if (pathname.startsWith("/_next/") || publicFileExists(publicDir, pathname)) return [];
  const route = build.served.has(pathname) ? pathname : toInternalRoute(pathname);
  if (!build.served.has(route)) return [`${page}: ${href} points to no route`];
  const targetPage = build.pages.get(route);
  if (id && targetPage !== undefined && !targetPage.ids.has(id)) return [`${page}: ${href} names no element on ${pathname}`];
  return [];
}

// ---------------------------------------------------------------- 3. hardcoded colours and fonts

const SCAN_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".mjs", ".cjs", ".css", ".json", ".svg", ".html"]);
const SKIP_DIRS = new Set([
  "node_modules", ".next", ".git", "design-system", "coverage", "test-results", "playwright-report",
  "blob-report", "screenshots", "reference", ".agents", ".claude", "out",
]);
const SKIP_FILES = new Set(["package-lock.json"]);
/** The site's one token file: every colour value and font family of the site's styles is a custom property there. */
export const TOKEN_FILE = "styles/tokens.css";
/**
 * Folders that hold no source of the site's styles. docs/ is documentation, which may quote a colour (the designer's
 * punch list does); public/brands/ holds the makers' logo files, used unchanged with their own colours; scraping/ holds
 * the makers' collected data, their words as printed (Mutina's collected.json names two colour values), and their pages
 * and logos as saved: data and evidence, which no page reads as a style.
 */
const SKIP_PATHS: readonly string[] = ["docs", "public/brands", "scraping"];

const NAMED_COLOURS = new Set(
  ("aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood " +
    "cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray " +
    "darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen " +
    "darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue " +
    "firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew " +
    "hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan " +
    "lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray " +
    "lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue " +
    "mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred " +
    "midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid " +
    "palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple " +
    "rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue " +
    "slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white " +
    "whitesmoke yellow yellowgreen").split(" "),
);

const HEX_COLOUR = /(^|[^&\w])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/gi;
const COLOUR_FUNCTION = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\s*\(/gi;
const CSS_COLOUR_DECLARATION =
  /(?:^|[\s;{])(?:-[a-z]+-)?(?:color|background(?:-color)?|border(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?(?:-color)?|outline(?:-color)?|fill|stroke|text-decoration(?:-color)?|caret-color|accent-color|column-rule(?:-color)?|box-shadow|text-shadow|stop-color|flood-color|lighting-color|scrollbar-color)\s*:\s*([^;}\n]+)/gi;
const JS_COLOUR_PROPERTY =
  /\b(?:color|background(?:Color)?|border(?:Top|Right|Bottom|Left|Block|Inline)?(?:Start|End)?(?:Color)?|outline(?:Color)?|fill|stroke|textDecoration(?:Color)?|caretColor|accentColor|columnRule(?:Color)?|boxShadow|textShadow|stopColor|floodColor)\s*:\s*(["'`])([^"'`]*)\1/g;
const JSX_COLOUR_ATTRIBUTE = /\s(?:fill|stroke|color|stop-color|stopColor|flood-color|floodColor)\s*=\s*\{?\s*(["'])([^"']*)\1/g;
const CSS_FONT_FAMILY = /font-family\s*:\s*([^;}\n]+)/gi;
const CSS_FONT_SHORTHAND = /(?:^|[\s;{])font\s*:\s*([^;}\n]+)/gi;
const FONT_FACE_RULE = new RegExp(`@font-${"face"}\\b`, "gi");
const JS_FONT_FAMILY = /\bfontFamily\s*:\s*(["'`])([^"'`]*)\1/g;
const NEXT_FONT_FALLBACK = /\bfallback\s*:\s*\[\s*["'`]/g;
const ALLOWED_FONT_VALUES = new Set(["var(--font-sans)", "inherit"]);

function namedColourIn(value: string): string | undefined {
  const words = value.replace(/var\([^)]*\)/gi, " ").toLowerCase().split(/[^a-z]+/);
  return words.find((word) => NAMED_COLOURS.has(word));
}

function lineOf(text: string, index: number): number {
  return text.slice(0, index).split("\n").length;
}

/** Hardcoded colour values and font families in one file's text. */
export function scanText(text: string): { line: number; found: string }[] {
  const hits: { line: number; found: string }[] = [];
  const hit = (index: number, found: string): void => {
    hits.push({ line: lineOf(text, index), found: found.trim().slice(0, 80) });
  };
  for (const m of text.matchAll(HEX_COLOUR)) hit(m.index + (m[1]?.length ?? 0), m[0].slice(m[1]?.length ?? 0));
  for (const m of text.matchAll(COLOUR_FUNCTION)) hit(m.index, m[0]);
  for (const m of text.matchAll(CSS_COLOUR_DECLARATION)) {
    const colour = namedColourIn(m[1] ?? "");
    if (colour) hit(m.index, `${m[0]} (${colour})`);
  }
  for (const regex of [JS_COLOUR_PROPERTY, JSX_COLOUR_ATTRIBUTE]) {
    for (const m of text.matchAll(regex)) {
      const colour = namedColourIn(m[2] ?? "");
      if (colour) hit(m.index, `${m[0]} (${colour})`);
    }
  }
  for (const m of text.matchAll(CSS_FONT_FAMILY)) {
    if (!ALLOWED_FONT_VALUES.has((m[1] ?? "").trim())) hit(m.index, m[0]);
  }
  for (const m of text.matchAll(CSS_FONT_SHORTHAND)) {
    if ((m[1] ?? "").trim() !== "inherit") hit(m.index, m[0]);
  }
  for (const m of text.matchAll(FONT_FACE_RULE)) hit(m.index, m[0]);
  for (const m of text.matchAll(JS_FONT_FAMILY)) {
    if (!ALLOWED_FONT_VALUES.has((m[2] ?? "").trim())) hit(m.index, m[0]);
  }
  for (const m of text.matchAll(NEXT_FONT_FALLBACK)) hit(m.index, m[0]);
  // One entry per line: a style object can match both the CSS and the JS pattern.
  const byLine = new Map<number, string[]>();
  for (const { line, found } of hits) byLine.set(line, [...(byLine.get(line) ?? []), found]);
  return [...byLine.entries()].sort(([a], [b]) => a - b).map(([line, found]) => ({ line, found: found.join("; ") }));
}

/**
 * The files git tracks under `root`, and the new ones it would track (untracked and not ignored), each once, as full
 * paths; null where `root` is no git checkout or git cannot be run. A file git ignores is never listed: the owner's
 * evidence folders (reference/, product-pages-drafts/) hold other sites' pages with their own colours, and are no
 * source of the site's styles. A tracked file is listed even where an ignore rule names it.
 */
export function gitFiles(root: string): readonly string[] | null {
  try {
    const listed = execFileSync("git", ["-C", root, "ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      maxBuffer: 256 * 1024 * 1024,
    });
    return [...new Set(listed.split("\0").filter((path) => path !== ""))].map((path) => join(root, path));
  } catch {
    return null;
  }
}

/** Whether a path is a file on disk now: git lists a tracked file that was deleted, and a link to a folder. */
function isFileOnDisk(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

export function checkHardcodedStyles(root: string): CheckResult {
  const skipped = (file: string): boolean => SKIP_PATHS.some((path) => toPosix(relative(root, file)).startsWith(`${path}/`));
  // A folder of SKIP_DIRS is left out at any depth, as the walk leaves it out, whether git lists its files or not.
  const inSkippedDir = (file: string): boolean => toPosix(relative(root, file)).split("/").slice(0, -1).some((folder) => SKIP_DIRS.has(folder));
  const tracked = gitFiles(root);
  const files = (tracked ?? walk(root, SKIP_DIRS))
    .filter((file) => SCAN_EXTENSIONS.has(extname(file)) && !SKIP_FILES.has(file.split(sep).pop() ?? "") && !skipped(file) && !inSkippedDir(file) && toPosix(relative(root, file)) !== TOKEN_FILE && isFileOnDisk(file))
    .sort((a, b) => toPosix(relative(root, a)).localeCompare(toPosix(relative(root, b))));
  const problems = files.flatMap((file) => scanText(readFileSync(file, "utf8")).map(({ line, found }) => `${toPosix(relative(root, file))}:${line} ${found}`));
  return {
    title: "No colour value or font family is hardcoded outside styles/tokens.css and design-system/",
    summary:
      tracked === null
        ? `${files.length} source files scanned outside styles/tokens.css and design-system/ (not a git checkout: every file under the folder)`
        : `${files.length} source files scanned outside styles/tokens.css and design-system/, those git tracks or would track (none it ignores)`,
    problems,
  };
}

// ---------------------------------------------------------------- 4. spec values

export function isPlaceholderValue(value: Json): boolean {
  if (value === null) return true;
  if (typeof value === "string") return value.startsWith(PLACEHOLDER);
  if (isObject(value)) {
    const parts = Object.values(value);
    return parts.length > 0 && parts.every((part) => typeof part === "string" && part.startsWith(PLACEHOLDER));
  }
  return false;
}

export function hasSource(record: JsonObject): boolean {
  const sources = record.sources;
  return Array.isArray(sources) && sources.some((s) => isObject(s) && typeof s.label === "string" && s.label.trim() !== "");
}

function formatRows(formats: Json | undefined): { path: string; row: JsonObject }[] {
  if (Array.isArray(formats)) return formats.flatMap((row, i) => (isObject(row) ? [{ path: `formats[${i}]`, row }] : []));
  if (!isObject(formats)) return [];
  return Object.entries(formats).flatMap(([surface, rows]) =>
    Array.isArray(rows) ? rows.flatMap((row, i) => (isObject(row) ? [{ path: `formats.${surface}[${i}]`, row }] : [])) : [],
  );
}

/** Every value a supplier document would have to state: key facts, technical values, formats, thicknesses, file sizes. */
export function specValues(record: JsonObject): { path: string; value: Json }[] {
  const out: { path: string; value: Json }[] = [];
  const keyFacts = record.keyFacts;
  if (Array.isArray(keyFacts)) {
    keyFacts.forEach((fact, i) => isObject(fact) && out.push({ path: `keyFacts[${i}].value`, value: fact.value ?? null }));
  }
  const technical = record.technical;
  if (isObject(technical) && Array.isArray(technical.rows)) {
    technical.rows.forEach((row, i) => {
      if (!isObject(row)) return;
      out.push({ path: `technical.rows[${i}].norm`, value: row.norm ?? null });
      if (Array.isArray(row.values)) row.values.forEach((v, j) => out.push({ path: `technical.rows[${i}].values[${j}]`, value: v }));
    });
  }
  for (const { path, row } of formatRows(record.formats)) {
    out.push({ path: `${path}.format`, value: row.format ?? null }, { path: `${path}.thickness`, value: row.thickness ?? null });
    if (isObject(row.codes)) Object.entries(row.codes).forEach(([k, v]) => out.push({ path: `${path}.codes.${k}`, value: v }));
  }
  const surfaces = record.surfaces;
  if (Array.isArray(surfaces)) {
    surfaces.forEach((s, i) => {
      if (isObject(s) && Array.isArray(s.thickness)) s.thickness.forEach((v, j) => out.push({ path: `surfaces[${i}].thickness[${j}]`, value: v }));
    });
  }
  if (Array.isArray(record.thickness)) record.thickness.forEach((v, i) => out.push({ path: `thickness[${i}]`, value: v }));
  const downloads = record.downloads;
  if (Array.isArray(downloads)) {
    downloads.forEach((d, i) => isObject(d) && out.push({ path: `downloads[${i}].sizeBytes`, value: d.sizeBytes ?? null }));
  }
  return out;
}

export function checkSpecValues(contentDir: string): CheckResult {
  const problems: string[] = [];
  let total = 0;
  let sourced = 0;
  let placeholders = 0;
  for (const { folder } of RECORD_PAGES) {
    for (const { file, record } of readRecords(contentDir, folder)) {
      const values = specValues(record);
      total += values.length;
      if (hasSource(record)) {
        sourced += values.length;
        continue;
      }
      for (const { path, value } of values) {
        if (isPlaceholderValue(value)) placeholders += 1;
        else problems.push(`${file}: ${path} = ${JSON.stringify(value)} is neither [PLACEHOLDER] nor sourced`);
      }
    }
  }
  return {
    title: "Every spec value in content/ is [PLACEHOLDER] or has a source",
    summary: `${total} spec values: ${placeholders} [PLACEHOLDER] (null renders as [PLACEHOLDER]), ${sourced} in sourced records`,
    problems,
  };
}

// ---------------------------------------------------------------- staleness and main

export function newerThan(root: string, builtAt: number): string[] {
  return SOURCE_PATHS.flatMap((path) => {
    const full = join(root, path);
    if (!existsSync(full)) return [];
    const files = statSync(full).isDirectory() ? walk(full) : [full];
    return files.filter((file) => statSync(file).mtimeMs > builtAt).map((file) => toPosix(relative(root, file)));
  });
}

function report(index: number, result: CheckResult): void {
  const status = result.problems.length ? "FAIL" : "ok  ";
  console.log(`${status} ${index}. ${result.title}: ${result.summary}`);
  for (const problem of result.problems.slice(0, MAX_LISTED)) console.log(`       - ${problem}`);
  if (result.problems.length > MAX_LISTED) console.log(`       … and ${result.problems.length - MAX_LISTED} more`);
}

export async function main(root: string = ROOT): Promise<number> {
  const nextDir = join(root, ".next");
  if (!existsSync(join(nextDir, "BUILD_ID"))) {
    console.error("verify: no production build in .next; run `npm run build` first.");
    return 1;
  }
  const builtAt = statSync(join(nextDir, "BUILD_ID")).mtimeMs;
  const stale = newerThan(root, builtAt);
  if (stale.length) {
    console.error(`verify: the build is older than ${stale.length} source file(s), e.g. ${stale.slice(0, 5).join(", ")}; run \`npm run build\` first.`);
    return 1;
  }
  const contentDir = join(root, "content");
  const origins = process.env.SITE_URL ? [new URL(process.env.SITE_URL).origin] : [];
  const site = await readSite(root, origins);
  const results = [
    checkRecordPages(contentDir, site.served, site.redirects, site.unserved),
    checkLinks(site, join(root, "public"), origins),
    checkHardcodedStyles(root),
    checkSpecValues(contentDir),
  ];
  console.log(`verify: build of ${new Date(builtAt).toISOString()}, ${site.served.size} pages served`);
  results.forEach((result, i) => report(i + 1, result));
  const failed = results.filter((r) => r.problems.length).length;
  console.log(failed ? `verify: ${failed} of ${results.length} checks failed` : `verify: all ${results.length} checks passed`);
  return failed ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main();
}
