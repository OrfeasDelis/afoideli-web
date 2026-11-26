// @vitest-environment jsdom
// components/ui/Gallery, controlled: a client parent may hold the gallery's choice, so that a finish chosen elsewhere
// on the page shows its photograph and a thumbnail chosen here can tell the page which finish it shows. Left alone,
// the gallery keeps its own choice exactly as the original design package's does (tests/behaviour/gallery.test.tsx,
// which compares it with bundle.js).
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Gallery } from "@/components/ui/Gallery";
import { galleryProps } from "@/components/ds-preview/demo/props/gallery";
import { fixtureArgs, MESSAGES, TestIntlProvider } from "../parity/component-parity.ts";
import { renderClient } from "./render-client.tsx";

const images = galleryProps(fixtureArgs("gallery", "el", "Dave Cabinet Highline, five images")).images;
const { ds } = MESSAGES.el;

/** The stage's alt text: which of the five images the stage shows. */
const stageAlt = (container: HTMLElement): string | null => container.querySelector(".ad-gallery__stage > img")?.getAttribute("alt") ?? null;

afterEach(cleanup);

describe("Gallery with a client parent holding its choice", () => {
  it("shows the image at `current`, and the thumbnail of that image is the current one", () => {
    const { container } = renderClient(<Gallery images={images} current={2} />);
    expect(stageAlt(container)).toBe(images[2].image.alt);
    const current = container.querySelectorAll('.ad-gallery__thumb[aria-current="true"]');
    expect(current).toHaveLength(1);
    expect(container.querySelectorAll(".ad-gallery__thumb")[2]).toBe(current[0]);
  });

  it("follows `current` when the parent changes it, and says nothing: the parent announces its own choice", () => {
    const { container, rerender } = renderClient(<Gallery images={images} current={0} />);
    rerender(
      <TestIntlProvider locale="el">
        <Gallery images={images} current={3} />
      </TestIntlProvider>,
    );
    expect(stageAlt(container)).toBe(images[3].image.alt);
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent("");
  });

  it("reports the position a visitor chooses, wrapping at the ends, and moves only when the parent moves it", async () => {
    const onCurrentChange = vi.fn();
    const { container } = renderClient(<Gallery images={images} current={0} onCurrentChange={onCurrentChange} />);
    await userEvent.click(screen.getByRole("button", { name: ds.next }));
    expect(onCurrentChange).toHaveBeenLastCalledWith(1);
    expect(stageAlt(container)).toBe(images[0].image.alt);
    await userEvent.click(screen.getByRole("button", { name: ds.prev }));
    expect(onCurrentChange).toHaveBeenLastCalledWith(images.length - 1);
  });

  it("announces the image a visitor chooses inside the gallery", async () => {
    const { container } = renderClient(<Gallery images={images} current={0} onCurrentChange={() => undefined} />);
    await userEvent.click(screen.getByRole("button", { name: ds.next }));
    expect(container.querySelector('[aria-live="polite"]')).not.toHaveTextContent(/^$/);
  });

  it("works with a parent that holds the choice in state", async () => {
    function Parent(): ReactElement {
      const [current, setCurrent] = useState(1);
      return <Gallery images={images} current={current} onCurrentChange={setCurrent} />;
    }
    const { container } = renderClient(<Parent />);
    expect(stageAlt(container)).toBe(images[1].image.alt);
    await userEvent.click(screen.getByRole("button", { name: ds.next }));
    expect(stageAlt(container)).toBe(images[2].image.alt);
  });

  it("refuses a position the gallery does not have", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => renderClient(<Gallery images={images} current={images.length} />)).toThrow(RangeError);
    expect(() => renderClient(<Gallery images={images} current={-1} />)).toThrow(RangeError);
    quiet.mockRestore();
  });
});

describe("Gallery left alone", () => {
  it("keeps its own choice, as before, and reports it when asked", async () => {
    const onCurrentChange = vi.fn();
    const { container } = renderClient(<Gallery images={images} onCurrentChange={onCurrentChange} />);
    await userEvent.click(screen.getByRole("button", { name: ds.next }));
    expect(stageAlt(container)).toBe(images[1].image.alt);
    expect(onCurrentChange).toHaveBeenLastCalledWith(1);
  });
});
