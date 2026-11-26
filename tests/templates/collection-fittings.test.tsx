// @vitest-environment jsdom
// The fittings layout (components/templates/collection/fittings): a taps record's collection page in the order of a
// reference page of taps the owner chose (kept outside the repository), in this site's own design. The hero to the
// window's edges with no word on it; the head in two columns, the name and the designer beside the lead, the facts, the
// actions and the finishes; the products grouped by the use their type names, under quiet bands, in a dense grid of
// cells, each with its finishes; files beside the showrooms; similar collections; the enquiry once. Every other family
// keeps its own layout.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SIZES_CARD_MODEL } from "@/components/ui/Media";
import { CollectionPage } from "@/components/templates/collection";
import { CELL_SIZES, HEAD_PHOTO_SIZES } from "@/components/templates/collection/fittings/model";
import type { CardFinishView, CollectionView, DownloadView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { card, collection, FITTINGS, FURNITURE, MINIMAL, photo, TILE } from "./collection-fixtures";

/** The section nav watches the sections with an IntersectionObserver, which jsdom lacks. */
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

const NB = " ";
const finishes = (...ids: readonly string[]): readonly CardFinishView[] => ids.map((id) => ({ name: `Finish ${id}`, swatch: `/media/test/${id}.webp` }));
const file = (label: string, extra: Partial<DownloadView> = {}): DownloadView => ({ label, type: "PDF", size: "—", lang: "—", source: "Brand Test", status: "request", url: "", ...extra });

/** FITTINGS with a captioned hero and a card photograph, products of two uses and one of none, finishes on the cards, and a catalogue. */
const PAGE: CollectionView = {
  ...FITTINGS,
  media: { hero: photo("hero", { width: 1200, height: 600, caption: "Λεζάντα δοκιμής" }), card: photo("card") },
  products: {
    items: [
      card("b1", { name: "B-001", type: "Μπαταρία νιπτήρα μίας οπής", imageMode: "isolated", finishes: finishes("f1", "f2", "f3", "f4", "f5", "f6") }),
      card("s1", { name: "S-001", type: "Εντοιχιζόμενη μπαταρία ντους", finishes: finishes("f1", "f2") }),
      card("b2", { name: "B-002", type: "Στόμιο νιπτήρα", finishes: [{ name: "Finish x", swatch: null }, ...finishes("f1")] }),
      card("o1", { name: "O-001", type: "Επιτραπέζια μπαταρία" }),
    ],
    total: 4,
  },
  downloads: [file("Κατάλογος"), file("Τεχνικό εγχειρίδιο")],
};

const other = (slug: string): CollectionView => collection({ id: slug, slug, name: `Σειρά ${slug}`, category: "taps", href: `/collections/${slug}`, colours: FITTINGS.colours });
const render = (view: CollectionView, extra: Partial<Parameters<typeof CollectionPage>[0]> = {}) => renderClient(<CollectionPage collection={view} {...extra} />);
const sectionIds = (container: HTMLElement): string[] => [...container.querySelectorAll("main section[id]:not(.fb-fit-group)")].map((section) => section.id);
const head = (container: HTMLElement): HTMLElement => container.querySelector(".fb-fit-head") as HTMLElement;
const cell = (container: HTMLElement, name: string): HTMLElement => (within(container.querySelector("#products") as HTMLElement).getByRole("link", { name }).closest("li") as HTMLElement);

describe("which layout a record takes", () => {
  it("gives a taps record the fittings layout by its category, tiles theirs, and every other family the standard template", () => {
    expect(render(PAGE).container.querySelector("main.fb-collection.fb-collection--fittings")).not.toBeNull();
    cleanup();
    expect(render(TILE).container.querySelector(".fb-collection--tile")).not.toBeNull();
    cleanup();
    for (const view of [FURNITURE, MINIMAL]) {
      const { container } = render(view);
      expect(container.querySelector(".fb-collection--fittings")).toBeNull();
      expect(container.querySelector(".fb-collection-head")).not.toBeNull();
      cleanup();
    }
  });
});

describe("the fittings layout's order", () => {
  it("puts each part the record has data for in the one order, the enquiry last", () => {
    const { container } = render(PAGE, { similar: [other("a")], configurator: { title: "Διαμόρφωση δοκιμής", content: <p>Διαμορφωτής δοκιμής</p> } });
    const order = [".crumb", ".fb-fit-opener", ".fb-fit-head", ".section-nav", "#products", "#configurator", "#documents", "#similar", "#enquiry"].map((selector) => container.querySelector(selector));

    expect(sectionIds(container)).toEqual(["products", "configurator", "documents", "showrooms", "similar", "enquiry"]);
    order.slice(1).forEach((element, index) => expect(order[index]?.compareDocumentPosition(element as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING));
    expect([...container.querySelectorAll(".section-nav a")].map((link) => link.getAttribute("href"))).toEqual(["#products", "#configurator", "#documents", "#similar"]);
    expect(container.querySelector("main > :last-child")).toHaveAttribute("id", "enquiry");
  });

  it("looks finished for a taps record with a name, a summary and one photograph", () => {
    const { container } = render({ ...MINIMAL, category: "taps" });

    expect(sectionIds(container)).toEqual(["showrooms", "enquiry"]);
    expect(container.querySelector(".fb-fit-opener img")).toHaveAttribute("alt", "Φωτογραφία δοκιμής only");
    expect(head(container).querySelector(".fb-fit-head__lead")).toHaveTextContent(MINIMAL.summary);
    expect(head(container)).toHaveTextContent("δεν δίνονται στην πηγή");
    expect(container.querySelector(".section-nav")).toBeNull();
  });

  it("shows the open issues of a source under the head, as a notice", () => {
    render(PAGE, { openIssues: ["Ο κωδικός B-001 τυπώνεται δύο φορές."] });
    expect(screen.getByText("Σε έλεγχο με τον κατασκευαστή")).toBeInTheDocument();
    expect(screen.getByText("Ο κωδικός B-001 τυπώνεται δύο φορές.")).toBeInTheDocument();
  });
});

describe("the opener", () => {
  it("lays the hero across the window with no word or control on it, and names what it shows under it", () => {
    const { container } = render(PAGE);
    const opener = container.querySelector(".fb-fit-opener") as HTMLElement;

    expect(opener.querySelector(".fb-fit-opener__media img")).toHaveAttribute("alt", PAGE.media.hero?.alt);
    expect(opener.querySelector(".fb-fit-opener__media")?.querySelectorAll("h1, h2, p, a, button")).toHaveLength(0);
    expect(opener.querySelector("figcaption")).toHaveTextContent("Λεζάντα δοκιμής");
  });

  it("gives a hero wider than 3:2 a frame of its own shape where the frame is 3:2, and a 3:2 or narrower one none", () => {
    const wide = render(PAGE).container.querySelector(".fb-fit-opener__media") as HTMLElement;
    expect(wide.style.getPropertyValue("--fb-hero-ratio")).toBe("1200 / 600");
    cleanup();
    const editorial = render({ ...PAGE, media: { ...PAGE.media, hero: photo("hero") } }).container.querySelector(".fb-fit-opener__media") as HTMLElement;
    expect(editorial.style.getPropertyValue("--fb-hero-ratio")).toBe("");
  });

  it("states the file's width, so the opener is never drawn wider than the photograph (A-15)", () => {
    const media = render(PAGE).container.querySelector(".fb-fit-opener__media") as HTMLElement;
    expect(media.style.getPropertyValue("--fb-hero-max")).toBe("1200px");
  });

  it("is left out for a record without a hero, whose card photograph stands in the head", () => {
    const { container } = render({ ...PAGE, media: { hero: null, card: photo("card") } });

    expect(container.querySelector(".fb-fit-opener")).toBeNull();
    expect(head(container).querySelector("figure img")).toHaveAttribute("alt", "Φωτογραφία δοκιμής card");
  });

  it("is left out for a portrait hero, which stands in the head in the system's 4:5 frame, once", () => {
    const hero = photo("hero", { width: 1123, height: 1600 });
    const { container } = render({ ...PAGE, media: { hero, card: hero } });
    const figure = head(container).querySelector(".fb-fit-head__figure") as HTMLElement;

    expect(container.querySelector(".fb-fit-opener")).toBeNull();
    expect(figure.querySelector(".ad-media")).toHaveClass("ad-media--4x5");
    expect(figure.querySelector("img")).toHaveAttribute("alt", hero.alt);
    expect(container.querySelectorAll(`img[alt="${hero.alt}"]`)).toHaveLength(1);
    // With no opener above it, the head's photograph is the first view's: it loads at once.
    expect(figure.querySelector("img")?.getAttribute("loading")).toBe("eager");
  });

  it("is left out for a portrait hero that leads the row of photographs when the record has others, the head then without one", () => {
    const hero = photo("hero", { width: 1123, height: 1600 });
    const { container } = render({ ...PAGE, media: { hero, card: photo("card") } });
    const row = within(container.querySelector("#photos") as HTMLElement).getByRole("region", { name: "Σειρά φωτογραφιών" });

    expect(container.querySelector(".fb-fit-opener")).toBeNull();
    expect([...row.querySelectorAll("img")].map((image) => image.getAttribute("alt"))).toEqual([hero.alt, "Φωτογραφία δοκιμής card"]);
    expect(head(container).querySelector("figure")).toBeNull();
  });

  it("is left out for a landscape hero too small for the window, which stands in the head's own 3:2 frame", () => {
    const hero = photo("hero", { width: 900, height: 450 });
    const { container } = render({ ...PAGE, media: { hero, card: hero } });

    expect(container.querySelector(".fb-fit-opener")).toBeNull();
    expect(head(container).querySelector(".fb-fit-head__figure .ad-media")).toHaveClass("ad-media--3x2");
  });
});

describe("the head", () => {
  it("has the page's one h1 with the brand over it and the designer under it, stated once", () => {
    const { container } = render(PAGE);
    const title = head(container).querySelector(".fb-fit-head__title") as HTMLElement;

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(within(title).getByRole("heading", { level: 1 })).toHaveTextContent(PAGE.name);
    expect(title.querySelector(".kicker")).toHaveTextContent("Brand Test");
    expect(title.querySelector(".fb-fit-head__designer")).toHaveTextContent("Σχεδιαστής: Designer Test");
    expect(screen.getAllByText(/Designer Test/u)).toHaveLength(1);
    expect(container.querySelector(".crumb a")).toHaveTextContent("Αρχική");
  });

  it("states the lead, the fact sentences and the other facts beside the name, and the photograph left over under it", () => {
    const { container } = render(PAGE);
    const body = head(container).querySelector(".fb-fit-head__body") as HTMLElement;

    expect(body.querySelector(".fb-fit-head__lead")).toHaveTextContent(PAGE.intro);
    expect([...body.querySelectorAll(".fb-collection-notes li")].map((item) => item.textContent)).toEqual(["Όλα τα είδη της σειράς δοκιμής έχουν περιοριστή παροχής"]);
    expect([...body.querySelectorAll(".fb-collection-facts > div")].map((fact) => fact.textContent)).toEqual(["Προϊόντα4"]);
    expect(head(container).querySelector(".fb-fit-head__figure img")).toHaveAttribute("alt", "Φωτογραφία δοκιμής card");
  });

  it("declares the photograph under the name at the head's own slot: the column to 1050px, five twelfths of it from 1051px", () => {
    const { container } = render(PAGE);
    const image = head(container).querySelector(".fb-fit-head__figure img");

    expect(image?.getAttribute("sizes")).toBe(HEAD_PHOTO_SIZES);
    // Under the opener it lies below the first view: it loads lazily.
    expect(image?.getAttribute("loading")).toBe("lazy");
  });

  it("offers the one primary action and the save toggle; a catalogue sent on request is asked for in the files, not twice", () => {
    const { container } = render(PAGE);
    const actions = head(container).querySelector(".fb-actions") as HTMLElement;

    expect(actions.querySelectorAll(".ad-btn--primary")).toHaveLength(1);
    expect(actions.querySelector(".ad-btn--primary")).toHaveTextContent("Ζητήστε πληροφορίες για Σειρά δοκιμής");
    expect(within(actions).getByRole("button", { pressed: false })).toBeInTheDocument();
    expect(within(head(container)).queryByRole("link", { name: /κατάλογο/u })).toBeNull();
    expect(container.querySelector("#documents .ad-downloads")).toHaveTextContent("Κατάλογος");
  });

  it("leaves the count of finishes to the finish list under the facts", () => {
    const counted = { ...PAGE, keyFacts: [...PAGE.keyFacts, { label: "Φινιρίσματα", value: "3" }] };
    const facts = (view: CollectionView): (string | null)[] => [...head(render(view).container).querySelectorAll(".fb-collection-facts dt")].map((term) => term.textContent);

    expect(facts(counted)).toEqual(["Προϊόντα"]);
    cleanup();
    expect(facts({ ...counted, colours: [] })).toEqual(["Φινιρίσματα", "Προϊόντα"]);
  });

  it("downloads a hosted catalogue, and offers none when the record has no catalogue", () => {
    const hosted = { ...PAGE, downloads: [file("Κατάλογος σειράς", { status: "available", url: "/downloads/test/catalogue.pdf", size: `2,1${NB}MB` })] };
    const link = within(head(render(hosted).container)).getByRole("link", { name: /Κατεβάστε τον κατάλογο/u });

    expect(link).toHaveAttribute("href", "/downloads/test/catalogue.pdf");
    expect(link).toHaveAttribute("download");
    cleanup();
    expect(within(head(render(FITTINGS).container)).queryByRole("link", { name: /κατάλογο/u })).toBeNull();
  });
});

describe("the finishes", () => {
  it("lists each finish once, in the head, with its material image and its name, and its state in words", () => {
    const { container } = render(PAGE);
    const finishList = head(container).querySelector(".fb-fit-finishes") as HTMLElement;

    expect(within(finishList).getByRole("heading", { level: 2 })).toHaveTextContent("Φινιρίσματα");
    expect([...finishList.querySelectorAll("li")].map((item) => item.textContent)).toEqual(["Option f1", "Option f2Μη διαθέσιμο", "Option f3Κατόπιν ερωτήματος"]);
    expect([...finishList.querySelectorAll("li img")].map((image) => image.getAttribute("alt"))).toEqual(["", "", ""]);
    expect(finishList.querySelector(".fb-fit-finish--unavailable")).toHaveTextContent("Option f2");
    expect(container.querySelector("#range")).toBeNull();
    expect(within(head(container)).queryAllByRole("radio")).toEqual([]);
  });

  it("shows the system's placeholder for a finish without an image, and the names alone when none has one", () => {
    const one = { ...PAGE, colours: PAGE.colours.map((colour, index) => (index === 0 ? { ...colour, swatch: null } : colour)) };
    expect(head(render(one).container).querySelectorAll(".fb-fit-finish__chip.ad-media--empty")).toHaveLength(1);
    cleanup();
    const none = { ...PAGE, colours: PAGE.colours.map((colour) => ({ ...colour, swatch: null })) };
    const names = head(render(none).container).querySelector(".fb-fit-finishes") as HTMLElement;
    expect(names.querySelector(".fb-fit-finish__chip")).toBeNull();
    expect(names).toHaveTextContent("Option f1");
  });

  it("is left out for a record that names no finish", () => {
    expect(head(render({ ...PAGE, colours: [] }).container).querySelector(".fb-fit-finishes")).toBeNull();
  });
});

describe("the products", () => {
  it("lists a tap without a photograph by name under its group's cells, never as an empty frame (round 17, wave 3)", () => {
    const view: CollectionView = { ...FITTINGS, products: { items: [card("p1"), card("p2", { image: null })], total: 2 } };
    const { container } = render(view);
    const products = container.querySelector("#products") as HTMLElement;
    expect(products.querySelector(".ad-media--empty")).toBeNull();
    expect([...products.querySelectorAll(".fb-line a")].map((link) => link.getAttribute("href"))).toEqual([card("p2").href]);
    expect(products.querySelectorAll(".fb-fit-cell")).toHaveLength(1);
  });

  it("groups the products by the use their type names, under quiet bands, with a jump to each group", () => {
    const { container } = render(PAGE);
    const products = container.querySelector("#products") as HTMLElement;
    const index = within(products).getByRole("navigation", { name: "Προϊόντα ανά χρήση" });

    expect([...index.querySelectorAll("a")].map((link) => [link.getAttribute("href"), link.textContent])).toEqual([
      ["#products-basin", "Νιπτήρας 2 προϊόντα"],
      ["#products-shower", "Ντους 1 προϊόν"],
      ["#products-other", "Άλλα είδη 1 προϊόν"],
    ]);
    expect([...products.querySelectorAll(".fb-fit-group__band h3")].map((heading) => heading.textContent)).toEqual(["Νιπτήρας", "Ντους", "Άλλα είδη"]);
    expect([...products.querySelectorAll(".fb-fit-group__count")].map((count) => count.textContent)).toEqual(["2 προϊόντα", "1 προϊόν", "1 προϊόν"]);
    expect([...products.querySelectorAll("#products-basin .ad-card__name a")].map((link) => link.textContent)).toEqual(["B-001", "B-002"]);
  });

  it("draws each product as a cell with one link, on its code, its type line, its save toggle and up to four finishes", () => {
    const { container } = render(PAGE);
    const first = cell(container, "B-001");
    const dots = within(first).getByRole("list", { name: "Φινιρίσματα" });

    expect(within(first).getAllByRole("link")).toHaveLength(1);
    expect(within(first).getByRole("link")).toHaveAttribute("href", "/products/b1");
    expect(first.querySelector(".ad-card__type")).toHaveTextContent("Μπαταρία νιπτήρα μίας οπής");
    expect(within(first).getByRole("button", { pressed: false })).toBeInTheDocument();
    expect(dots.querySelectorAll("img")).toHaveLength(4);
    expect(within(dots).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Finish f1", "Finish f2", "Finish f3", "Finish f4", "+2και 2 ακόμη"]);
    expect(first.querySelector(".ad-media--contain")).not.toBeNull();
  });

  it("shows the placeholder for a finish without an image, and no finishes for a product without any", () => {
    const { container } = render(PAGE);

    expect(cell(container, "B-002").querySelector(".fb-fit-dot.ad-media--empty")).not.toBeNull();
    expect(within(cell(container, "O-001")).queryByRole("list", { name: "Φινιρίσματα" })).toBeNull();
  });

  it("names how many finishes a product comes in when none of them has an image (round 17), with no empty placeholders", () => {
    const imageless = { ...PAGE, products: { items: [card("x1", { name: "X-001", type: "Στόμιο νιπτήρα", finishes: [{ name: "A", swatch: null }, { name: "B", swatch: null }] })], total: 1 } };
    const { container } = render(imageless);

    expect(cell(container, "X-001").querySelector(".fb-fit-dot")).toBeNull();
    expect(cell(container, "X-001").querySelector(".fb-fit-dots--count")).toHaveTextContent("2 φινιρίσματα");
  });

  it("names the groups at the level under the section's heading, and their products under the groups", () => {
    const { container } = render(PAGE);
    const products = container.querySelector("#products") as HTMLElement;

    expect(within(products).getByRole("heading", { level: 2 })).toHaveTextContent("Προϊόντα");
    expect(within(products).getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual(["Νιπτήρας", "Ντους", "Άλλα είδη"]);
    expect(within(products).getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent)).toEqual(["B-001", "B-002", "S-001", "O-001"]);
  });

  it("shows one group without an index", () => {
    const { container } = render({ ...PAGE, products: { items: PAGE.products.items.slice(0, 1), total: 1 } });

    expect(container.querySelector(".fb-fit-index")).toBeNull();
    expect(container.querySelectorAll(".fb-fit-group")).toHaveLength(1);
  });

  it("declares each cell's image at the grid's own slot, two, three and four across, and leaves other grids' cards at theirs", () => {
    const cells = [...render(PAGE).container.querySelectorAll("#products .fb-fit-cell .ad-card__media img")];
    expect(cells).toHaveLength(4);
    expect(cells.map((image) => image.getAttribute("sizes"))).toEqual(cells.map(() => CELL_SIZES));
    expect(CELL_SIZES).not.toBe(SIZES_CARD_MODEL);
    cleanup();
    const cards = [...render(FURNITURE).container.querySelectorAll("#products .ad-card__media img")];
    expect(cards).toHaveLength(2);
    expect(cards.map((image) => image.getAttribute("sizes"))).toEqual([SIZES_CARD_MODEL, SIZES_CARD_MODEL]);
  });
});

describe("the other parts", () => {
  it("lays two photographs and more left over in the row, and none in the head", () => {
    const { container } = render({ ...PAGE, media: { ...PAGE.media, portraits: [photo("p1"), photo("p2")] } });

    expect(within(container.querySelector("#photos") as HTMLElement).getByRole("region", { name: "Σειρά φωτογραφιών" }).querySelectorAll("img")).toHaveLength(3);
    expect(head(container).querySelector("figure")).toBeNull();
  });

  it("states the sizes a record has and its editorial, each as a section of its own", () => {
    const view: CollectionView = {
      ...PAGE,
      formats: { _: [{ format: "30×60", thickness: `8${NB}mm`, codes: { f1: "C-001" } }] },
      editorial: { title: "Η σειρά δοκιμής", body: "Κείμενο δοκιμής.", image: null },
    };
    const { container } = render(view);

    expect(container.querySelector("#sizes table")).toHaveTextContent("30×60");
    expect(container.querySelector("#editorial")).toHaveTextContent("Κείμενο δοκιμής.");
    expect(sectionIds(container)).toEqual(["products", "sizes", "editorial", "documents", "showrooms", "enquiry"]);
  });

  it("shows the hero once when the editorial repeats it: the opener keeps it, the editorial's words stand under their own heading", () => {
    const hero = PAGE.media.hero;
    const link = { label: "Σύνδεσμος δοκιμής", href: "/collections/test", external: false };
    const { container } = render({ ...PAGE, editorial: { eyebrow: "Σε ένα μπάνιο", title: "Η σειρά δοκιμής", body: "Κείμενο δοκιμής.", image: hero, link } });
    const editorial = container.querySelector("#editorial") as HTMLElement;

    expect(container.querySelectorAll(`img[alt="${hero?.alt}"]`)).toHaveLength(1);
    expect(container.querySelector(".fb-fit-opener img")).toHaveAttribute("alt", hero?.alt);
    expect(editorial.querySelector("img, .ad-media")).toBeNull();
    expect(within(editorial).getByRole("heading", { level: 2 })).toHaveTextContent("Η σειρά δοκιμής");
    expect(editorial).toHaveTextContent("Σε ένα μπάνιο");
    expect(editorial).toHaveTextContent("Κείμενο δοκιμής.");
    expect(within(editorial).getByRole("link")).toHaveAttribute("href", "/collections/test");
    expect([...container.querySelectorAll(".section-nav a")].map((anchor) => anchor.getAttribute("href"))).toContain("#editorial");
  });

  it("keeps the files beside the showrooms, and offers the similar collections with what each counts", () => {
    const { container } = render(PAGE, { similar: [other("a")] });

    expect(container.querySelector("#documents .ad-downloads")).toHaveTextContent("Τεχνικό εγχειρίδιο");
    expect(container.querySelector("#showrooms a")).toHaveAttribute("href", "/showrooms");
    expect(container.querySelector("#similar .ad-card__name a")).toHaveAttribute("href", "/collections/a");
    expect(container.querySelector("#similar .ad-facts")).toHaveTextContent("3 φινιρίσματα");
  });

  it("leads no link to \"#\" or to the shared «not built» page", () => {
    for (const view of [PAGE, { ...MINIMAL, category: "taps" }]) {
      const { container } = render(view, { similar: [other("a")] });
      const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));
      expect(hrefs.filter((href) => href === "#" || href === "/soon")).toEqual([]);
      cleanup();
    }
  });
});
