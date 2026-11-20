// @vitest-environment jsdom
// The configurators' reading order (round 9): the summary first, then the steps, then the documents, so that on a phone
// the choices are not pushed down by the list of files. From 1024px the stylesheet seats the documents under the summary.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ITACA_PATH } from "@/components/prototype/configurator/itaca";
import { ItacaConfigurator } from "@/components/prototype/configurator/ItacaConfigurator";
import { itacaData } from "@/components/prototype/configurator/itaca-data";
import { OCTO_PATH } from "@/components/prototype/configurator/octo-x";
import { OctoXConfigurator } from "@/components/prototype/configurator/OctoXConfigurator";
import { octoXData } from "@/components/prototype/configurator/octo-x-data";
import { renderClient } from "../behaviour/render-client.tsx";

/** The selection bar watches the steps with an IntersectionObserver, which jsdom lacks. */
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

/** True when `first` comes before `second` in the document. */
const before = (first: Element, second: Element): boolean => Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

function expectOrder(container: HTMLElement, documentsTitle = "Έγγραφα"): void {
  const summary = container.querySelector(".site-config__summary");
  const steps = container.querySelector(".site-config__steps");
  const documents = container.querySelector(".site-config__documents");
  if (summary === null || steps === null || documents === null) throw new Error("The configurator lacks a part");
  expect(summary).not.toContainElement(documents as HTMLElement);
  expect(before(summary, steps)).toBe(true);
  expect(before(steps, documents)).toBe(true);
  expect(screen.getAllByRole("heading", { name: documentsTitle })).toHaveLength(1);
}

describe("the configurators' reading order", () => {
  it("puts the Octo X documents after the steps", () => {
    const { container } = renderClient(<OctoXConfigurator data={octoXData("el")} path={OCTO_PATH} enquiryHref="#enquiry" />);
    expectOrder(container);
  });

  it("keeps the order in English, with the English headings (round 17)", () => {
    const octo = renderClient(<OctoXConfigurator data={octoXData("en")} path={`/en${OCTO_PATH}`} enquiryHref="#enquiry" />, { locale: "en" });
    expectOrder(octo.container, "Documents");
    cleanup();
    const itaca = renderClient(<ItacaConfigurator data={itacaData("en")} path={`/en${ITACA_PATH}`} enquiryHref="#enquiry" />, { locale: "en" });
    expectOrder(itaca.container, "Documents");
    expect(itaca.container.querySelector(".site-config__summary")?.textContent ?? "").not.toMatch(/\p{Script=Greek}/u);
  });

  it("puts the Itaca documents after the steps", () => {
    const { container } = renderClient(<ItacaConfigurator data={itacaData("el")} path={ITACA_PATH} enquiryHref="#enquiry" />);
    expectOrder(container);
  });
});
