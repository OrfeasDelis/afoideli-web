// The site's pages are rendered for each request (app/[locale]/layout.tsx), since only a page rendered for its request
// can carry that request's nonce: Next.js puts it on the scripts while it renders, and a page prerendered at build time is
// sent as it was built, so its inline payload scripts would be blocked (lib/security/headers.ts). The segment config is
// read from the layout every page and the preview route sit under. next/font/local and setRequestLocale need Next.js and
// are mocked, as in tests/app/layout.test.tsx. No colour or font literal appears here: npm run verify scans this file too.
import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/local", () => ({ default: () => ({ className: "font-under-test", variable: "font-variable-under-test" }) }));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));
// The layout reads the error page's contact through the content layer (round 17, wave 8, BR-14), which is server-only.
vi.mock("server-only", () => ({}));

describe("the locale layout", () => {
  it("renders every page for its request, so that every page can carry its response's nonce", async () => {
    const layout = await import("../../app/[locale]/layout.tsx");
    expect(layout.dynamic).toBe("force-dynamic");
  });
});
