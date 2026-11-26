// Where the product sheet's trail leads back to. It stands apart from model.ts, which the sheet's options (a client
// component) import: this rule reaches the pages' navigation (components/pages/record-back.ts), which reads the message
// files (a category's name, site.categories) and the demo dataset, and neither belongs in the browser's bundle
// (tests/site/server-messages.test.ts).
import { recordBack, type RecordBack } from "@/components/pages/record-back";
import type { ProductView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";

/** The category page of the category the product's record names, else the view's own way back (a demo product's category page). */
export function sheetBack(view: ProductView, locale: Locale): RecordBack {
  return recordBack(view.category, locale) ?? { href: view.back.href, label: view.back.label };
}
