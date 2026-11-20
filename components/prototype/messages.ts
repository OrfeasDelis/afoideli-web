// The site's messages for the prototype's server code that runs outside a component: the async pages, the demo dataset's
// adapters and the page titles (round 17). The same files next-intl loads for every request (i18n/request.ts), read with
// next-intl's own translator, for an explicit language: a component reads its words with useTranslations instead. A
// message missing from a file is an error here, never its key shown as text (tests/site/messages-languages.test.ts keeps
// the two files' keys equal). Server code only: no client component imports this, so neither file is sent to the browser
// (tests/site/server-messages.test.ts).
import { createTranslator, type IntlError } from "next-intl";
import type { Translate } from "@/components/site/i18n";
import type { Locale } from "@/lib/content/constants";
import elMessages from "@/messages/el.json";
import enMessages from "@/messages/en.json";

const MESSAGES = { el: elMessages, en: enMessages } as const;

function fail(error: IntlError): never {
  throw error;
}

/** The translator of `namespace` («site.listing») in `locale`, or of the whole files without one. */
export function siteTranslator(locale: Locale, namespace?: string): Translate {
  // next-intl types a translator by the messages' shape and a literal namespace; this one takes any namespace and key, and
  // the tests check that each exists in both files, so it is typed as the site's Translate.
  return createTranslator({ locale, messages: MESSAGES[locale], namespace: namespace as never, onError: fail }) as unknown as Translate;
}
