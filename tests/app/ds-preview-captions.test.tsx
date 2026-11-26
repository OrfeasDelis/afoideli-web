// A control that does nothing on its preview page says so next to it, since every control of the site works or states
// its limitation next to it. In the original design package's previews the enquiry actions raise the demo toast
// «Δοκιμαστικό: εδώ ανοίγει η φόρμα αιτήματος…» (design-system/vendor/components/bundle.js, line 781); on the route,
// where no preview has an enquiry form, an enquiry action given no form's address is the original's button without the
// toast. Every enquiry action a page renders without an address is recorded as the page renders, so a page that adds
// one is checked without a change here. The other controls that do nothing on their page are listed below: specimens of
// a state, header buttons that name a drawer the page does not hold, an opener whose sheet is shown open, a load-more
// button with nothing to load. For each control, a sentence quotes its label as the page shows it, in the page's
// language, and ends by saying that here it does nothing; the sentence sits in the part of the page that holds the
// control (the child of <main> it is in) or in the part right after it, as the Downloads caption follows its two lists
// (tests/app/control-statement.ts). This list is the fast check; tests/e2e/ds-preview-controls.spec.ts acts on every
// control of every page and holds each one that changes nothing to the same rule. No colour or font literal appears
// here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import type { EnquiryActionProps } from "@/components/ui/Button";
import { findPreview, PREVIEWS, type PreviewName } from "../../components/ds-preview/index.ts";
import { routing, type Locale } from "../../i18n/routing.ts";
import { MESSAGES, renderReact } from "../parity/render-react.tsx";
import { controlStatement } from "./control-statement.ts";

interface RecordedEnquiry {
  readonly enquiryHref?: string;
  readonly label: ReactNode;
}

/** The enquiry actions rendered since the last page was rendered, with what each was given. */
const recorded = vi.hoisted((): { readonly enquiries: RecordedEnquiry[] } => ({ enquiries: [] }));

// The component library's buttons as they are, except that each enquiry action reports what it was given as it renders.
vi.mock("@/components/ui/Button", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/components/ui/Button")>();
  return {
    ...original,
    EnquiryAction: (props: EnquiryActionProps): ReactElement => {
      recorded.enquiries.push({ enquiryHref: props.enquiryHref, label: props.children });
      return original.EnquiryAction(props);
    },
  };
});

type Words = (typeof MESSAGES)[Locale];

/** Controls that do nothing on a page, by their labels in the page's language. */
interface InertControls {
  /** Where they sit, when a control of the same label works elsewhere on the page: the elements this selector finds. */
  readonly within?: string;
  readonly labels: (words: Words) => readonly string[];
}

/** The Button preview's shortened save label, its own words, which stay in its Greek (ButtonPreview.tsx). */
const SHORT_SAVE = "Προσθήκη στη λίστα";

/** Each page's other controls that do nothing there. */
const OTHER_INERT_CONTROLS: Readonly<Partial<Record<PreviewName, readonly InertControls[]>>> = {
  // The specimens of the buttons' states: no form, item, file or drawer stands behind them, as in the original preview.
  button: [
    {
      labels: ({ ds, tpl }) => [
        ds.requestSamples,
        tpl.enquiryForm.sending,
        tpl.infoPanel.askAbout.replace("{name}", "Highline"),
        ds.save,
        SHORT_SAVE,
        ds.saved,
        ds.download,
        ds.search,
        ds.menu,
        `${ds.shortlist}, 3`,
      ],
    },
  ],
  // Every header's saved-list and menu buttons: the page holds no drawer with the ids they name.
  "site-header": [{ labels: ({ ds }) => [ds.shortlist, ds.menu] }],
  // Each phone's saved-list button, and the menu buttons of the closed and the open phone: the live phone's opens its
  // navigation.
  "mobile-nav": [{ labels: ({ ds }) => [ds.shortlist] }, { within: ".ad-frame:nth-child(-n+2)", labels: ({ ds }) => [ds.menu] }],
  // The states row: each swatch alone in a group of its own, showing one state or size. The groups below it work.
  swatch: [{ within: ".ad-demo-row", labels: () => ["Loire", "Άλλη επιφάνεια"] }],
  // «Κλείστε ραντεβού» (ds.visit), the panel's visit link, which leads to "#"; the original's raises its demo toast.
  "info-panel": [{ labels: ({ ds }) => [ds.visit] }],
  // The module's save button, markup that nothing wires: only the gallery draws the module, since the site's kitchen
  // collections have their own layout (components/ui/CompositionModule/CompositionModule.tsx).
  "composition-module": [{ labels: ({ ds }) => [ds.save] }],
  // The saved list's «Αίτημα για τις επιλογές», which leads to "#": the page has no enquiry form.
  shortlist: [{ labels: ({ ds }) => [ds.sendList] }],
  // The preview's own load-more button under its listing footer: nothing more loads. And the phone's «Φίλτρα», whose
  // sheet the phone shows open: the listings above open theirs.
  "filter-bar": [{ labels: () => ["Εμφάνιση 24 ακόμη"] }, { within: ".ad-frame", labels: ({ ds }) => [ds.filters] }],
};

interface RenderedPage {
  readonly page: DocumentFragment;
  /** The labels of the enquiry actions the page rendered without an enquiry form's address. */
  readonly unaddressed: readonly string[];
}

/** Renders a page of the route as the server renders it, recording its enquiry actions. */
function renderPage(name: PreviewName, locale: Locale): RenderedPage {
  const preview = findPreview(name);
  if (preview === undefined) throw new Error(`No preview page ${name}`);
  const { Page } = preview;
  recorded.enquiries.splice(0);
  const html = renderReact(<Page locale={locale} />, { locale });
  const unaddressed = recorded.enquiries
    .splice(0)
    .filter(({ enquiryHref }) => enquiryHref === undefined)
    .map(({ label }) => {
      if (typeof label !== "string") throw new Error(`An enquiry action on ${name} is labelled by markup, not by text`);
      return label;
    });
  return { page: JSDOM.fragment(html), unaddressed };
}

const collapsed = (text: string): string => text.replace(/[ \t\r\n]+/g, " ").trim();

/** The page's buttons and links named by this label (an aria-label or a text they show), inside `within` if given. */
function controlsLabelled(page: DocumentFragment, label: string, within?: string): readonly Element[] {
  const parts: readonly ParentNode[] = within === undefined ? [page] : [...page.querySelectorAll(within)];
  return parts.flatMap((part) => [...part.querySelectorAll("button, a")]).filter((control) => controlStatement(control).names.includes(label));
}

/** What is wrong with the page's inert controls: one line per label with no control, or a control not stated. */
function unstatedControls(page: DocumentFragment, { labels, within }: { readonly labels: readonly string[]; readonly within?: string }): readonly string[] {
  return labels.flatMap((label) => {
    const controls = controlsLabelled(page, label, within);
    if (controls.length === 0) return [`no button or link shows «${label}»${within === undefined ? "" : ` in ${within}`}`];
    return controls
      .filter((control) => !controlStatement(control).quoted.includes(label))
      .map(() => `«${label}» does nothing and says nothing next to it`);
  });
}

const PAGE_NAMES: readonly PreviewName[] = PREVIEWS.map(({ name }) => name);

describe.each(routing.locales)("controls that do nothing on the preview pages in %s", (locale) => {
  it.each(PAGE_NAMES)("%s says next to each of them, in the page's words, that here it does nothing", (name) => {
    const { page, unaddressed } = renderPage(name, locale);
    const others = (OTHER_INERT_CONTROLS[name] ?? []).map(({ labels, within }) => ({ labels: labels(MESSAGES[locale]), within }));
    const groups = [{ labels: unaddressed }, ...others];
    expect(groups.flatMap((group) => unstatedControls(page, { ...group, labels: [...new Set(group.labels)] }))).toEqual([]);
  });

  it("names the Downloads buttons as the page labels them, «Λήψη» as well as «Αίτημα»", () => {
    const { ds } = MESSAGES[locale];
    const caption = collapsed(renderPage("downloads", locale).page.querySelector(".ad-cols + .ad-caption")?.textContent ?? "");
    expect(caption).toContain(`«${ds.download}» downloads the real Kore & More PDF`);
    expect(caption).toContain(`«${ds.request}»`);
  });
});

describe("the enquiry actions recorded", () => {
  it("are those the pages render with no enquiry form: Downloads', InfoPanel's, RangeExplorer's, ShowroomCard's and the module's", () => {
    const withUnaddressed = PAGE_NAMES.filter((name) => renderPage(name, "el").unaddressed.length > 0);
    expect(withUnaddressed).toEqual(["composition-module", "downloads", "info-panel", "range-explorer", "showroom-card"]);
  });
});
