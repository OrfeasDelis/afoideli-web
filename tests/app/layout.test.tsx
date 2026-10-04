// Step 1.9: what the layout gives every page's client components. next-intl's provider surrounds .ad-page, so that a
// client component reads the page's language and messages, and the page's one toast is the last child of .ad-page,
// after the page, as the system's pages end with tpl.toast. The layout is called as a function, as in fonts.test.ts;
// next/font/local and setRequestLocale need Next.js and are mocked. No colour or font literal appears here: npm run
// verify scans this file too.
import { NextIntlClientProvider } from "next-intl";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import LocaleLayout from "../../app/[locale]/layout.tsx";
import { Toast } from "../../components/ds/Toast/index.ts";
import { routing } from "../../i18n/routing.ts";

vi.mock("next/font/local", () => ({ default: () => ({ className: "font-under-test", variable: "font-variable-under-test" }) }));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));

interface WithChildren {
  readonly children?: ReactNode;
  readonly className?: string;
}

/** An element's children that are elements, in order. */
function childElements(element: ReactElement<WithChildren>): readonly ReactElement<WithChildren>[] {
  const children: readonly ReactNode[] = Array.isArray(element.props.children) ? element.props.children : [element.props.children];
  return children.filter((child): child is ReactElement<WithChildren> => isValidElement(child));
}

describe.each(routing.locales)("the layout in %s", (locale) => {
  it("gives client components next-intl around .ad-page, and ends .ad-page with the page's one toast", async () => {
    const page = <main id="main" />;
    const html: ReactElement<WithChildren> = await LocaleLayout({ children: page, params: Promise.resolve({ locale }) });
    const [body] = childElements(html);
    const [provider] = body ? childElements(body) : [];
    expect(provider?.type).toBe(NextIntlClientProvider);
    const [shell] = provider ? childElements(provider) : [];
    expect(shell?.props.className).toBe("ad-page");
    expect(shell ? childElements(shell).map((child) => child.type) : []).toEqual([page.type, Toast]);
  });
});
