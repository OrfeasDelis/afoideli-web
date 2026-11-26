// @vitest-environment jsdom
// The saved-list drawer (components/ui/Shortlist), as the original design package's Shortlist README and its
// accessibility document describe it: the shortlist drawer is a dialog with aria-modal, focus moves in, stays inside
// and returns to the opener, Escape and the scrim close it. Once items are saved, the drawer lists each with its
// thumbnail, brand, name and selection and a remove button, as the original's list shows the same items
// (renderShortlist), and the original Shortlist preview's drawer with its three items is matched. Removing an item
// updates the list, the count and storage, and keeps focus in the drawer, where the original's list drops it; the last
// removal leaves the original's empty state. «Αίτημα για τις επιλογές» leads to the enquiry form and closes a modal
// drawer on the way. The drawer opens from a button that names its id, as the header's saved-list button does
// (components/ui/Drawer). The site's differences are named where they are made: the thumbnail at its drawn size
// through next/image (withSizedThumbnails), the enquiry link (withEnquiryLinks). Only hidden, aria-*, data-count and
// the page's inert change. No colour or font literal appears here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { JSDOM } from "jsdom";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SAVED_LIST_KEY, savedList, toastStore } from "@/components/ui/behaviour";
import { IconButton } from "@/components/ui/Button";
import { useDrawerOpener } from "@/components/ui/Drawer";
import { SHORTLIST_THUMBNAIL_SIZE, Shortlist } from "@/components/ui/Shortlist";
import {
  byId,
  demo,
  expectComponentParity,
  fixtureArgs,
  LANGS,
  MESSAGES,
  previewWording,
  renderPreview,
  required,
  templateWording,
  withEnquiryLinks,
  withSizedThumbnails,
  type Lang,
  type SystemSavedItem,
} from "../parity/component-parity.ts";
import { ENQUIRY_HREF, shortlistProps } from "@/components/ds-preview/demo/props/shortlist";
import { SAVED_THUMBNAIL, siteItem, systemShortlist } from "../parity/props/shortlist.ts";
import { renderClient } from "./render-client.tsx";
import { isStateAttribute, watchAttributes } from "./state-changes.ts";

/** The original's button that sends the saved list to the enquiry form. */
const SEND_LIST = '[data-ad-enquire="list"]';
/** An enquiry form on the test's own page, so that following the link changes only the address's fragment. */
const FORM_ON_PAGE = "#enquiry";

const pierreVive = byId(demo.collections, "pierre-vive", "collection");
const loireNoble = required(pierreVive.material, "pierre-vive material").loire.noble;
const highlinePhoto = required(byId(demo.models, "highline", "model").gallery, "highline gallery")[0];

/** The Shortlist preview's three saved items, as its script saves them. */
const PREVIEW_ITEMS: readonly SystemSavedItem[] = [
  {
    id: "pierre-vive-loire-noble",
    kind: "selection",
    name: "Pierre Vive Loire Noble",
    brand: "Kronos",
    image: loireNoble.swatch,
    sel: "Loire · Noble · 120×280 cm · 6 mm",
  },
  { id: "highline", kind: "model", name: "Dave Cabinet Highline", brand: "Kronos", image: highlinePhoto.src, sel: "Επένδυση: Pierre Vive Morvan Noble" },
  { id: demo.kitchen.id, kind: "programme", name: demo.kitchen.name, brand: "Kronos", image: demo.kitchen.media.hero.src, sel: "Σύνθεση 3 μονάδων" },
];

/** A collection saved from a card without an image. */
const KORE: SystemSavedItem = { id: "kore", kind: "collection", name: "Kore", brand: "Kronos" };

const openInline = (lang: Lang): readonly unknown[] => fixtureArgs("shortlistDrawer", lang, "open, inline");

/** The saved list's drawer open in its preview form, as tpl.shortlistDrawer's "open, inline" fixture shows it. */
const previewDrawer = (lang: Lang, enquiryHref = ENQUIRY_HREF): ReactElement => (
  <Shortlist {...shortlistProps(openInline(lang), enquiryHref)} />
);

/** The id the page's saved list has, which the header's saved-list button names (SiteHeader's listId). */
const LIST_ID = "saved-list";

function save(items: readonly SystemSavedItem[]): void {
  act(() => {
    for (const item of items) savedList.add(siteItem(item));
  });
}

function stored(): unknown {
  const text = window.localStorage.getItem(SAVED_LIST_KEY);
  return text === null ? null : JSON.parse(text);
}

/** The page's one dialog, open or not: a hidden element has no accessible name to query it by. */
const dialog = (): HTMLElement => screen.getByRole("dialog", { hidden: true });

function closeButton(): HTMLElement {
  const button = dialog().querySelector<HTMLElement>(".ad-drawer__head button");
  if (button === null) throw new Error("the drawer has no close button");
  return button;
}

function scrim(): HTMLElement {
  const button = dialog().querySelector<HTMLElement>(".ad-drawer__scrim");
  if (button === null) throw new Error("the drawer has no scrim");
  return button;
}

function titleCount(): HTMLElement {
  const count = dialog().querySelector<HTMLElement>(".ad-drawer__head [data-count]");
  if (count === null) throw new Error("the drawer's title has no count");
  return count;
}

/** The header's saved-list button: it names the drawer's id, as SiteHeader's ShortlistButton does. */
function ListButton(): ReactElement {
  const opener = useDrawerOpener(LIST_ID);
  return <IconButton icon="save" label={MESSAGES.el.ds.shortlist} behaviour={{ onClick: opener.onClick }} />;
}

/** A page whose header opens the saved list. */
function HeaderPage({ enquiryHref }: { readonly enquiryHref: string }): ReactElement {
  return (
    <div className="ad-page">
      <header className="ad-header">
        <ListButton />
      </header>
      <main id="main">
        <a href="#page">[Test copy] the page</a>
      </main>
      <Shortlist id={LIST_ID} enquiryHref={enquiryHref} />
    </div>
  );
}

const opener = (): HTMLElement => screen.getByRole("button", { name: MESSAGES.el.ds.shortlist });

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  act(() => {
    for (const item of savedList.getSnapshot()) savedList.remove(item.id);
    toastStore.hide();
  });
  document.documentElement.style.overflow = "";
});

describe.each(LANGS)("the saved list in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it("lists each saved item with its thumbnail, brand, name, selection and remove button, as the original design package's list shows them", () => {
    const items = [...PREVIEW_ITEMS, KORE];
    renderClient(previewDrawer(lang), { locale: lang });
    save(items);
    const system = withSizedThumbnails(systemShortlist(openInline(lang), items), SAVED_THUMBNAIL, SHORTLIST_THUMBNAIL_SIZE);
    expectComponentParity(withEnquiryLinks(system, SEND_LIST, ENQUIRY_HREF), dialog().outerHTML, templateWording(lang));
    expect(within(dialog()).getAllByRole("button", { name: (name) => name.startsWith(`${ds.removeFrom}: `) })).toHaveLength(items.length);
    expect(titleCount()).toHaveTextContent(String(items.length));
  });

  it("removes an item from its button, updates the count and storage, and keeps focus in the drawer", async () => {
    const user = userEvent.setup();
    const [first] = PREVIEW_ITEMS;
    renderClient(previewDrawer(lang), { locale: lang });
    save([first, KORE]);

    await user.click(screen.getByRole("button", { name: `${ds.removeFrom}: ${first.name}` }));
    const rest = screen.getByRole("button", { name: `${ds.removeFrom}: ${KORE.name}` });
    // The original's list is written anew and the focused button leaves the page; the React drawer moves focus to the
    // item left.
    expect(rest).toHaveFocus();
    expect(savedList.getSnapshot()).toEqual([siteItem(KORE)]);
    expect(stored()).toEqual([siteItem(KORE)]);
    expect(titleCount()).toHaveAttribute("data-count", "1");
    const afterOne = systemShortlist(openInline(lang), [first, KORE], [first.id]);
    expectComponentParity(withEnquiryLinks(afterOne, SEND_LIST, ENQUIRY_HREF), dialog().outerHTML, templateWording(lang));

    await user.keyboard("{Enter}");
    expect(closeButton()).toHaveFocus();
    expect(dialog()).toHaveTextContent(ds.listEmpty);
    expect(stored()).toEqual([]);
    const afterBoth = systemShortlist(openInline(lang), [first, KORE], [first.id, KORE.id]);
    expectComponentParity(withEnquiryLinks(afterBoth, SEND_LIST, ENQUIRY_HREF), dialog().outerHTML, templateWording(lang));
  });
});

describe("the Shortlist preview", () => {
  it("has its drawer with three saved items", () => {
    const preview = JSDOM.fragment(renderPreview("Shortlist")).querySelector(".ad-frame .ad-drawer");
    expect(preview).not.toBeNull();
    // The preview's drawer is open in its inline form, with the id the original's template generated for it.
    renderClient(<Shortlist id={preview?.id ?? ""} enquiryHref={ENQUIRY_HREF} open inline />);
    save(PREVIEW_ITEMS);
    const system = withSizedThumbnails(preview?.outerHTML ?? "", SAVED_THUMBNAIL, SHORTLIST_THUMBNAIL_SIZE);
    expectComponentParity(withEnquiryLinks(system, SEND_LIST, ENQUIRY_HREF), dialog().outerHTML, previewWording("el"));
  });
});

describe("the saved-list drawer on a page", () => {
  const { ds } = MESSAGES.el;

  it("opens from the header's button as a modal dialog that keeps focus inside and the page behind inert", async () => {
    const user = userEvent.setup();
    renderClient(<HeaderPage enquiryHref={FORM_ON_PAGE} />);
    save([KORE]);
    expect(dialog()).toHaveAttribute("hidden");

    await user.click(opener());
    expect(dialog()).toBeVisible();
    expect(dialog()).toHaveAttribute("aria-modal", "true");
    expect(dialog()).toHaveAccessibleName(ds.shortlist);
    expect(closeButton()).toHaveFocus();
    expect(screen.getByRole("main")).toHaveAttribute("inert");

    await user.tab();
    expect(screen.getByRole("button", { name: `${ds.removeFrom}: ${KORE.name}` })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: ds.sendList })).toHaveFocus();
    await user.tab();
    expect(closeButton()).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("link", { name: ds.sendList })).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(dialog()).toHaveAttribute("hidden");
    expect(opener()).toHaveFocus();
    expect(document.querySelector("[inert]")).toBeNull();
  });

  it("closes from its scrim and its close button, and returns focus to the header's button", async () => {
    const user = userEvent.setup();
    renderClient(<HeaderPage enquiryHref={FORM_ON_PAGE} />);
    await user.click(opener());
    fireEvent.click(scrim());
    expect(dialog()).toHaveAttribute("hidden");
    expect(opener()).toHaveFocus();

    await user.click(opener());
    await user.click(closeButton());
    expect(dialog()).toHaveAttribute("hidden");
    expect(opener()).toHaveFocus();
  });

  it("leads «Αίτημα για τις επιλογές» to the enquiry form, closing the drawer on the way", async () => {
    const user = userEvent.setup();
    renderClient(<HeaderPage enquiryHref={FORM_ON_PAGE} />);
    await user.click(opener());
    const link = screen.getByRole("link", { name: ds.sendList });
    expect(link).toHaveAttribute("href", FORM_ON_PAGE);
    expect(link).toHaveClass("ad-btn", "ad-btn--primary", "ad-btn--block");

    await user.click(link);
    expect(dialog()).toHaveAttribute("hidden");
    expect(window.location.hash).toBe(FORM_ON_PAGE);
  });

  it("keeps its preview form open when the link is followed, as the original design package leaves an inline drawer", async () => {
    const user = userEvent.setup();
    renderClient(previewDrawer("el", FORM_ON_PAGE));
    await user.click(screen.getByRole("link", { name: ds.sendList }));
    expect(dialog()).not.toHaveAttribute("hidden");
  });

  it("changes only hidden, aria-*, data-count and the page's inert while it opens, loses an item and closes", async () => {
    const user = userEvent.setup();
    renderClient(<HeaderPage enquiryHref={FORM_ON_PAGE} />);
    save(PREVIEW_ITEMS.slice(0, 2));
    const watch = watchAttributes(document.body);

    await user.click(opener());
    await user.click(screen.getByRole("button", { name: `${ds.removeFrom}: ${PREVIEW_ITEMS[0].name}` }));
    await user.keyboard("{Escape}");
    expect(watch.changed().filter((name) => !isStateAttribute(name))).toEqual([]);
    expect(watch.changed()).toEqual(expect.arrayContaining(["hidden", "inert"]));
  });
});
