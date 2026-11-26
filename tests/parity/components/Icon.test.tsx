// Icon (components/ui/Icon) against the original's AfoiDeli.icon(name, cls), for each of the 27 icons, with and
// without a class, in both languages. The names and shapes are bundle.js's own: its ICONS map is read from the
// vendored file. No colour or font literal appears here: npm run verify scans this file too.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as z from "zod";
import { Icon, ICON_NAMES } from "@/components/ui/Icon";
import manifest from "../../../design-system/vendor/MANIFEST.json";
import { BUNDLE_JS } from "../../fixtures/system-bundle.ts";
import { afoiDeli, expectComponentParity, LANGS, renderReact } from "../component-parity.ts";

/** bundle.js's ICONS map: each icon's name and the markup inside its svg. */
function bundleIcons(): Readonly<Record<string, string>> {
  const found = /var ICONS = (\{.*?\});\n/.exec(readFileSync(BUNDLE_JS, "utf8"));
  if (!found) throw new Error(`${BUNDLE_JS} declares no ICONS map`);
  return z.record(z.string(), z.string()).parse(JSON.parse(found[1]));
}

/** No class, the small size used in chips and captions, and the save button's on/off classes. */
const CLASSES = [undefined, "ad-icon--sm", "ad-i-off"] as const;

describe("ICON_NAMES", () => {
  it("are the 27 icons of bundle.js, in its order", () => {
    expect(ICON_NAMES).toEqual(Object.keys(bundleIcons()));
    expect(ICON_NAMES).toHaveLength(27);
  });

  it("are the 27 SVG files of the original design package's icon set (assets/Icons)", () => {
    const files = manifest.assets.filter((asset) => asset.group === "Icons").map((asset) => asset.name);
    expect(files.map((name) => name.replace(/\.svg$/, "")).sort()).toEqual([...ICON_NAMES].sort());
  });
});

describe.each(LANGS)("Icon in %s", (lang) => {
  it.each(ICON_NAMES)("%s has AfoiDeli.icon's markup, with and without a class", (name) => {
    for (const className of CLASSES) {
      expectComponentParity(afoiDeli.icon(name, className), renderReact(<Icon name={name} className={className} />, { locale: lang }));
    }
  });
});
