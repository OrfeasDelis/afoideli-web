// @vitest-environment jsdom
// The card's save toggle as a plus that turns into a cross (components/ui/SaveButton/SaveMark.tsx), by the owner's
// decision. Inside SaveMarkProvider the card's toggle draws one plus mark under the site-savebtn class, which turns it
// 45° once the item is saved; its state stays aria-pressed and its label names the item, as the original toggle writes
// them. Outside the provider the toggle keeps the original's two icons (the parity tests cover that markup).
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SaveMarkProvider, SaveToggle } from "@/components/ui/SaveButton";
import type { SavedItem } from "@/components/ui/behaviour";
import { renderClient } from "../behaviour/render-client.tsx";

const KORE: SavedItem = { id: "kore", kind: "collection", name: "Kore", brand: "Kronos", href: "/collections/kore" };

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("the card save toggle inside SaveMarkProvider", () => {
  it("draws one plus mark under the site class", () => {
    const { container } = renderClient(
      <SaveMarkProvider mark="plus">
        <SaveToggle item={KORE} />
      </SaveMarkProvider>,
    );
    const toggle = container.querySelector("button");
    expect(toggle).toHaveClass("ad-savebtn", "site-savebtn");
    expect(toggle?.querySelectorAll("svg")).toHaveLength(1);
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(toggle).toHaveAccessibleName("Προσθήκη στη λίστα επιλογών: Kore");
  });

  it("is pressed and offers removal once clicked, and released by a second click", async () => {
    const user = userEvent.setup();
    renderClient(
      <SaveMarkProvider mark="plus">
        <SaveToggle item={KORE} />
      </SaveMarkProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Προσθήκη στη λίστα επιλογών: Kore" }));
    const pressed = screen.getByRole("button", { name: "Αφαίρεση από τη λίστα επιλογών: Kore" });
    expect(pressed).toHaveAttribute("aria-pressed", "true");
    await user.click(pressed);
    expect(screen.getByRole("button", { name: "Προσθήκη στη λίστα επιλογών: Kore" })).toHaveAttribute("aria-pressed", "false");
  });

  it("leaves the text button unchanged", () => {
    const { container } = renderClient(
      <SaveMarkProvider mark="plus">
        <SaveToggle variant="secondary" item={KORE} />
      </SaveMarkProvider>,
    );
    expect(container.querySelector(".site-savebtn")).toBeNull();
  });
});

describe("the card save toggle outside the provider", () => {
  it("keeps the original design package's two icons", () => {
    const { container } = renderClient(<SaveToggle item={KORE} />);
    const toggle = container.querySelector("button");
    expect(toggle).not.toHaveClass("site-savebtn");
    expect(toggle?.querySelectorAll("svg")).toHaveLength(2);
  });
});
