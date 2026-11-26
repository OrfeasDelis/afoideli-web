// What the site's form sends beside the visitor's fields (lib/mail/rules.ts, CARRIED): the page's language, the token
// that dates the form, the page's own address (page-path.ts), each attached item as JSON (what it is, and a choice's or
// a saved item's page on this site), the category the request is about, as its id, and the honeypot. The
// honeypot is a text field that people never see or reach (visually hidden, out of the tab order, hidden from assistive
// technology, autocomplete off) and that a script filling in every field fills in; the server refuses a request that
// has it filled. These are in the page's markup, so a submit made before the page's scripts run, or without them and
// without a Referer, sends them too.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import type { Locale } from "@/lib/content/constants";
import { CARRIED, type CarriedItem } from "@/lib/mail/rules";
import type { EnquiryContextItem } from "./types";

export interface CarriedFieldsProps {
  readonly lang: Locale;
  readonly token: string;
  /** The page's own address (page-path.ts); null writes none. */
  readonly page: string | null;
  readonly items: readonly EnquiryContextItem[];
  /** The honeypot's id, for its label. */
  readonly trapId: string;
}

/**
 * An attached item as the form sends it: what it is, and a choice's or a saved item's address. Its words stay in the
 * page: the server writes each item's words from content, so that a visitor cannot write parts of the email that the
 * site presents as its own. A category goes as its id.
 */
export function carriedItem(item: EnquiryContextItem): string {
  const kind = item.kind === undefined || item.kind === "category" ? "page" : item.kind;
  const carried: CarriedItem = kind === "page" || item.href === undefined ? { kind } : { kind, href: item.href };
  return JSON.stringify(carried);
}

/** The category chip, which the form sends as the category's id; the other items, each as its JSON. */
function isCategory(item: EnquiryContextItem): boolean {
  return item.kind === "category";
}

/** A choice or a saved item with no address cannot be named by the server: it is shown, never sent. */
function isSendable(item: EnquiryContextItem): boolean {
  return item.kind === undefined || item.kind === "page" || item.kind === "category" || item.href !== undefined;
}

export function CarriedFields({ lang, token, page, items, trapId }: CarriedFieldsProps): ReactElement {
  const t = useTranslations("site.enquiry");
  return (
    <>
      <input type="hidden" name={CARRIED.lang} value={lang} />
      <input type="hidden" name={CARRIED.token} value={token} />
      {page === null ? null : <input type="hidden" name={CARRIED.page} value={page} />}
      {items.filter(isSendable).map((item) =>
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
