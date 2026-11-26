// @vitest-environment jsdom
// The saved list in the enquiry form (components/ui/EnquiryForm/saved-items.ts): on Contact the site's form reads the
// saved list in the browser and attaches each item as a removable chip, which the request sends with the item's page.
// An item removed from the request stays in the list and is not attached again when the list changes; a request sent
// leaves the list as it is and its items are not attached again; as many items as one request takes, with a note for
// the rest. The drawer's empty list names the site's own controls. The fake Server Action records the form data it was
// given.
import "@testing-library/jest-dom/vitest";
import { act, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";
import { savedList, type SavedItem } from "@/components/ui/behaviour";
import { EnquiryForm, type EnquiryLive } from "@/components/ui/EnquiryForm";
import { savedContextItem, savedLabel } from "@/components/ui/EnquiryForm/saved-items";
import { SaveMarkProvider } from "@/components/ui/SaveButton";
import { Shortlist } from "@/components/ui/Shortlist";
import type { EnquiryResult } from "@/lib/mail/result";
import { ATTACHMENT_LIMITS, MIN_FILL_MS } from "@/lib/mail/rules";
import { attached, named, renderPage, submitButton, theForm, unmountPages } from "../components/enquiry-form/enquiry-form-page.tsx";
import { MESSAGES } from "../parity/component-parity.ts";

const ZOX: SavedItem = { id: "zucchetti-zox5515", kind: "model", name: "ZOX5515", brand: "Zucchetti", href: "/products/zucchetti-zox5515" };
const PV: SavedItem = { id: "pierre-vive:loire:noble", kind: "selection", name: "Pierre Vive", brand: "Kronos", sel: "Loire · Noble · 120×280 cm", href: "/collections/pierre-vive" };
const KORE: SavedItem = { id: "kronos-kore", kind: "collection", name: "Kore", brand: "Kronos", href: "/collections/kronos-kore" };

function contactForm(calls: FormData[], answer: EnquiryResult = { outcome: "sent" }) {
  const live: EnquiryLive = {
    action: async (_previous, data) => {
      calls.push(data);
      return answer;
    },
    token: "token-1",
    sending: true,
    lang: "el",
    attachSaved: true,
  };
  return <EnquiryForm {...enquiryFormProps([{ lang: "el", type: "info", title: "[Test copy] Your enquiry" }])} live={live} />;
}

const chips = (): string[] => within(attached()).queryAllByRole("button").map((chip) => chip.textContent ?? "");
const carried = (): unknown[] => [...theForm().querySelectorAll<HTMLInputElement>('input[name="item"]')].map((input) => JSON.parse(input.value));

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  for (const item of savedList.getSnapshot()) savedList.remove(item.id);
});

afterEach(() => {
  unmountPages();
  vi.useRealTimers();
});

describe("the saved list on Contact", () => {
  it("is attached once read, each item a removable chip that the request sends with its page", async () => {
    savedList.add(ZOX);
    savedList.add(PV);
    const calls: FormData[] = [];
    await renderPage(contactForm(calls));

    expect(chips()).toEqual(["Zucchetti ZOX5515", "Kronos Pierre Vive · Loire · Noble · 120×280 cm"]);
    expect(carried()).toEqual([
      { kind: "saved", href: "/products/zucchetti-zox5515" },
      { kind: "saved", href: "/collections/pierre-vive" },
    ]);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.type(named("name"), "Ελένη");
    await user.type(named("email"), "eleni@example.com");
    await user.click(named("consent"));
    await user.click(submitButton());
    await act(async () => vi.advanceTimersByTime(MIN_FILL_MS));
    expect(calls[0]?.getAll("item").map((value) => JSON.parse(String(value)).href)).toEqual(["/products/zucchetti-zox5515", "/collections/pierre-vive"]);
  });

  it("keeps an item removed from the request out of it, and in the list, while the list changes", async () => {
    savedList.add(ZOX);
    savedList.add(PV);
    await renderPage(contactForm([]));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(within(attached()).getByRole("button", { name: MESSAGES.el.tpl.enquiryForm.removeItem.replace("{item}", "Zucchetti ZOX5515") }));

    expect(chips()).toEqual(["Kronos Pierre Vive · Loire · Noble · 120×280 cm"]);
    act(() => savedList.add(KORE));
    expect(chips()).toEqual(["Kronos Pierre Vive · Loire · Noble · 120×280 cm", "Kronos Kore"]);
    expect(savedList.has(ZOX.id)).toBe(true);
    act(() => savedList.remove(PV.id));
    expect(chips()).toEqual(["Kronos Kore"]);
  });

  it("leaves the list as it is once the request is sent, and attaches its items no more", async () => {
    savedList.add(ZOX);
    await renderPage(contactForm([]));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.type(named("name"), "Ελένη");
    await user.type(named("email"), "eleni@example.com");
    await user.click(named("consent"));
    await user.click(submitButton());
    await act(async () => vi.advanceTimersByTime(MIN_FILL_MS));

    expect(chips()).toEqual([]);
    expect(savedList.has(ZOX.id)).toBe(true);
    act(() => savedList.add(KORE));
    expect(chips()).toEqual(["Kronos Kore"]);
  });

  it("attaches as many items as one request takes, and says how many were left out", async () => {
    for (let index = 0; index < ATTACHMENT_LIMITS.items + 2; index += 1) savedList.add({ ...ZOX, id: `item-${index}`, name: `ZOX${index}` });
    await renderPage(contactForm([]));

    expect(chips()).toHaveLength(ATTACHMENT_LIMITS.items);
    expect(attached().parentElement).toHaveTextContent("2 επιλογές της λίστας σας δεν επισυνάφθηκαν");
  });

  it("is one chip for entries that name the same page in the same words, however many the list holds (follow-up 2)", async () => {
    for (let index = 0; index < 50; index += 1) savedList.add({ ...KORE, id: `kore-copy-${index}` });
    savedList.add(ZOX);
    await renderPage(contactForm([]));

    expect(chips()).toEqual(["Kronos Kore", "Zucchetti ZOX5515"]);
    expect(carried()).toEqual([
      { kind: "saved", href: "/collections/kronos-kore" },
      { kind: "saved", href: "/products/zucchetti-zox5515" },
    ]);
    expect(attached().parentElement).not.toHaveTextContent("δεν επισυνάφθηκ");
  });

  it("keeps every copy out of the request once its chip is removed, and a new copy too", async () => {
    savedList.add({ ...KORE, id: "kore-a" });
    savedList.add({ ...KORE, id: "kore-b" });
    await renderPage(contactForm([]));
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(within(attached()).getByRole("button", { name: MESSAGES.el.tpl.enquiryForm.removeItem.replace("{item}", "Kronos Kore") }));

    expect(chips()).toEqual([]);
    act(() => savedList.add({ ...KORE, id: "kore-c" }));
    expect(chips()).toEqual([]);
  });

  it("keeps two selections of one page apart, as the visitor saved them", async () => {
    savedList.add({ ...KORE, id: "kore-pietra", kind: "selection", sel: "Pietra · Matt" });
    savedList.add({ ...KORE, id: "kore-bianco", kind: "selection", sel: "Bianco · Matt" });
    await renderPage(contactForm([]));
    expect(chips()).toEqual(["Kronos Kore · Pietra · Matt", "Kronos Kore · Bianco · Matt"]);
  });

  it("is not attached on a page whose form does not ask for it", async () => {
    savedList.add(ZOX);
    await renderPage(<EnquiryForm {...enquiryFormProps([{ lang: "el", type: "info", context: ["Kore"] }])} live={{ action: async () => ({ outcome: "sent" }), token: "t", sending: true, lang: "el" }} />);
    expect(chips()).toEqual(["Kore"]);
  });
});

describe("a saved item as the request attaches it", () => {
  it("is named by its brand, its name and its selection", () => {
    expect(savedLabel(PV)).toBe("Kronos Pierre Vive · Loire · Noble · 120×280 cm");
    expect(savedLabel({ brand: "", name: "Kore", sel: " " })).toBe("Kore");
  });

  it("is not attached when the server would refuse its words, or when its address is not a record's page of this site", () => {
    expect(savedContextItem({ ...ZOX, name: "α".repeat(ATTACHMENT_LIMITS.label) })).toBeNull();
    expect(savedContextItem({ ...ZOX, name: "ZOX\u2028" })).toBeNull();
    expect(savedContextItem({ ...ZOX, href: "/a b" })).toBeNull();
    expect(savedContextItem({ ...ZOX, href: "/contact" })).toBeNull();
    expect(savedContextItem(ZOX)).toEqual({ id: "saved:/products/zucchetti-zox5515 Zucchetti ZOX5515", label: "Zucchetti ZOX5515", kind: "saved", href: "/products/zucchetti-zox5515" });
  });

  it("is the same chip for any entry that names the same page in the same words (follow-up 2)", () => {
    expect(savedContextItem({ ...ZOX, id: "another-id" })?.id).toBe(savedContextItem(ZOX)?.id);
    expect(savedContextItem({ ...ZOX, sel: "Chrome" })?.id).not.toBe(savedContextItem(ZOX)?.id);
  });
});

describe("the drawer's empty list", () => {
  it("names the plus and the text button on the site's pages, and the system's icon elsewhere", async () => {
    await renderPage(
      <SaveMarkProvider mark="plus">
        <Shortlist id="list" enquiryHref="/contact#enquiry" inline open />
      </SaveMarkProvider>,
    );
    expect(document.querySelector(".ad-shortlist__empty")).toHaveTextContent(MESSAGES.el.site.enquiry.listEmpty);
    unmountPages();
    await renderPage(<Shortlist id="list" enquiryHref="/contact#enquiry" inline open />);
    expect(document.querySelector(".ad-shortlist__empty")).toHaveTextContent(MESSAGES.el.ds.listEmpty);
  });
});
