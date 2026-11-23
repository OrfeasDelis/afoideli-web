// Round 17, wave 8b (RD-17): the site's widths have one definition, components/site/widths.ts. The two systems' own tokens
// hold the same values (Floor + Bath's --bp-mobile, --bp-nav-collapse and --max; the first system's --layout-bp-md,
// --layout-bp-lg and --layout-max-width), every media and container query of the stylesheets uses one of them (CSS cannot
// read a variable in a media query, so the test holds the stylesheets to the module), and no other file of the site's code
// writes a media condition by hand: the module's helpers write the `sizes` attributes and the menu's query.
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
  SYSTEM_PAGE_MAX,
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
  it("are the systems' own tokens", () => {
    const floorBath = read("design-system/floor-bath/generated/floor-bath.css");
    expect(floorBath).toContain(`--bp-mobile:${PHONE_MAX}px`);
    expect(floorBath).toContain(`--bp-nav-collapse:${COLLAPSE_MAX}px`);
    expect(floorBath).toContain(`--max:${PAGE_MAX}px`);
    const tokens = read("design-system/generated/tokens.css");
    expect(tokens).toContain(`--layout-bp-md: ${SYSTEM_MD}px;`);
    expect(tokens).toContain(`--layout-bp-lg: ${SYSTEM_LG}px;`);
    expect(tokens).toContain(`--layout-max-width: ${SYSTEM_PAGE_MAX}px;`);
    expect([PHONE_UP, WIDE_UP]).toEqual([PHONE_MAX + 1, COLLAPSE_MAX + 1]);
  });

  it("are the only ones Floor + Bath's queries use, the design's own and the site's layer over it", () => {
    expect(new Set(queryWidths(read("design-system/floor-bath/generated/floor-bath.css"), "media"))).toEqual(new Set([`max-width ${COLLAPSE_MAX}`, `max-width ${PHONE_MAX}`]));
    const allowed = new Set([`max-width ${PHONE_MAX}`, `min-width ${PHONE_UP}`, `max-width ${COLLAPSE_MAX}`, `min-width ${WIDE_UP}`, `max-width ${HOME_TILES_MAX}`, `min-height ${TALL_WINDOW_MIN}`]);
    // The layer's restyles of the first system's components follow that system's container, at its widths.
    const containers = new Set([`min-width ${SYSTEM_MD}`, `min-width ${SYSTEM_LG}`, `max-width ${SYSTEM_MD - 1}`]);
    const layer = filesUnder("styles/floor-bath", (name) => name.endsWith(".css"));
    expect(layer.length).toBeGreaterThan(10);
    for (const file of layer) {
      for (const width of queryWidths(read(file), "media")) expect(allowed.has(width), `${file}: ${width}`).toBe(true);
      for (const width of queryWidths(read(file), "container")) expect(containers.has(width), `${file}: ${width}`).toBe(true);
    }
  });

  it("are the only ones the first system's container queries use, in its bundle and in the site's own stylesheet", () => {
    const allowed = new Set([`min-width ${SYSTEM_MD}`, `min-width ${SYSTEM_LG}`, `max-width ${SYSTEM_MD - 1}`]);
    for (const file of ["design-system/vendor/components/bundle.css", "styles/site.css"]) {
      const widths = queryWidths(read(file), "container");
      expect(widths.length, file).toBeGreaterThan(0);
      for (const width of widths) expect(allowed.has(width), `${file}: ${width}`).toBe(true);
      expect(queryWidths(read(file), "media").filter((width) => width.includes("width")), file).toEqual([]);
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
    const gutter = /--g:clamp\((\d+)px,(\d+)vw,\d+px\)/u.exec(read("design-system/floor-bath/generated/floor-bath.css"));
    expect(gutter).not.toBeNull();
    expect(GUTTER_UP).toBe((Number(gutter?.[1]) * 100) / Number(gutter?.[2]));
  });
});
