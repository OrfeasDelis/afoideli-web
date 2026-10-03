// React output for the parity harness (SITE_PLAN.md 4.4, step 1.6): an element rendered to static markup inside
// next-intl, with the language and the messages the site uses. harness.ts re-exports renderReact.
import { IntlErrorCode, NextIntlClientProvider, type IntlError } from "next-intl";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import elMessages from "../../messages/el.json";
import enMessages from "../../messages/en.json";
import type { Lang } from "../fixtures/system-bundle.ts";

const MESSAGES = { el: elMessages, en: enMessages } as const;

/**
 * Fails the render on any next-intl error but an environment fallback. use-intl reports a missing time zone once, on
 * the first translation rendered on a server; the site's i18n/request.ts sets none either, and the warning changes
 * no markup unless dates are formatted.
 */
function failOnIntlError(error: IntlError): void {
  if (error.code === IntlErrorCode.ENVIRONMENT_FALLBACK) return;
  throw error;
}

/**
 * Renders a React element to static markup inside NextIntlClientProvider, with the language and the
 * messages/<locale>.json the site uses, so that ported components read their strings with useTranslations as they
 * will on the site. A missing or malformed message throws instead of rendering its key.
 */
export function renderReact(element: ReactElement, { locale }: { readonly locale: Lang }): string {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]} onError={failOnIntlError}>
      {element}
    </NextIntlClientProvider>,
  );
}
