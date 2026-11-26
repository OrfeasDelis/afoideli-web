// Button, IconButton, ArrowLink, InlineLink and EnquiryAction (components/ui/Button). The original design package has
// no template for them, so they are compared with the markup its Button preview writes, every state of its three rows
// and the arrow link of its row on ink, and with the buttons its templates write (assist, downloads, showroom card,
// enquiry form, swatch group, range explorer), so that the props cover each use. The templates' enquiry buttons are
// EnquiryAction without the form's address; the component tests compare its link form. A button holds no string of
// its own: in English the preview's labels give the preview's markup unchanged, and the templates' labels come from
// messages. No colour or font literal appears here: npm run verify scans this file too.
import { JSDOM } from "jsdom";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { ArrowLink, Button, EnquiryAction, IconButton, InlineLink } from "@/components/ui/Button";
import {
  demo,
  expectComponentParity,
  fixtureArgs,
  LANGS,
  localize,
  MESSAGES,
  previewCell,
  previewCells,
  renderPreview,
  renderReact,
  renderTemplate,
  templateWording,
  type Lang,
  type TemplateName,
} from "../component-parity.ts";

interface PreviewCase {
  /** The start of the preview row's title. */
  readonly row: string;
  readonly label: string;
  readonly element: ReactElement;
}

const PREVIEW_CASES: readonly PreviewCase[] = [
  { row: "Primary", label: "Default", element: <Button variant="primary">Ζητήστε δείγματα</Button> },
  { row: "Primary", label: "Hover", element: <Button variant="primary" state="is-hover">Ζητήστε δείγματα</Button> },
  { row: "Primary", label: "Focus", element: <Button variant="primary" state="is-focus">Ζητήστε δείγματα</Button> },
  { row: "Primary", label: "Disabled", element: <Button variant="primary" disabled>Ζητήστε δείγματα</Button> },
  { row: "Primary", label: "Loading", element: <Button variant="primary" busy>Αποστολή…</Button> },
  { row: "Primary", label: "Large (52px) · contextual", element: <Button variant="primary" size="lg">Ζητήστε πληροφορίες για Highline</Button> },
  { row: "Secondary", label: "Default", element: <Button variant="secondary" icon="save">Προσθήκη στη λίστα επιλογών</Button> },
  { row: "Secondary", label: "Hover", element: <Button variant="secondary" icon="save" state="is-hover">Προσθήκη στη λίστα</Button> },
  { row: "Secondary", label: "Pressed (saved)", element: <Button variant="secondary" icon="save-filled" pressed>Στη λίστα επιλογών</Button> },
  { row: "Secondary", label: "Disabled", element: <Button variant="secondary" disabled>Καθαρισμός φίλτρων</Button> },
  { row: "Ghost", label: "Ghost", element: <Button variant="ghost" icon="download">Λήψη</Button> },
  { row: "Ghost", label: "Arrow link", element: <ArrowLink href="#">Όλα τα προϊόντα</ArrowLink> },
  {
    row: "Ghost",
    label: "Inline link",
    element: <p className="ad-body">{"Διαβάστε την "}<InlineLink href="#">πολιτική απορρήτου</InlineLink>.</p>,
  },
  { row: "Ghost", label: "Icon 44×44", element: <IconButton icon="search" label="Αναζήτηση" /> },
  { row: "Ghost", label: "Icon hover", element: <IconButton icon="menu" label="Μενού" state="is-hover" /> },
  { row: "Ghost", label: "Icon with count", element: <IconButton icon="save" label="Λίστα επιλογών, 3" count={3} /> },
];

/** The preview's row on ink: two .ad-btn links coloured by inline styles for the preview only, then an arrow link. */
function inkRow(): readonly Element[] {
  const row = JSDOM.fragment(renderPreview("Button")).querySelector(".ad-inverse");
  return row ? [...row.children] : [];
}

interface TemplateCase {
  readonly label: string;
  readonly template: TemplateName;
  readonly args: readonly unknown[];
  /** The buttons in the template's markup. */
  readonly selector: string;
  readonly elements: readonly ReactElement[];
}

function downloadButtons(lang: Lang): readonly ReactElement[] {
  const { ds } = MESSAGES[lang];
  return (demo.collections[0].downloads ?? []).map((download) => {
    const name = localize(download.label, lang);
    return download.status === "available" ? (
      <Button
        key={name}
        variant="secondary"
        className="ad-download__action"
        href={download.url}
        download
        icon="download"
        srSuffix={`: ${name}, ${download.type} ${download.size}`}
      >
        {ds.download}
      </Button>
    ) : (
      <EnquiryAction key={name} variant="ghost" className="ad-download__action" srSuffix={`: ${name}`}>
        {ds.request}
      </EnquiryAction>
    );
  });
}

function templateCases(lang: Lang): readonly TemplateCase[] {
  const { ds, tpl } = MESSAGES[lang];
  return [
    {
      label: "assist: a secondary link with an icon, and a ghost telephone link",
      template: "assist",
      args: fixtureArgs("assist", lang, "the assist block"),
      selector: ".ad-btnrow > .ad-btn",
      elements: [
        <Button key="visit" variant="secondary" href="#" icon="calendar">{ds.visit}</Button>,
        <Button key="phone" variant="ghost" href="tel:+302105772304" icon="phone">210 5772304</Button>,
      ],
    },
    {
      label: "downloads: a file to download and two enquiry actions, each completed by hidden text",
      template: "downloads",
      args: fixtureArgs("downloads", lang, "a collection: one hosted file, two on request"),
      selector: ".ad-download__action",
      elements: downloadButtons(lang),
    },
    {
      label: "showroomCard: an enquiry action, a secondary button with an icon",
      template: "showroomCard",
      args: fixtureArgs("showroomCard", lang, "peristeri"),
      selector: ".ad-btn",
      elements: [<EnquiryAction key="book" variant="secondary" icon="calendar">{ds.book}</EnquiryAction>],
    },
    {
      label: "enquiryForm: the large submit button, with its spinner before it is busy",
      template: "enquiryForm",
      args: fixtureArgs("enquiryForm", lang, "samples, two products attached, Kolonaki chosen"),
      selector: ".ad-btn",
      elements: [
        <Button key="submit" type="submit" variant="primary" size="lg" busy={false}>
          <span>{tpl.enquiryForm.submit}</span>
        </Button>,
      ],
    },
    {
      label: "swatchGroup: the ghost button that shows the rest, collapsed",
      template: "swatchGroup",
      args: fixtureArgs("swatchGroup", lang, "Giant: eight textures, the first six visible"),
      selector: ".ad-btn",
      elements: [
        <Button key="more" variant="ghost" className="ad-swatches__more" expanded={false}>
          {tpl.swatchGroup.showAll.replace("{count}", "8")}
        </Button>,
      ],
    },
    {
      label: "explorer: two block buttons, the second a toggle with an icon",
      template: "explorer",
      args: fixtureArgs("explorer", lang, "Loire on Noble"),
      selector: ".ad-btn",
      elements: [
        <Button key="samples" variant="primary" size="lg" block>{ds.requestSamples}</Button>,
        <Button key="save" variant="secondary" block icon="save" pressed={false}>{ds.save}</Button>,
      ],
    },
  ];
}

describe("the Button preview", () => {
  it("is covered cell by cell, each case naming one cell", () => {
    const cells = previewCells("Button");
    expect(new Set(PREVIEW_CASES.map(({ row, label }) => previewCell(cells, label, row)))).toHaveProperty("size", cells.length);
  });

  it("ends with a row on ink whose two buttons are coloured by the preview's inline styles, then an arrow link", () => {
    const row = inkRow();
    expect(row.map((element) => element.matches("a.ad-btn[style]"))).toEqual([true, true, false]);
    expect(row[2]?.matches("a.ad-arrowlink")).toBe(true);
  });
});

describe.each(LANGS)("the Button family in %s", (lang) => {
  it.each(PREVIEW_CASES)("$row · $label has the preview's markup", ({ row, label, element }) => {
    expectComponentParity(previewCell(previewCells("Button"), label, row).html, renderReact(element, { locale: lang }));
  });

  it("ArrowLink on ink has the preview's markup", () => {
    const arrow = inkRow()[2];
    expectComponentParity(arrow?.outerHTML ?? "", renderReact(<ArrowLink href="#">www.afoideli.gr</ArrowLink>, { locale: lang }));
  });

  it.each(templateCases(lang))("Button has the markup of $label", ({ template, args, selector, elements }) => {
    const system = [...JSDOM.fragment(renderTemplate(template, ...args)).querySelectorAll(selector)].map((element) => element.outerHTML);
    expect(system).toHaveLength(elements.length);
    system.forEach((html, index) => {
      expectComponentParity(html, renderReact(elements[index], { locale: lang }), templateWording(lang));
    });
  });
});

describe("a <button>'s state, which a client component gives it (step 1.9)", () => {
  const { ds, tpl } = MESSAGES.el;
  const button = (element: ReactElement): HTMLButtonElement | null =>
    JSDOM.fragment(renderReact(element, { locale: "el" })).querySelector("button");

  it("is hidden while the view hides it, as the empty state hides «Καθαρισμός φίλτρων» with nothing ticked", () => {
    expect(button(<Button variant="secondary" hidden>{ds.clearAll}</Button>)?.hasAttribute("hidden")).toBe(true);
    expect(button(<Button variant="secondary" hidden={false}>{ds.clearAll}</Button>)?.hasAttribute("hidden")).toBe(false);
  });

  it("takes aria-disabled from its behaviour, as the enquiry form's submit while the demonstration waits", () => {
    const submit = button(
      <Button type="submit" variant="primary" size="lg" busy behaviour={{ "aria-disabled": "true" }}>
        <span>{tpl.enquiryForm.sending}</span>
      </Button>,
    );
    expect(submit?.getAttribute("aria-disabled")).toBe("true");
    expect(submit?.getAttribute("aria-busy")).toBe("true");
    expect(submit?.hasAttribute("disabled")).toBe(false);
  });
});
