// @vitest-environment jsdom
// Button and Downloads (components/ui): a file to download is a plain link, never Next.js's Link. Next.js prefetches
// every Link that scrolls into view, which for a document fetches the whole file in the background without a click
// (9,894,907 bytes of a PDF on one product page, measured in the browser). A page is reached through Link, so it is
// prefetched. Next.js's Link is replaced here by a marked one, so the test sees which of the two each button renders;
// the markup a visitor gets is the same <a> either way (the parity tests compare it with the original design
// package's).
import "@testing-library/jest-dom/vitest";
import { cleanup, render } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { readonly children?: ReactElement | string }) => (
    <a data-next-link="" {...props}>
      {children}
    </a>
  ),
}));

import { Button } from "@/components/ui/Button";
import { Downloads, type DownloadView } from "@/components/ui/Downloads";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const HOSTED: DownloadView = { label: "Κατάλογος", type: "PDF", size: "9,4 MB", lang: "IT · EN", source: "Maker", status: "available", url: "/media/catalogue.pdf" };
const ON_REQUEST: DownloadView = { label: "Σχέδια", type: "DWG", size: "—", lang: "—", source: "Maker", status: "request", url: "" };

describe("a button that is a link", () => {
  it("is a plain link when it downloads a file, which nothing fetches before a click", () => {
    const { container } = render(
      <Button href="/media/catalogue.pdf" download variant="secondary">
        Λήψη
      </Button>,
    );
    const link = container.querySelector("a");
    expect(link).toHaveAttribute("href", "/media/catalogue.pdf");
    expect(link).toHaveAttribute("download");
    expect(link).toHaveClass("ad-btn", "ad-btn--secondary");
    expect(link).not.toHaveAttribute("data-next-link");
  });

  it("stays Next.js's Link when it leads to a page", () => {
    const { container } = render(<Button href="/contact">Επικοινωνία</Button>);
    expect(container.querySelector("a")).toHaveAttribute("data-next-link");
  });
});

describe("the documents list", () => {
  it("downloads a hosted file through a plain link, and leads to the form for a document sent on request through Link", () => {
    const { container } = renderClient(<Downloads items={[HOSTED, ON_REQUEST]} enquiryHref="#enquiry" />);
    const [download, request] = [...container.querySelectorAll("a.ad-download__action")];
    expect(download).toHaveAttribute("download");
    expect(download).not.toHaveAttribute("data-next-link");
    expect(request).toHaveAttribute("href", "#enquiry");
    expect(request).toHaveAttribute("data-next-link");
  });
});
