// @vitest-environment jsdom
// The product sheet (round 13, task C; the product page since round 14, task E), rendered from fixture views: a product rich
// in options and files, one with grouped finishes, one with a single photograph and few facts, and a minimal record. The
// blocks always come in the one order and an absent one is simply missing; there is one h1 and one primary action; the
// stage's gallery steps with the keyboard and its caption follows; the finishes keep the three states; the technical data
// stays in one closed disclosure beside the files; a configurator, given in the sheet's slot, follows the sheet.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProductSheet } from "@/components/floor-bath/product";
import type { ProductView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { GROUPED, MINIMAL, NB, RICH, SINGLE } from "./product-fixtures";

/** jsdom has no IntersectionObserver, which the system's pieces may reach for. */
class QuietObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", QuietObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const render = (view: ProductView) => renderClient(<ProductSheet product={view} />);
/** The page's blocks in document order: the title row, the sheet, each section, the enquiry band. */
const blocks = (container: HTMLElement): string[] =>
  [...(container.querySelector("main")?.children ?? [])].map((block) => (block as HTMLElement).dataset.block ?? block.id);
const panel = (container: HTMLElement): string[] =>
  [...container.querySelectorAll(".fb-product-panel > [data-block]")].map((block) => (block as HTMLElement).dataset.block ?? "");
const sheet = (container: HTMLElement): HTMLElement => container.querySelector(".fb-product-sheet") as HTMLElement;

describe("the sheet, one order for every product", () => {
  it.each([
    ["a product rich in options and files", RICH, ["title", "sheet", "documents", "related", "enquiry"], ["facts", "action", "options"]],
    ["a product with grouped finishes", GROUPED, ["title", "sheet", "documents", "related", "enquiry"], ["facts", "action", "options"]],
    ["a product with a single photograph", SINGLE, ["title", "sheet", "documents", "related", "enquiry"], ["facts", "action", "options"]],
    ["a minimal record", MINIMAL, ["title", "sheet", "enquiry"], ["facts", "action"]],
  ] as const)("renders %s with only the blocks its record has data for, in the one order", (_, view, page, blocksOfPanel) => {
    const { container } = render(view);

    expect(blocks(container)).toEqual(page);
    expect(panel(container)).toEqual(blocksOfPanel);
  });

  it.each([RICH, GROUPED, SINGLE, MINIMAL])("gives $name one h1, its name, and the trail from Home", (view) => {
    const { container } = render(view);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(view.name);
    expect(container.querySelector(".crumb a")).toHaveTextContent("Αρχική");
    expect(container.querySelector(".crumb [aria-current=page]")).toHaveTextContent(view.name);
  });

  it("puts the title row before the photographs: the brand and the collection, the name, the summary", () => {
    const { container } = render(RICH);
    const title = container.querySelector("[data-block=title]") as HTMLElement;
    const kicker = title.querySelector(".kicker") as HTMLElement;

    expect(kicker).toHaveTextContent("Brand Test · Σειρά δοκιμής");
    expect(within(kicker).getByRole("link", { name: "Σειρά δοκιμής" })).toHaveAttribute("href", "/collections/series-test");
    // Every brand of a record has its page (round 17): the kicker links the view's own address for it.
    expect(within(kicker).getByRole("link", { name: "Brand Test" })).toHaveAttribute("href", "/brands/brand-test");
    expect(title).toHaveTextContent("Μίκτης δοκιμής με μία λαβή.");
    expect(title.compareDocumentPosition(sheet(container)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("names a brand that has no page, and never links it to the shared «not built» page", () => {
    const { container } = render({ ...RICH, brand: { ...RICH.brand, href: "/soon" } });
    const kicker = container.querySelector("[data-block=title] .kicker") as HTMLElement;

    expect(kicker).toHaveTextContent("Brand Test");
    expect(within(kicker).queryByRole("link", { name: "Brand Test" })).toBeNull();
  });

  it("has one primary action beside the product, which leads to the enquiry, with the save toggle", () => {
    const { container } = render(RICH);
    const action = container.querySelector("[data-block=action]") as HTMLElement;

    expect(sheet(container).querySelectorAll(".ad-btn--primary")).toHaveLength(1);
    // Beside the product's name and photograph, the action does not repeat the name.
    expect(within(action).getByRole("link", { name: "Ζητήστε πληροφορίες" })).toHaveAttribute("href", "#enquiry");
    expect(within(action).getByRole("button", { pressed: false })).toBeInTheDocument();
  });

  it("leaves out every block and section the record has no data for", () => {
    const { container } = render(MINIMAL);

    expect(container.querySelector("#documents")).toBeNull();
    expect(container.querySelector("#related")).toBeNull();
    expect(container.querySelector("[data-block=options]")).toBeNull();
    expect(container.querySelector(".ad-gallery")).toBeNull();
    expect(screen.getByRole("img", { name: "Εικόνα σε αναμονή" })).toBeInTheDocument();
    expect(container.querySelector("[data-block=facts]")).toHaveTextContent("Είδος δοκιμής");
  });

  it("leads no link to \"#\" or to the shared «not built» page", () => {
    for (const view of [RICH, GROUPED, SINGLE, MINIMAL]) {
      const { container } = render(view);
      const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));
      expect(hrefs.filter((href) => href === "#" || href === "/soon")).toEqual([]);
      cleanup();
    }
  });
});

describe("the configurator slot", () => {
  const configurator = { title: "Επιλέξτε δοκιμή", content: <p data-testid="configurator">Διαμόρφωση δοκιμής</p> };

  it("places the configurator after the sheet and before the technical data, under its own heading", () => {
    const { container } = renderClient(<ProductSheet product={RICH} configurator={configurator} />);
    const section = container.querySelector("#configurator") as HTMLElement;

    expect(blocks(container)).toEqual(["title", "sheet", "configurator", "documents", "related", "enquiry"]);
    expect(within(section).getByRole("heading", { level: 2, name: "Επιλέξτε δοκιμή" })).toBeInTheDocument();
    expect(within(section).getByTestId("configurator")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("gives a product without a configurator no such section", () => {
    const { container } = render(MINIMAL);

    expect(container.querySelector("#configurator")).toBeNull();
  });
});

describe("the stage", () => {
  it("shows the photographs as one gallery whose thumbnails, arrow keys and caption follow the choice", () => {
    const { container } = render(RICH);
    const gallery = container.querySelector(".fb-product-gallery") as HTMLElement;
    const thumbs = (): (string | null)[] => [...gallery.querySelectorAll(".ad-gallery__thumb")].map((thumb) => thumb.getAttribute("aria-current"));
    const caption = (): string | null => container.querySelector(".fb-product-stage .fb-product-caption")?.textContent ?? null;

    expect(thumbs()).toEqual(["true", "false", "false"]);
    expect(caption()).toBe("R 02 100: Φινίρισμα chrome");
    fireEvent.keyDown(gallery, { key: "ArrowRight" });
    expect(thumbs()).toEqual(["false", "true", "false"]);
    expect(caption()).toBe("R 13 100: Φινίρισμα black");
    fireEvent.click(gallery.querySelectorAll(".ad-gallery__thumb")[2] as HTMLElement);
    expect(thumbs()).toEqual(["false", "false", "true"]);
    expect(caption()).toBeNull();
  });

  it("contains an isolated product, and lets a context photograph cover its frame", () => {
    expect(render(RICH).container.querySelector(".fb-product-gallery")).toHaveClass("site-gallery--contain");
    cleanup();
    expect(render(GROUPED).container.querySelector(".fb-product-gallery")).not.toHaveClass("site-gallery--contain");
  });

  it("shows a single photograph in one frame with its caption, and no gallery controls", () => {
    const { container } = render(SINGLE);

    expect(container.querySelector(".ad-gallery")).toBeNull();
    expect(container.querySelector(".fb-product-stage .ad-media--contain img")).toHaveAttribute("alt", "Φωτογραφία δοκιμής s1");
    expect(container.querySelector(".fb-product-stage .fb-product-caption")).toHaveTextContent("S-200.X: Φινίρισμα x");
  });

  it("shows a finish's photograph when it is chosen, and says so", async () => {
    const { container } = render(RICH);
    const stageAlt = (): string | null | undefined => container.querySelector(".ad-gallery__stage > img")?.getAttribute("alt");

    expect(stageAlt()).toBe("Φωτογραφία δοκιμής r1");
    await userEvent.click(screen.getByRole("radio", { name: /Φινίρισμα black/ }));
    expect(stageAlt()).toBe("Φωτογραφία δοκιμής r2");
    expect(container.querySelector("[data-block=options] [role=status]")).toHaveTextContent("Εμφανίζεται η φωτογραφία του φινιρίσματος «Φινίρισμα black».");
  });
});

describe("the panel", () => {
  it("states the facts as one label-and-value list, the features and the set's scope", () => {
    const { container } = render(RICH);
    const facts = container.querySelector("[data-block=facts]") as HTMLElement;

    expect([...facts.querySelectorAll("dl.fb-product-facts > div")].map((fact) => [fact.querySelector("dt")?.textContent, fact.querySelector("dd")?.textContent])).toEqual([
      ["Τύπος", "Μπαταρία δοκιμής"],
      ["Τοποθέτηση", "Επιτραπέζια"],
      ["Ύψος", `28${NB}cm`],
      ["Σχεδιαστής", "Designer Test & Second Designer Test"],
    ]);
    expect([...facts.querySelectorAll(".fb-product-notes li")].map((item) => item.textContent)).toEqual(["Ενσωματωμένο αερατέρ δοκιμής"]);
    expect(within(facts).getByText("Εξωτερικό τμήμα: R-100")).toBeInTheDocument();
  });

  it("keeps the three states of a finish, each with a cue that is not colour", () => {
    render(GROUPED);

    expect(screen.getByRole("radio", { name: /Φινίρισμα w2/ })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("radio", { name: /Φινίρισμα w2/ })).toHaveTextContent("Μη διαθέσιμο");
    expect(screen.getByRole("radio", { name: /Φινίρισμα c2/ })).toHaveTextContent("Κατόπιν ερωτήματος");
    expect(screen.getByRole("radio", { name: /Φινίρισμα c2/ })).toHaveClass("ad-swatch--unknown");
    expect(screen.getByRole("radio", { name: /Φινίρισμα c1/ })).not.toHaveAttribute("aria-disabled");
  });

  it("groups finishes under the part they finish, with one status line for all groups", () => {
    const { container } = render(GROUPED);
    const options = container.querySelector("[data-block=options]") as HTMLElement;

    expect([...options.querySelectorAll("legend")].map((legend) => legend.firstChild?.textContent?.trim())).toEqual(["Φινιρίσματα κεραμικού", "Φινιρίσματα ξύλου"]);
    expect(options.querySelectorAll("[role=radiogroup]")).toHaveLength(2);
    expect(options.querySelectorAll("[role=status]")).toHaveLength(1);
  });

  it("shows each finish's code under its name, and the sizes with their codes in a labelled region", () => {
    const { container } = render(RICH);
    const options = container.querySelector("[data-block=options]") as HTMLElement;
    const sizes = within(options).getByRole("region", { name: "Μεγέθη" });

    expect(screen.getByRole("radio", { name: /Φινίρισμα black.*R 13 100/ })).toBeInTheDocument();
    expect([...sizes.querySelectorAll("tbody tr")].map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
      ["60×120", `6${NB}mm (2.0)`, "Φινίρισμα chrome: S-001Φινίρισμα black: S-002"],
      ["60×60", `9${NB}mm Grip`, "Φινίρισμα chrome: S-003"],
    ]);
    expect(options).toHaveTextContent("Grip: αντιολισθηρή εκδοχή");
  });
});

describe("the sections under the sheet", () => {
  it("keeps the technical data in one closed disclosure beside the files", () => {
    const { container } = render(RICH);
    const documents = container.querySelector("#documents") as HTMLElement;
    const toggle = within(documents).getByRole("button", { name: "Τεχνικά χαρακτηριστικά" });

    expect(documents.querySelector(".fb-collection-docs--two .ad-downloads")).not.toBeNull();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(documents.querySelector(".ad-accordion__panel")).toHaveAttribute("hidden");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(documents.querySelector(".ad-accordion__panel")).not.toHaveAttribute("hidden");
  });

  it("lists the other products of the collection as one row of cards, each linked by its name", () => {
    const { container } = render(RICH);
    const related = container.querySelector("#related") as HTMLElement;

    expect(within(related).getByRole("heading", { level: 2 })).toHaveTextContent("Από τη συλλογή Σειρά δοκιμής");
    expect([...related.querySelectorAll(".ad-card__name a")].map((link) => link.getAttribute("href"))).toEqual(["/products/rel-1", "/products/rel-2"]);
  });

  it("ends with the enquiry band, with the product attached", () => {
    render(SINGLE);

    // A name that is only a code carries its brand (and its collection, where it has one) in the band (finding 2 of the
    // enquiries' security review, the owner's choice).
    expect(screen.getByRole("heading", { name: "Ρωτήστε για το Brand Test S-200" })).toBeInTheDocument();
  });
});
