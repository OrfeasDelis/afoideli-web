// @vitest-environment jsdom
// The kitchen composition page names itself with one h1: the composition module's heading is the page's heading.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { KitchenView } from "@/components/prototype/KitchenView";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

describe("KitchenView", () => {
  it("has exactly one h1, the kitchen's name", () => {
    renderClient(<KitchenView locale="el" />);
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent(/Kover/i);
  });

  it("has the same one h1 in English (round 17)", () => {
    renderClient(<KitchenView locale="en" />, { locale: "en" });
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Kover/i);
  });
});
