// The parts of the parity harness (component-parity.ts) that the component library's tests need. Markup compares with
// the original's behaviour hooks left out (attributes.ts), images by the original package's file they show
// (images.ts), the original's strings in the site's wording (wording.ts), and against the original's previews as well
// as its templates (previews.ts); React renders as a page does (render-react.tsx). The site's deliberate differences
// from the original's markup (site-markup.ts) change exactly what they name and refuse anything else. No colour or
// font literal appears here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import Image from "next/image";
import { describe, expect, it } from "vitest";
import grInk from "@/design-system/vendor/assets/Logos/afoideli-logo-gr-ink.svg";
import {
  CSS_SELECTED_ATTRIBUTES,
  demo,
  expectComponentParity,
  isBehaviourHook,
  MESSAGES,
  PAGE_NAV_SPACING,
  previewCell,
  previewCells,
  previewWording,
  renderPreview,
  renderReact,
  renderReactPage,
  renderTemplate,
  required,
  reword,
  systemWord,
  templateWording,
  unlabelledMediaWording,
  withEnquiryLinks,
  withoutPageSpacing,
} from "./component-parity.ts";
import { demoImage } from "@/components/ds-preview/demo/assets";

/** Pierre Vive's living room, a context photograph: /_blob/<id> in the demo, pv-orval-living.webp in the vendor. */
const hero = required(demo.collections[0].media.hero, "pierre-vive media.hero");
const heroView = required(demoImage(hero.src, "Σαλόνι"), "hero image view");

describe("behaviour hooks", () => {
  it("are the data-* attributes that bundle.css never selects on", () => {
    expect([...CSS_SELECTED_ATTRIBUTES].sort()).toEqual([
      "aria-busy", "aria-checked", "aria-current", "aria-disabled", "aria-expanded", "aria-invalid", "aria-pressed",
      "aria-selected", "colspan", "data-count", "disabled", "hidden",
    ]);
    for (const name of ["data-ad-save", "data-id", "data-sort-name", "data-label-on", "data-lang", "data-nimg"]) {
      expect(isBehaviourHook(name), name).toBe(true);
    }
    for (const name of ["data-count", "aria-pressed", "hidden", "class", "style", "role", "tabindex"]) {
      expect(isBehaviourHook(name), name).toBe(false);
    }
  });

  it("do not count in a component comparison, while every attribute bundle.css selects on still does", () => {
    const system =
      '<button type="button" class="ad-savebtn" data-ad-save="{&quot;id&quot;:&quot;kore&quot;}" aria-pressed="false" ' +
      'data-label-on="x" data-label-off="y"></button>';
    expect(() => expectComponentParity(system, '<button type="button" class="ad-savebtn" aria-pressed="false"></button>')).not.toThrow();
    expect(() => expectComponentParity(system, '<button type="button" class="ad-savebtn" aria-pressed="true"></button>')).toThrow();
    const count = '<span class="ad-count" data-ad-count data-count="0">0</span>';
    expect(() => expectComponentParity(count, '<span class="ad-count" data-count="0">0</span>')).not.toThrow();
    expect(() => expectComponentParity(count, '<span class="ad-count">0</span>')).toThrow();
  });
});

describe("images", () => {
  const positioned = { objectPosition: "50% 62%" };

  it("compare next/image's <img> with the original design package's by the vendored file it shows", () => {
    const react = renderReact(
      <Image src={heroView.src} alt="Σαλόνι" width={heroView.width} height={heroView.height} style={positioned} />,
      { locale: "el" },
    );
    // What next/image adds, and the comparison sets aside: the optimizer's address and its srcset, async decoding, its
    // marker, the intrinsic size and the style that hides alt text while the file loads.
    for (const added of ["/_next/image?url=", "srcSet=", 'decoding="async"', 'data-nimg="1"', 'width="1091"', "transparent"]) {
      expect(react).toContain(added);
    }
    const system = `<img src="${hero.src}" alt="Σαλόνι" loading="lazy" style="object-position:50% 62%">`;
    expect(() => expectComponentParity(system, react)).not.toThrow();
  });

  it("still tell apart another file, another alt text, another position, and lazy from eager loading", () => {
    const react = renderReact(
      <Image src={heroView.src} alt="Σαλόνι" width={heroView.width} height={heroView.height} style={positioned} />,
      { locale: "el" },
    );
    const otherFile = required(demo.collections[0].media.bath, "pierre-vive media.bath").src;
    const variants = [
      `<img src="${otherFile}" alt="Σαλόνι" loading="lazy" style="object-position:50% 62%">`,
      `<img src="${hero.src}" alt="Καθιστικό" loading="lazy" style="object-position:50% 62%">`,
      `<img src="${hero.src}" alt="Σαλόνι" loading="lazy" style="object-position:50% 55%">`,
      `<img src="${hero.src}" alt="Σαλόνι" style="object-position:50% 62%">`,
    ];
    for (const system of variants) expect(() => expectComponentParity(system, react), system).toThrow();
  });

  it("know a vendored file by the address a Next.js build gives it too, content hash and all", () => {
    const built =
      '<img alt="Σαλόνι" loading="lazy" width="1091" height="1327" decoding="async" data-nimg="1" style="color:transparent" ' +
      'src="/_next/image?url=%2F_next%2Fstatic%2Fmedia%2Fpv-orval-living.1v17p-j6ste5a.webp&amp;w=3840&amp;q=75">';
    expect(() => expectComponentParity(`<img src="${hero.src}" alt="Σαλόνι" loading="lazy">`, built)).not.toThrow();
  });

  it("read loading=eager as the default it is: the original design package's eager image has no loading attribute", () => {
    const react = renderReact(
      <Image src={heroView.src} alt="" width={heroView.width} height={heroView.height} loading="eager" />,
      { locale: "en" },
    );
    expect(() => expectComponentParity(`<img src="${hero.src}" alt="">`, react)).not.toThrow();
    expect(() => expectComponentParity(`<img src="${hero.src}" alt="" loading="lazy">`, react)).toThrow();
  });

  it("drop a width and height that state the file's own size, and compare a display size such as the logo's", () => {
    const system = `<img src="${demo.logo.grInk}" alt="" width="168" height="41">`;
    const display = renderReact(<Image src={grInk} alt="" width={168} height={41} loading="eager" />, { locale: "el" });
    const intrinsic = renderReact(<Image src={grInk} alt="" loading="eager" />, { locale: "el" });
    expect(() => expectComponentParity(system, display)).not.toThrow();
    expect(() => expectComponentParity(system, intrinsic)).toThrow(/width="168"/);
  });
});

describe("inline styles", () => {
  it("take the original design package's per-instance parameters as the templates write them (components/ui/css-properties.d.ts)", () => {
    const assist = renderTemplate("assist", { lang: "el" });
    const stack = JSDOM.fragment(assist).querySelector(".ad-stack");
    expect(stack?.getAttribute("style")).toBe("--ad-stack:8px");
    const react = renderReact(<div className="ad-stack" style={{ "--ad-stack": "8px" }} />, { locale: "el" });
    expect(() => expectComponentParity('<div class="ad-stack" style="--ad-stack:8px"></div>', react)).not.toThrow();
    const logo = renderReact(<div className="ad-logo-zone" style={{ "--ad-x": "14px", "--ad-logo-w": "120px" }} />, { locale: "en" });
    expect(logo).toBe('<div class="ad-logo-zone" style="--ad-x:14px;--ad-logo-w:120px"></div>');
  });
});

describe("renderReactPage", () => {
  it("renders as a page does: what React hoists, an eager image's preload, goes to <head>, not into the markup", () => {
    const page = renderReactPage(
      <div className="ad-media ad-media--3x2">
        <Image src={heroView.src} alt="" width={heroView.width} height={heroView.height} loading="eager" />
      </div>,
      { locale: "el" },
    );
    expect(page.head).toMatch(/^<link rel="preload" as="image"/);
    expect(page.body).toMatch(/^<div class="ad-media ad-media--3x2"><img [^>]*><\/div>$/);
    expect(renderReact(<p>x</p>, { locale: "en" })).toBe("<p>x</p>");
  });
});

describe("the site's wording of the original design package's strings", () => {
  // One action has one name, by the owner's decision: «Κλείστε ραντεβού» / "Book a visit" for every visit, «Αίτημα» /
  // "Enquiry" throughout. So the register replaces the original's visit action in both languages and its English
  // "Request", beside the availability sentence; the Greek replacements are these two, and nothing else differs from
  // the original's words.
  it("replaces in a template's markup only what the register replaces", () => {
    expect(templateWording("en").map.get("Υποκατηγορίες")).toBe("Subcategories");
    expect(templateWording("en").map.get(systemWord("en", "availability"))).toBe(MESSAGES.en.ds.availability);
    expect(templateWording("en").map.get(systemWord("en", "visit"))).toBe(MESSAGES.en.ds.visit);
    expect(templateWording("en").map.get(systemWord("en", "request"))).toBe(MESSAGES.en.ds.request);
    expect([...templateWording("el").map]).toEqual([
      [systemWord("el", "visit"), MESSAGES.el.ds.visit],
      [systemWord("el", "availability"), MESSAGES.el.ds.availability],
    ]);
  });

  it("reads a preview, which the original design package writes in Greek only, through every registered string", () => {
    const english = previewWording("en").map;
    expect(english.get("Ελέγξτε τα παρακάτω:")).toBe(MESSAGES.en.tpl.enquiryForm.errorSummaryTitle);
    expect(english.get("Ζητήστε δείγματα")).toBe(MESSAGES.en.ds.requestSamples);
    expect(english.get(systemWord("el", "availability"))).toBe(MESSAGES.en.ds.availability);
    expect(english.get(systemWord("el", "visit"))).toBe(MESSAGES.en.ds.visit);
    expect([...previewWording("el").map]).toEqual([
      [systemWord("el", "visit"), MESSAGES.el.ds.visit],
      [systemWord("el", "availability"), MESSAGES.el.ds.availability],
    ]);
  });

  it("rewords whole text and whole attribute values only, and refuses a string that messages word in two ways", () => {
    const english = previewWording("en");
    expect(reword('<p class="ad-notice__title">Ελέγξτε τα παρακάτω:</p><button aria-label="Αναζήτηση">Αναζήτηση στο site</button>', english)).toBe(
      '<p class="ad-notice__title">Please check the following:</p><button aria-label="Search">Αναζήτηση στο site</button>',
    );
    // Every original string has one wording («Αίτημα» is "Enquiry" throughout), so the refusal is shown on a made-up
    // wording that holds a string worded two ways.
    expect(reword("<h2>Αίτημα</h2>", english)).toBe("<h2>Enquiry</h2>");
    expect(english.ambiguous.size).toBe(0);
    expect(() => reword("<h2>Αίτημα</h2>", { map: new Map(), ambiguous: new Set(["Αίτημα"]) })).toThrow(/Αίτημα/);
    expect(reword("<h2>Αίτημα</h2>", previewWording("el"))).toBe("<h2>Αίτημα</h2>");
  });

  it("reads, for a template that leaves its image unlabelled, only the Greek missing-image label otherwise, in English", () => {
    const greek = systemWord("el", "imagePending");
    const added = [...unlabelledMediaWording("en").map].filter(([from]) => !templateWording("en").map.has(from));
    expect(added).toEqual([[greek, MESSAGES.en.ds.imagePending]]);
    expect([...unlabelledMediaWording("el").map]).toEqual([...templateWording("el").map]);
  });
});

describe("the documented differences from the original design package's markup", () => {
  it("write each enquiry button the selector finds as a link to the form, with its classes and content", () => {
    const system =
      '<div><button type="button" class="ad-btn ad-btn--ghost" data-ad-enquire="document">Αίτημα<span class="ad-sr">: X</span></button></div>';
    expect(withEnquiryLinks(system, "button.ad-btn", "#enquiry")).toBe(
      '<div><a class="ad-btn ad-btn--ghost" href="#enquiry">Αίτημα<span class="ad-sr">: X</span></a></div>',
    );
  });

  it("refuse an enquiry selector that finds nothing, or finds anything but a button", () => {
    expect(() => withEnquiryLinks("<div></div>", "button", "#enquiry")).toThrow(/Nothing matches/);
    expect(() => withEnquiryLinks('<a class="ad-btn" href="#">x</a>', ".ad-btn", "#enquiry")).toThrow(/not a <button>/);
  });

  it("take off only the inline spacing that the site's classes carry instead, and refuse any other style or more than one element", () => {
    const row = (style: string): string => `<nav class="ad-pagenav" style="${style}"></nav>`;
    expect(withoutPageSpacing(row(PAGE_NAV_SPACING.style), PAGE_NAV_SPACING)).toBe('<nav class="ad-pagenav"></nav>');
    expect(() => withoutPageSpacing(row("margin-top:32px"), PAGE_NAV_SPACING)).toThrow(/M-11/);
    expect(() => withoutPageSpacing(`${row(PAGE_NAV_SPACING.style)}<p></p>`, PAGE_NAV_SPACING)).toThrow(/one element/);
  });
});

describe("previews", () => {
  it("run a component's preview.html on the vendored bundle.js and give each state it documents", () => {
    const feedback = previewCells("Feedback");
    expect(feedback).toHaveLength(6);
    expect(feedback[0]).toMatchObject({ title: "", label: "Error summary · red border, icon and words (never colour alone)" });
    expect(feedback[0].html).toMatch(/^<div class="ad-notice ad-notice--error"><svg class="ad-icon"/);
  });

  it("name each cell by its row and label, and refuse a name that is not unique", () => {
    const button = previewCells("Button");
    expect(button).toHaveLength(16);
    expect(previewCell(button, "Disabled", "Secondary").html).toBe(
      '<button type="button" class="ad-btn ad-btn--secondary" disabled="">Καθαρισμός φίλτρων</button>',
    );
    expect(() => previewCell(button, "Disabled")).toThrow(/2 cells/);
    expect(() => previewCell(button, "Pressed", "Primary")).toThrow(/0 cells/);
    expect(renderPreview("Button")).toContain('class="ad-inverse"');
  });
});
