// What the site's form sends beside the visitor's fields (lib/mail/rules.ts, CARRIED): the page's language, the token
// that dates the form, each attached item as JSON (its words, what it is, its page on this site), the category the
// request is about as its id (D-07), and the honeypot. The
// honeypot is a text field that people never see or reach (visually hidden, out of the tab order, hidden from assistive
// technology, autocomplete off) and that a script filling in every field fills in; the server refuses a request that
// has it filled. These are in the page's markup, so a submit made before the page's scripts run sends them too.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import type { Locale } from "@/lib/content/constants";
import { CARRIED, type CarriedItem } from "@/lib/mail/rules";
import type { EnquiryContextItem } from "./types";

export interface CarriedFieldsProps {
  readonly lang: Locale;
  readonly token: string;
  readonly items: readonly EnquiryContextItem[];
  /** The honeypot's id, for its label. */
  readonly trapId: string;
}

/** An attached item as the form sends it (a category goes as its id, never as an item). */
export function carriedItem(item: EnquiryContextItem): string {
  const kind = item.kind === undefined || item.kind === "category" ? "page" : item.kind;
  const carried: CarriedItem = { kind, label: item.label, ...(item.href === undefined ? {} : { href: item.href }) };
  return JSON.stringify(carried);
}

/** The category chip, which the form sends as the category's id; the other items, each as its JSON. */
function isCategory(item: EnquiryContextItem): boolean {
  return item.kind === "category";
}

export function CarriedFields({ lang, token, items, trapId }: CarriedFieldsProps): ReactElement {
  const t = useTranslations("site.enquiry");
  return (
    <>
      <input type="hidden" name={CARRIED.lang} value={lang} />
      <input type="hidden" name={CARRIED.token} value={token} />
      {items.map((item) =>
        isCategory(item) ? (
          <input key={item.id} type="hidden" name={CARRIED.category} value={item.ref ?? ""} />
        ) : (
          <input key={item.id} type="hidden" name={CARRIED.item} value={carriedItem(item)} />
        ),
      )}
      <div className="ad-sr" aria-hidden="true">
        <label htmlFor={trapId}>{t("trapLabel")}</label>
        <input type="text" id={trapId} name={CARRIED.trap} tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>
    </>
  );
}
