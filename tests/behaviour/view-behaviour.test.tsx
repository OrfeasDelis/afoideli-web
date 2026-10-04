// @vitest-environment jsdom
// Step 1.9: the ported views take the behaviour a client component attaches to their <button> (ButtonBehaviour in
// components/ds/types.ts): what a 1.8 hook returns for the button, its ref, its click handler and the aria-* state it
// manages, spread after the view's own attributes, so the hook's state wins. Without it the views render as in step 1.7
// (their parity tests). No colour or font literal appears here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, type ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useDisclosure } from "@/components/ds/behaviour";
import { Button, IconButton } from "@/components/ds/Button";
import { SaveButton } from "@/components/ds/SaveButton";
import { renderClient } from "./render-client.tsx";

/** A ghost button that discloses a panel, as the filter sheet's facets and the technical data do (M-8). */
function DisclosurePage(): ReactElement {
  const disclosure = useDisclosure();
  return (
    <>
      <Button variant="ghost" behaviour={disclosure.buttonProps}>
        [Test copy] details
      </Button>
      <div {...disclosure.panelProps}>[Test copy] panel</div>
    </>
  );
}

afterEach(cleanup);

describe("a view's button with behaviour", () => {
  it("Button carries a disclosure's aria-expanded and aria-controls and opens its panel", async () => {
    renderClient(<DisclosurePage />);
    const button = screen.getByRole("button", { name: "[Test copy] details" });
    const panel = document.getElementById(button.getAttribute("aria-controls") ?? "");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(panel).toHaveAttribute("hidden");

    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(panel).not.toHaveAttribute("hidden");
  });

  it("IconButton gets the click and gives the hook its element", async () => {
    const onClick = vi.fn();
    const ref = createRef<HTMLButtonElement>();
    renderClient(<IconButton icon="close" label="Κλείσιμο" behaviour={{ ref, onClick }} />);
    const button = screen.getByRole("button", { name: "Κλείσιμο" });
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(ref.current).toBe(button);
  });

  it("SaveButton gets the click", async () => {
    const onClick = vi.fn();
    renderClient(<SaveButton name="Kore" behaviour={{ onClick }} />);
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("lets the hook's state win over the view's own", () => {
    renderClient(<IconButton icon="menu" label="Μενού" expanded={false} behaviour={{ "aria-expanded": "true" }} />);
    expect(screen.getByRole("button", { name: "Μενού" })).toHaveAttribute("aria-expanded", "true");
  });
});
