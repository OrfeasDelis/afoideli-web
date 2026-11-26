// Swatch and SwatchGroup (components/ui/Swatch) against the original's tpl.swatch and tpl.swatchGroup, in both
// languages, and against the Swatch preview. This is the first markup, as the server renders it and hydration finds
// it: the chosen option, its tab stop and the legend repeating its name; the selected, unavailable and unknown states
// with their cues that are not colour (outline and check badge, diagonal stroke and a note, dashed outline, plus icon
// and a note); the options past the maximum waiting in the hidden rest behind «Εμφάνιση όλων (n)»; and a group of
// names only, as the preview lists Fantini Nostromo's finishes. Where the site differs from the original it says so
// through a named change of the original's markup: the rest is written as display: contents from the start, so that
// hidden alone carries its state (withRestAsContents), and the tab stop sits on the first available option when the
// chosen one cannot take it, so that Tab can enter the group (withTabStopOnFirstAvailable). The markup after clicks
// and keys is compared in tests/behaviour/swatch-group.test.tsx. No colour or font literal appears here: npm run
// verify scans this file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { Swatch, SwatchGroup, type SwatchGroupFields } from "@/components/ui/Swatch";
import {
  byId,
  declarations,
  demo,
  editMarkup,
  expectComponentParity,
  expectTemplateParity,
  fixtureArgs,
  LANGS,
  MESSAGES,
  previewCell,
  previewCells,
  previewWording,
  renderPreview,
  renderReact,
  renderTemplate,
  required,
  TEMPLATE_FIXTURES,
  templateWording,
  withRestAsContents,
  withTabStopOnFirstAvailable,
  type Lang,
  type TemplateCall,
} from "../component-parity.ts";
import { swatchGroupProps, swatchProps } from "@/components/ds-preview/demo/props/swatch";

const pierreVive = byId(demo.collections, "pierre-vive", "collection");
const kore = byId(demo.collections, "kore", "collection");
const giant = byId(demo.collections, "giant", "collection");
const sensiTerre = byId(demo.collections, "sensiterre", "collection");
const [loire, orval, morvan] = pierreVive.colours;

/** Trace, the preview's confirmed unavailable surface, with its own material image. */
const trace = {
  id: "trace",
  name: "Trace",
  swatch: required(pierreVive.material?.loire.trace.swatch, "pierre-vive material loire trace"),
  status: "unavailable",
};
/** An unknown option without a note of its own. */
const unknown = { id: "other", name: { el: "Άλλη επιφάνεια Kronos", en: "Another Kronos surface" }, swatch: null, status: "unknown" };

function swatchStress(lang: Lang): readonly TemplateCall[] {
  return [
    {
      label: "a long Greek name with characters the template escapes, large",
      args: [{ id: "petra", name: "Γκρι ανοιχτό «Πέτρα» & άμμος <ματ> 'Β' \"παλαιωμένο\"", swatch: loire.swatch }, { lang, size: "lg" }],
    },
    {
      label: "unavailable with a note of its own, chosen",
      args: [{ ...trace, note: { el: "[Δοκιμή] Όχι σε 120×120", en: "[Test] Not in 120×120" } }, { lang, checked: true }],
    },
    {
      label: "unknown with a material image and its note",
      args: [{ ...unknown, swatch: orval.swatch, note: { el: "Κατόπιν ερωτήματος", en: "On request" } }, { lang }],
    },
    { label: "documented without a material image: an empty chip, never a painted one", args: [{ ...morvan, swatch: null }, { lang }] },
    { label: "unavailable without a material image, small", args: [{ ...trace, swatch: null }, { lang, size: "sm" }] },
    { label: "small, keyboard focus", args: [loire, { lang, size: "sm", state: "is-focus" }] },
  ];
}

describe.each(LANGS)("Swatch in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.swatch(lang), ...swatchStress(lang)])("has tpl.swatch's markup: $label", ({ args }) => {
    expectTemplateParity("swatch", args, <Swatch {...swatchProps(args)} />, lang);
  });

  it("writes «Κατόπιν ερωτήματος» under an unknown option without a note, as the template does when given it", () => {
    const system = renderTemplate("swatch", { ...unknown, note: MESSAGES[lang].ds.onRequest }, { lang });
    expectComponentParity(system, renderReact(<Swatch {...swatchProps([unknown, { lang }])} />, { locale: lang }), templateWording(lang));
  });
});

/** The original's group as the site writes it: its rest, when it has one, as display: contents from the start. */
function siteGroup(system: string): string {
  return JSDOM.fragment(system).querySelector(".ad-swatches__rest") ? withRestAsContents(system) : system;
}

function renderGroup(props: SwatchGroupFields, lang: Lang): string {
  return renderReact(<SwatchGroup {...props} />, { locale: lang });
}

/** Giant's eight textures, SensiTerre's six and Kore's six: twenty options with material images. */
const MANY = [...giant.colours, ...sensiTerre.colours, ...kore.colours];

function groupStress(lang: Lang): readonly TemplateCall[] {
  return [
    { label: "Kore, Forest selected: the preview's third group", args: [kore.colours, { lang, checked: "forest" }] },
    { label: "an empty legend: the template's default word", args: [pierreVive.colours, { lang, legend: "", checked: "brionne" }] },
    { label: "the chosen option past the maximum, waiting in the hidden rest", args: [giant.colours, { lang, max: 3, checked: "essence-ambre" }] },
    { label: "a maximum of all the options: no rest, no button", args: [giant.colours, { lang, max: 8, checked: "materia-seta" }] },
    { label: "twenty options, ten shown", args: [MANY, { lang, max: 10, checked: "rocks-porfido", size: "lg" }] },
    {
      label: "small chips, long Greek names and a legend with characters the template escapes",
      args: [
        [
          { id: "petra", name: "Γκρι ανοιχτό «Πέτρα» & άμμος <ματ>", swatch: loire.swatch },
          { id: "terracotta", name: "Ανοιχτό καφέ 'Τερακότα' \"παλαιωμένο\"", swatch: orval.swatch },
        ],
        { lang, size: "sm", legend: "[Δοκιμή] «Επένδυση» & <πλαίσιο>", checked: "terracotta" },
      ],
    },
    {
      label: "a finish with its note, an unavailable one and an unknown one",
      args: [
        [
          { id: "morvan-noble", name: "Morvan Noble", swatch: morvan.swatch, status: "documented", note: { el: "[Δοκιμή] Όπως στη φωτογραφία", en: "[Test] As photographed" } },
          trace,
          { ...unknown, note: { el: "Κατόπιν ερωτήματος", en: "On request" } },
        ],
        { lang, legend: "[Δοκιμή] Επιφάνεια", checked: "morvan-noble" },
      ],
    },
  ];
}

describe.each(LANGS)("SwatchGroup in %s", (lang) => {
  it.each([...TEMPLATE_FIXTURES.swatchGroup(lang), ...groupStress(lang)])("has tpl.swatchGroup's markup: $label", ({ args }) => {
    expectComponentParity(siteGroup(renderTemplate("swatchGroup", ...args)), renderGroup(swatchGroupProps(args), lang), templateWording(lang));
  });

  it("chooses the first option that can be chosen when the view chooses none, past an unavailable first option", () => {
    const list = [trace, loire, orval];
    const system = renderTemplate("swatchGroup", list, { lang, checked: loire.id });
    const { defaultValue, ...props } = swatchGroupProps([list, { lang }]);
    expect(defaultValue).toBeUndefined();
    expectComponentParity(system, renderGroup(props, lang), templateWording(lang));
  });

  it("puts the tab stop on the first available option when nothing is chosen, where the original design package writes none", () => {
    const args = [pierreVive.colours, { lang, checked: "" }];
    const system = renderTemplate("swatchGroup", ...args);
    expect(system).not.toContain('tabindex="0"');
    expectComponentParity(withTabStopOnFirstAvailable(system), renderGroup(swatchGroupProps(args), lang), templateWording(lang));
  });

  it("puts the tab stop on the first available option when the chosen one is unavailable", () => {
    const args = [[loire, trace, orval], { lang, checked: trace.id }];
    const system = renderTemplate("swatchGroup", ...args);
    expectComponentParity(withTabStopOnFirstAvailable(system), renderGroup(swatchGroupProps(args), lang), templateWording(lang));
  });

  it("shows all of eight options or fewer when the view gives no maximum", () => {
    const args = [giant.colours, { lang, checked: "nativa-aurum-vena" }];
    const props = { ...swatchGroupProps(args), max: undefined };
    expectComponentParity(renderTemplate("swatchGroup", ...args), renderGroup(props, lang), templateWording(lang));
  });

  it("shows the first eight of more than eight options, then «Εμφάνιση όλων (n)», when the view gives no maximum", () => {
    const args = [MANY, { lang, checked: "nativa-aurum-vena", max: 8 }];
    const props = { ...swatchGroupProps(args), max: undefined };
    expectComponentParity(siteGroup(renderTemplate("swatchGroup", ...args)), renderGroup(props, lang), templateWording(lang));
  });

  it.each([0, -1, 2.5, Number.NaN])("refuses a maximum of %s options", (max) => {
    const props = { ...swatchGroupProps([giant.colours, { lang }]), max };
    expect(() => renderGroup(props, lang)).toThrow(RangeError);
  });

  it("renders nothing for a group without options", () => {
    expect(renderGroup({ options: [] }, lang)).toBe("");
  });
});

interface PreviewCase {
  readonly label: string;
  /** The preview's tpl.swatch calls in the cell, in Greek, as the preview makes them. */
  readonly calls: readonly (readonly unknown[])[];
}

/** The preview's Default swatch: Loire on Noble, the swatch fixture's. */
const previewLoire = fixtureArgs("swatch", "el", "default")[0];
/** The preview's unavailable note, its own copy: a size the source does not offer Trace in. */
const PREVIEW_NOTE = "Όχι σε 120×120";

const PREVIEW_CASES: readonly PreviewCase[] = [
  { label: "Default", calls: [[previewLoire, {}]] },
  { label: "Hover", calls: [[previewLoire, { state: "is-hover" }]] },
  { label: "Focus", calls: [[previewLoire, { state: "is-focus" }]] },
  { label: "Selected", calls: [[previewLoire, { checked: true }]] },
  { label: "Confirmed unavailable", calls: [[{ ...trace, note: PREVIEW_NOTE }, {}]] },
  {
    label: "Unknown: ask, don’t guess",
    calls: [[{ id: "other", name: "Άλλη επιφάνεια", status: "unknown", note: MESSAGES.el.ds.onRequest }, {}]],
  },
  { label: "Sizes: sm 32 · md 48 · lg 64", calls: [[previewLoire, { size: "sm" }], [previewLoire, {}], [previewLoire, { size: "lg" }]] },
];

/** The swatches a preview cell holds: the cell wraps them in a radiogroup that only the preview draws. */
function cellSwatches(label: string): string {
  const group = JSDOM.fragment(previewCell(previewCells("Swatch"), label).html).querySelector('[role="radiogroup"]');
  if (!group) throw new Error(`The Swatch preview's cell "${label}" has no radiogroup`);
  return group.innerHTML;
}

/** The preview's option groups: four swatch groups, then Fantini Nostromo's finishes by name. */
function previewGroups(): readonly Element[] {
  return [...JSDOM.fragment(renderPreview("Swatch")).querySelectorAll("fieldset.ad-optiongroup")];
}

/** A preview group's legend, without the output it ends with. */
function legendText(fieldset: Element): string {
  const legend = fieldset.querySelector(":scope > legend");
  const words = legend?.firstChild?.textContent?.trim();
  if (!words) throw new Error("A preview group has no legend text");
  return words;
}

/** The template fixtures and call that the preview's four swatch groups make, in order, with the preview's legends. */
const PREVIEW_GROUP_ARGS: readonly (readonly unknown[])[] = [
  fixtureArgs("swatchGroup", "el", "Pierre Vive's colours on Noble, large, Orval selected"),
  fixtureArgs("swatchGroup", "el", "SensiTerre, Mattone selected"),
  [kore.colours, { lang: "el", checked: "forest" }],
  fixtureArgs("swatchGroup", "el", "Giant: eight textures, the first six visible"),
];

const STYLED_PROPERTIES: ReadonlySet<string> = new Set(["border", "padding", "gap"]);

/** Removes a style the preview alone writes; throws when it sets anything but borders, padding and gap. */
function removePreviewStyle(element: Element): void {
  const style = element.getAttribute("style") ?? "";
  const properties = declarations(style).map((declaration) => declaration.property);
  if (properties.length === 0 || properties.some((property) => !STYLED_PROPERTIES.has(property))) {
    throw new Error(`Expected the preview's border, padding and gap, not "${style}"`);
  }
  element.removeAttribute("style");
}

/**
 * The preview's Fantini Nostromo group as the site writes a group of names: the original's segmented control inside
 * the swatch group's option group. The preview gives the control inline borders, padding and gap that no template
 * writes, adds a caption about the demo, and keeps a note in the legend's output, which it leaves out of bindRadios's
 * reach (no data-ad-output); the site writes the choice there and names the radiogroup by its legend, as
 * tpl.swatchGroup does, where the preview gives it an aria-label. Throws unless it finds each of these.
 */
function asSiteNamesGroup(html: string): string {
  return editMarkup(html, (fragment) => {
    const fieldset = fragment.firstElementChild;
    const legend = fieldset?.querySelector(":scope > legend");
    const output = legend?.querySelector(":scope > output");
    const group = fieldset?.querySelector(':scope > .ad-segmented[role="radiogroup"][aria-label]');
    const caption = fieldset?.querySelector(":scope > p.ad-caption:last-child");
    const radios = [...(group?.querySelectorAll(':scope > [role="radio"]') ?? [])];
    const chosen = radios.filter((radio) => radio.getAttribute("aria-checked") === "true");
    if (!legend || !output || !group || !caption || chosen.length !== 1) {
      throw new Error(`Expected the preview's group of names, not: ${html.slice(0, 120)}`);
    }
    [group, ...radios].forEach(removePreviewStyle);
    caption.remove();
    output.textContent = chosen[0].textContent;
    legend.id = "sw-1000";
    group.removeAttribute("aria-label");
    group.setAttribute("aria-labelledby", legend.id);
  });
}

describe("the Swatch preview (Greek, as the preview is written)", () => {
  it("is covered cell by cell", () => {
    expect(previewCells("Swatch").map((cell) => cell.label)).toEqual(PREVIEW_CASES.map((item) => item.label));
  });

  it.each(PREVIEW_CASES)("$label has the preview's swatches", ({ label, calls }) => {
    const element = (
      <>
        {calls.map((args, index) => (
          <Swatch key={index} {...swatchProps(args)} />
        ))}
      </>
    );
    expectComponentParity(cellSwatches(label), renderReact(element, { locale: "el" }), previewWording("el"));
  });

  it("has four swatch groups and a group of names", () => {
    expect(previewGroups()).toHaveLength(PREVIEW_GROUP_ARGS.length + 1);
  });

  it.each(PREVIEW_GROUP_ARGS.map((args, index) => ({ args, index })))("has the preview's swatch group $index", ({ args, index }) => {
    const fieldset = previewGroups()[index];
    const props = { ...swatchGroupProps(args), legend: legendText(fieldset) };
    expectComponentParity(siteGroup(fieldset.outerHTML), renderGroup(props, "el"), previewWording("el"));
  });

  it("lists Fantini Nostromo's finishes by name, in the original design package's segmented control, with the legend repeating the choice", () => {
    const fieldset = previewGroups()[PREVIEW_GROUP_ARGS.length];
    const radios = [...fieldset.querySelectorAll('[role="radio"]')];
    const options = radios.map((radio, index) => ({ value: String(index), name: radio.textContent ?? "", swatch: null }));
    const chosen = radios.findIndex((radio) => radio.getAttribute("aria-checked") === "true");
    const props = { legend: legendText(fieldset), options, defaultValue: String(chosen) };
    expectComponentParity(asSiteNamesGroup(fieldset.outerHTML), renderGroup(props, "el"), previewWording("el"));
  });
});
