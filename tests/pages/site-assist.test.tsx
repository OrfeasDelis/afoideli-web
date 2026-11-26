// @vitest-environment jsdom
// The help block under the listings (components/pages/SiteAssist.tsx): drawn with its copy, and not at all when the
// production stage has left its title or its body out (copy that began with «[PLACEHOLDER]», which that stage renders
// as nothing), never half a block; a showroom's page draws no empty paragraph of its description and no empty deck.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { NotFoundView } from "@/components/pages/NotFoundView";
import { ShowroomPageView } from "@/components/pages/ShowroomViews";
import { SiteAssist } from "@/components/pages/SiteAssist";
import { getShowroom } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

describe("SiteAssist", () => {
  it("draws the help block with its title and body", () => {
    const { container } = renderClient(<SiteAssist assist={{ title: "Χρειάζεστε βοήθεια;", body: "Μιλήστε μαζί μας." }} visitHref="/contact" />);
    expect(container.querySelector(".ad-assist")).toHaveTextContent("Χρειάζεστε βοήθεια;");
  });

  it.each([
    ["no copy at all", { title: "", body: "" }],
    ["a title alone", { title: "Χρειάζεστε βοήθεια;", body: "" }],
    ["a body alone", { title: " ", body: "Μιλήστε μαζί μας." }],
  ])("draws nothing for %s", (_label, assist) => {
    const { container } = renderClient(<SiteAssist assist={assist} visitHref="/contact" />);
    expect(container.innerHTML).toBe("");
  });

  it("leaves Not found without the block when its copy is left out, its buttons kept", () => {
    const { container } = renderClient(<NotFoundView assist={{ title: "", body: "" }} />);
    expect(container.querySelector(".ad-assist")).toBeNull();
    expect(container.querySelectorAll(".ad-btn")).toHaveLength(2);
  });
});

describe("a showroom's page", () => {
  it("draws no deck and no paragraph for an introduction and a description left out", async () => {
    const room = await getShowroom("el", "peristeri");
    if (room === null) throw new Error("no Peristeri");
    const { container } = renderClient(<ShowroomPageView room={{ ...room, intro: "", description: ["", ""] }} other={null} showrooms={[room]} />);
    expect(container.querySelector(".ad-cols .ad-body-lg")).toBeNull();
    expect(container.querySelector(".fb-page-hero .deck, .fb-page-hero p:not(.kicker)")).toBeNull();
  });
});
