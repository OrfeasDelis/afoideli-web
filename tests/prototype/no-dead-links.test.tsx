// @vitest-environment jsdom
// No link in the body of a prototype page goes to "#" or to the shared «not built yet» page (round 11, task 2): the consent
// line of every enquiry form reads as words, and a «Στη φωτογραφία» row is a link to its collection's page or plain text.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { demo } from "@/components/ds-preview/demo/data";
import { CollectionPage } from "@/components/floor-bath/collection";
import { ContactView } from "@/components/prototype/ContactView";
import { demoCollectionPage } from "@/components/prototype/demo-collection-view";
import { EnquirySection } from "@/components/prototype/EnquirySection";
import { KitchenView } from "@/components/prototype/KitchenView";
import { HighlineView } from "@/components/prototype/ModelViews";
import type { ShowroomView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

/** Pierre Vive's page: the one collection template, from the demo dataset's adapter. */
function PierreVive(): ReactElement {
  const page = demoCollectionPage("pierre-vive");
  if (page === null) throw new Error("The demo dataset has no Pierre Vive");
  return <CollectionPage collection={page.view} openIssues={page.openIssues} />;
}

const room = (id: string, name: string): ShowroomView =>
  ({ id, name, address: ["Οδός 1"], phones: ["210 1111111"], email: "a@b.gr", maps: "https://maps.example/x", hours: [{ days: "Δευ", time: "9:00" }] }) as unknown as ShowroomView;

const deadLinks = (element: ReactElement): (string | null)[] => {
  const { container } = renderClient(element);
  return [...container.querySelectorAll("a")].map((link) => link.getAttribute("href")).filter((href) => href === "#" || href === "/soon");
};

describe("the consent line", () => {
  it("is plain words with no link in an enquiry section and on the Contact page", () => {
    const section = renderClient(<EnquirySection name="Flow" />).container;
    expect(section.querySelector(".ad-consent a")).toBeNull();
    expect(section.querySelector(".ad-consent")).not.toHaveTextContent("Πολιτική απορρήτου");
    cleanup();
    const contact = renderClient(<ContactView showrooms={[room("peristeri", "Περιστέρι"), room("kolonaki", "Κολωνάκι")]} company={{ email: "a@b.gr", web: "example.gr" }} />).container;
    expect(contact.querySelector(".ad-consent a")).toBeNull();
  });
});

describe("the «Στη φωτογραφία» rows", () => {
  it("lead a colour of Pierre Vive to the range of the collection page it stands on", () => {
    const { container } = renderClient(<PierreVive />);
    const editorial = [...container.querySelectorAll("#editorial .ad-shown a")].map((link) => link.getAttribute("href"));
    expect(editorial).toEqual(["#range", "#range"]);
    expect(container.querySelector("#range")).not.toBeNull();
  });

  it("have no dead link on the collection page, the kitchen page and the Highline page", () => {
    expect(deadLinks(<PierreVive />)).toEqual([]);
    cleanup();
    expect(deadLinks(<KitchenView />)).toEqual([]);
    cleanup();
    expect(deadLinks(<HighlineView />)).toEqual([]);
  });

  it("link the kitchen's rows to the collection page and leave rows without a collection as text", () => {
    const { container } = renderClient(<KitchenView />);
    const rows = container.querySelectorAll(".ad-shown li");
    expect(rows.length).toBe(demo.kitchen.shown.length);
    for (const row of rows) {
      const link = row.querySelector("a");
      if (link !== null) expect(link.getAttribute("href")).toBe("/collections/pierre-vive");
    }
  });
});
