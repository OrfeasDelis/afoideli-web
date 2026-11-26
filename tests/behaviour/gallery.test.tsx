// @vitest-environment jsdom
// Gallery's behaviour (components/ui/Gallery), from the keyboard table of the original design package's accessibility
// document («Gallery: thumbnails are buttons with aria-current; ← → step when the gallery has focus; changes
// announced») and its Gallery README (announced politely: «Εικόνα 2 από 5: …»). After each step the gallery has the
// original's markup after the same click or key, with bundle.js's bindGallery (systemAfter): the stage shows the
// image, the counter its number, the current thumbnail carries aria-current, the caption lists what the image shows,
// and the live region, present from the start, says which image it is. On the gallery's elements only aria-current
// changes, besides the stage image, which shows the next file. No colour or font literal appears here: npm run verify
// scans tests too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Gallery } from "@/components/ui/Gallery";
import {
  expectComponentParity,
  fixtureArgs,
  LANGS,
  MESSAGES,
  renderTemplate,
  TestIntlProvider,
  systemAfter,
  templateWording,
  type Lang,
  type SystemPage,
} from "../parity/component-parity.ts";
import { galleryProps } from "@/components/ds-preview/demo/props/gallery";
import { renderClient } from "./render-client.tsx";

const FIXTURE = "Dave Cabinet Highline, five images";

const args = (lang: Lang): readonly unknown[] => fixtureArgs("gallery", lang, FIXTURE);

function renderGallery(lang: Lang): HTMLElement {
  const { container } = renderClient(<Gallery {...galleryProps(args(lang))} />, { locale: lang });
  const gallery = container.querySelector<HTMLElement>(".ad-gallery");
  if (gallery === null) throw new Error("Gallery rendered no .ad-gallery");
  return gallery;
}

function systemGallery(lang: Lang, action: (page: SystemPage) => void): string {
  return systemAfter(renderTemplate("gallery", ...args(lang)), lang, action);
}

/** The words the gallery uses for image n of the five, in lang: the thumbnail's name and the announcement. */
function imageLabel(lang: Lang, position: number): string {
  const images = galleryProps(args(lang)).images;
  return MESSAGES[lang].tpl.gallery.imageLabel
    .replace("{index}", String(position))
    .replace("{total}", String(images.length))
    .replace("{alt}", images[position - 1].image.alt);
}

function liveRegion(gallery: HTMLElement): HTMLElement {
  const region = gallery.querySelector<HTMLElement>('[aria-live="polite"]');
  if (region === null) throw new Error("The gallery has no polite live region");
  return region;
}

/** The attributes changed on the gallery's elements other than its stage image, which shows another file each step. */
function watchBesideStage(gallery: HTMLElement): () => readonly string[] {
  const stage = gallery.querySelector(".ad-gallery__stage > img");
  const names = new Set<string>();
  const collect = (records: readonly MutationRecord[]): void => {
    for (const record of records) if (record.target !== stage && record.attributeName !== null) names.add(record.attributeName);
  };
  const observer = new MutationObserver(collect);
  observer.observe(gallery, { attributes: true, subtree: true });
  return () => {
    collect(observer.takeRecords());
    observer.disconnect();
    return [...names].sort();
  };
}

afterEach(cleanup);

describe.each(LANGS)("Gallery in %s", (lang) => {
  const { ds } = MESSAGES[lang];

  it("shows the next image with its button, as the original design package's gallery does, and announces it", async () => {
    const gallery = renderGallery(lang);
    const changed = watchBesideStage(gallery);
    expect(liveRegion(gallery)).toHaveTextContent("");
    await userEvent.click(screen.getByRole("button", { name: ds.next }));
    expectComponentParity(systemGallery(lang, ({ find }) => find("[data-ad-gallery-next]").click()), gallery.outerHTML, templateWording(lang));
    expect(liveRegion(gallery)).toHaveTextContent(imageLabel(lang, 2));
    expect(changed()).toEqual(["aria-current"]);
  });

  it("goes from the first image to the last with the previous button, as the original design package's gallery does", async () => {
    const gallery = renderGallery(lang);
    await userEvent.click(screen.getByRole("button", { name: ds.prev }));
    expectComponentParity(systemGallery(lang, ({ find }) => find("[data-ad-gallery-prev]").click()), gallery.outerHTML, templateWording(lang));
    expect(screen.getByRole("button", { name: imageLabel(lang, 5) })).toHaveAttribute("aria-current", "true");
  });

  it("shows a thumbnail's image, as the original design package's thumbnail does", async () => {
    const gallery = renderGallery(lang);
    await userEvent.click(screen.getByRole("button", { name: imageLabel(lang, 4) }));
    expectComponentParity(systemGallery(lang, ({ find }) => find('[data-ad-thumb="3"]').click()), gallery.outerHTML, templateWording(lang));
    expect(liveRegion(gallery)).toHaveTextContent(imageLabel(lang, 4));
  });

  it("steps with → and ← while the gallery or one of its buttons has focus, as the original design package's keys do", async () => {
    const user = userEvent.setup();
    const gallery = renderGallery(lang);
    const changed = watchBesideStage(gallery);
    gallery.focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowLeft}");
    screen.getByRole("button", { name: imageLabel(lang, 1) }).focus();
    await user.keyboard("{ArrowLeft}");
    const system = systemGallery(lang, ({ find, press }) => {
      find(".ad-gallery").focus();
      ["ArrowRight", "ArrowRight", "ArrowRight", "ArrowLeft"].forEach(press);
      find('[data-ad-thumb="0"]').focus();
      press("ArrowLeft");
    });
    expectComponentParity(system, gallery.outerHTML, templateWording(lang));
    expect(liveRegion(gallery)).toHaveTextContent(imageLabel(lang, 2));
    expect(changed()).toEqual(["aria-current"]);
  });

  it("names the image in the stage and leaves the thumbnails' images to their buttons' names", () => {
    const gallery = renderGallery(lang);
    const [first] = galleryProps(args(lang)).images;
    expect(gallery.querySelector(".ad-gallery__stage > img")).toHaveAttribute("alt", first.image.alt);
    for (const image of gallery.querySelectorAll(".ad-gallery__thumb > img")) expect(image).toHaveAttribute("alt", "");
  });
});

describe("Gallery", () => {
  it("leaves arrow keys with a modifier to the browser, which may use them to go back or forward", async () => {
    const user = userEvent.setup();
    const gallery = renderGallery("el");
    gallery.focus();
    await user.keyboard("{Alt>}{ArrowLeft}{/Alt}{Control>}{ArrowRight}{/Control}{Meta>}{ArrowRight}{/Meta}");
    expect(screen.getByRole("button", { name: imageLabel("el", 1) })).toHaveAttribute("aria-current", "true");
    expect(fireEvent.keyDown(gallery, { key: "ArrowLeft", altKey: true })).toBe(true);
    expect(fireEvent.keyDown(gallery, { key: "ArrowRight" })).toBe(false);
  });

  it("is reached with Tab at previous, next and each thumbnail, never at the gallery itself; Enter and Space press them", async () => {
    const user = userEvent.setup();
    const gallery = renderGallery("el");
    const { ds } = MESSAGES.el;
    await user.tab();
    expect(screen.getByRole("button", { name: ds.prev })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: ds.next })).toHaveFocus();
    await user.keyboard("{Enter}");
    for (const position of [1, 2, 3, 4, 5]) {
      await user.tab();
      expect(screen.getByRole("button", { name: imageLabel("el", position) })).toHaveFocus();
    }
    await user.keyboard(" ");
    expect(screen.getByRole("button", { name: imageLabel("el", 5) })).toHaveAttribute("aria-current", "true");
    expect(gallery).toHaveAttribute("tabindex", "-1");
  });

  it("anchors a photograph that covers the stage at the position its view gives", async () => {
    const [first, second] = galleryProps(args("el")).images;
    const images = [{ ...first, image: { ...first.image, position: "50% 62%" } }, second];
    const { container } = renderClient(<Gallery images={images} />);
    const stage = container.querySelector(".ad-gallery__stage > img");
    expect(stage).toHaveStyle({ objectPosition: "50% 62%" });
    await userEvent.click(screen.getByRole("button", { name: MESSAGES.el.ds.next }));
    expect(stage).not.toHaveStyle({ objectPosition: "50% 62%" });
  });

  it("hydrates the server's markup without a mismatch", async () => {
    const page = (
      <TestIntlProvider locale="el">
        <Gallery {...galleryProps(args("el"))} />
      </TestIntlProvider>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(page);
    document.body.append(container);
    const recoverable = vi.fn();
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(container, page, { onRecoverableError: recoverable });
    });
    expect(recoverable).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: MESSAGES.el.ds.next }));
    expect(screen.getByRole("button", { name: imageLabel("el", 2) })).toHaveAttribute("aria-current", "true");
    act(() => root?.unmount());
    container.remove();
  });
});
