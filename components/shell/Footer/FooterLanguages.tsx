"use client";
// The language switch: «EL» and «EN», each a link to the page the visitor is on in that language, named in its own
// language (Ελληνικά, English), the page's own language marked with aria-current, as the accessibility rules ask. It
// stands in the footer's bottom row, in the third of the three places the original layouts give that row (Footer in
// design-system/floor-bath/vendor/_ds_nav.js), so it adds no new visual design. The addresses come from
// lib/content/routes.ts (languageHrefs), which reads the path with or without its language prefix: the browser's
// address (/contact, /en/contact) and the one the proxy rewrites the Greek pages to on the server (/el/contact) give
// the same two links, so the server's HTML and the browser's agree. Home leads to Home in the other language, never
// elsewhere. next/navigation's hook, as FrameNav uses it: it is null only outside the app router (a test
// without its context), and the switch then names Home.
import { usePathname } from "next/navigation";
import type { ReactElement } from "react";
import { LanguageLinks } from "@/components/ui/Footer/LanguageLinks";
import { languageHrefs } from "@/lib/content/routes";

export function FooterLanguages(): ReactElement {
  const pathname: string | null = usePathname();
  return (
    <span className="fb-footer-lang">
      <LanguageLinks hrefs={languageHrefs(pathname ?? "/")} />
    </span>
  );
}
