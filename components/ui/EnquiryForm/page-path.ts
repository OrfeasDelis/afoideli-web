// The page's own address as the site's form writes it in its markup (follow-up 1 of the security re-check): the server
// renders it with the page, as a hidden field (CarriedFields), so a form sent without the page's scripts, from a browser
// that sends no Referer, still names its page; with scripts the form sends the same field. The address is the path the
// router renders the page at, in the page's language: next-intl rewrites a Greek page to /el/… on the server, and the
// form writes the address visitors use (lib/content/routes.ts, switchLocalePath). Only an address of the site's own
// grammar is written (lib/mail/rules.ts, isSitePath): the server looks it up in content, refuses one the site does not
// serve, and writes the page's words and address from content, never the field's text (lib/mail/enquiry.ts).
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/content/constants";
import { switchLocalePath } from "@/lib/content/routes";
import { isSitePath } from "@/lib/mail/rules";

/** The page's address in `lang` for the path the router names, or null for none or one outside the site's grammar. */
export function formPagePath(pathname: string | null, lang: Locale): string | null {
  if (pathname === null) return null;
  const path = switchLocalePath(pathname, lang);
  return isSitePath(path) ? path : null;
}

/** The address of the page the form stands on, as its markup carries it. */
export function useFormPage(lang: Locale): string | null {
  return formPagePath(usePathname(), lang);
}
