// Client rendering for the behaviour tests of the interactive ports (step 1.9): a component rendered by Testing Library
// into the jsdom page, inside next-intl's provider with the site's messages, as app/[locale]/layout.tsx gives it to
// every client component. Callers set `// @vitest-environment jsdom` and call cleanup after each test.
import { render, type RenderResult } from "@testing-library/react";
import type { ReactElement } from "react";
import type { Lang } from "../fixtures/system-bundle.ts";
import { TestIntlProvider } from "../parity/render-react.tsx";

export interface RenderClientOptions {
  /** The page's language; Greek by default, as at the site's root. */
  readonly locale?: Lang;
}

/** Renders the element into the page as the browser does, with the site's messages in the page's language. */
export function renderClient(element: ReactElement, { locale = "el" }: RenderClientOptions = {}): RenderResult {
  return render(<TestIntlProvider locale={locale}>{element}</TestIntlProvider>);
}
