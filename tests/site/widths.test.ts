// The site's widths have one definition, components/site/widths.ts. styles/tokens.css holds the same values (--bp-mobile,
// --bp-nav-collapse, --max, --layout-bp-md and --layout-bp-lg), every media and container query of the stylesheets under
// styles/ uses one of them (CSS cannot read a variable in a query, so the test holds the stylesheets to the module), and no
// other file of the site's code writes a media condition by hand: the module's helpers write the `sizes` attributes and
// the menu's query.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import {
  COLLAPSE_MAX,
  GUTTER_UP,
  HOME_TILES_MAX,
  maxWidth,
  minWidth,
  PAGE_MAX,
  PHONE_MAX,
  PHONE_UP,
  sizes,
  SYSTEM_LG,
  SYSTEM_MD,
  TALL_WINDOW_MIN,
  WIDE_UP,
} from "@/components/site/widths";

const ROOT = join(import.meta.dirname, "..", "..");
const read = (path: string): string => readFileSync(join(ROOT, path), "utf8");

/** The files of a folder, at any depth, whose name passes `keep`. */
function filesUnder(folder: string, keep: (name: string) => boolean): readonly string[] {
  return readdirSync(join(ROOT, folder), { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return filesUnder(path, keep);
    return keep(entry.name) ? [path] : [];
  });
}

/** Every width feature of a stylesheet's @media and @container queries: `max-width 760`. */
function queryWidths(css: string, at: "media" | "container"): readonly string[] {
  const preludes = [...css.replace(/\/\*[\s\S]*?\*\//gu, "").matchAll(new RegExp(`@${at}\\b([^{]*)\\{`, "gu"))].map((match) => match[1] ?? "");
  return preludes.flatMap((prelude) => [...prelude.matchAll(/\((min|max)-(width|height)\s*:\s*(\d+)px\)/gu)].map((match) => `${match[1]}-${match[2]} ${match[3]}`));
}

describe("the site's widths", () => {
  const tokens = read("styles/tokens.css");
  const sheets = filesUnder("styles", (name) => name.endsWith(".css"));

  it("are the tokens of styles/tokens.css", () => {
    expect(tokens).toMatch(new RegExp(`--bp-mobile:\\s*${PHONE_MAX}px;`, "u"));
    expect(tokens).toMatch(new RegExp(`--bp-nav-collapse:\\s*${COLLAPSE_MAX}px;`, "u"));
    expect(tokens).toMatch(new RegExp(`--max:\\s*${PAGE_MAX}px;`, "u"));
    expect(tokens).toMatch(new RegExp(`--layout-bp-md:\\s*${SYSTEM_MD}px;`, "u"));
    expect(tokens).toMatch(new RegExp(`--layout-bp-lg:\\s*${SYSTEM_LG}px;`, "u"));
    // The component library's page width is the site's: it reads --max.
    expect(tokens).toMatch(/--layout-max-width:\s*var\(--max\);/u);
    expect([PHONE_UP, WIDE_UP]).toEqual([PHONE_MAX + 1, COLLAPSE_MAX + 1]);
  });

  it("are the only ones the stylesheets' queries use: the viewport's at the site's widths, the page container's at the component library's", () => {
    const media = new Set([`max-width ${PHONE_MAX}`, `min-width ${PHONE_UP}`, `max-width ${COLLAPSE_MAX}`, `min-width ${WIDE_UP}`, `max-width ${HOME_TILES_MAX}`, `min-height ${TALL_WINDOW_MIN}`]);
    const containers = new Set([`min-width ${SYSTEM_MD}`, `min-width ${SYSTEM_LG}`, `max-width ${SYSTEM_MD - 1}`]);
    expect(sheets.length).toBeGreaterThan(40);
    const widths = sheets.flatMap((file) => [...queryWidths(read(file), "media"), ...queryWidths(read(file), "container")]);
    expect(widths.length).toBeGreaterThan(60);
    for (const file of sheets) {
      for (const width of queryWidths(read(file), "media")) expect(media.has(width), `${file}: ${width}`).toBe(true);
      for (const width of queryWidths(read(file), "container")) expect(containers.has(width), `${file}: ${width}`).toBe(true);
    }
  });

  it("leave the custom properties out of the queries: no query reads a token, since CSS cannot", () => {
    for (const file of sheets) {
      const preludes = [...read(file).replace(/\/\*[\s\S]*?\*\//gu, "").matchAll(/@(?:media|container)\b([^{]*)\{/gu)].map((match) => match[1] ?? "");
      for (const prelude of preludes) expect(prelude.includes("var("), `${file}: ${prelude}`).toBe(false);
    }
  });

  it("are written into media conditions by the module's helpers alone: no other file of the site's code spells one out", () => {
    const code = ["app", "components", "lib", "i18n"].flatMap((folder) => filesUnder(folder, (name) => /\.tsx?$/u.test(name)));
    const spelled = code
      .filter((file) => !file.endsWith(join("components", "site", "widths.ts")))
      .flatMap((file) => {
        const text = read(file).replace(/\/\/.*$/gmu, "").replace(/\/\*[\s\S]*?\*\//gu, "");
        return [...text.matchAll(/\((?:min|max)-(?:width|height):\s*\d+px\)/gu)].map((match) => `${relative(ROOT, join(ROOT, file))}: ${match[0]}`);
      });
    expect(spelled).toEqual([]);
  });
});

describe("the helpers", () => {
  it("write a media condition from a width up and up to a width", () => {
    expect(minWidth(WIDE_UP)).toBe("(min-width: 1051px)");
    expect(maxWidth(PHONE_MAX)).toBe("(max-width: 760px)");
  });

  it("write a sizes attribute: each slot from its condition, the first that holds applying, then the slot where none does", () => {
    expect(sizes([[minWidth(PAGE_MAX), "366px"], [minWidth(PHONE_UP), "32vw"]], "calc(50vw - 19px)")).toBe("(min-width: 1560px) 366px, (min-width: 761px) 32vw, calc(50vw - 19px)");
    expect(sizes([], "100vw")).toBe("100vw");
  });

  it("place the margins' width where Floor + Bath's gutter leaves its floor: 18px is 3vw there", () => {
    const gutter = /--g:\s*clamp\((\d+)px,\s*(\d+)vw,\s*\d+px\)/u.exec(read("styles/tokens.css"));
    expect(gutter).not.toBeNull();
    expect(GUTTER_UP).toBe((Number(gutter?.[1]) * 100) / Number(gutter?.[2]));
  });
});
