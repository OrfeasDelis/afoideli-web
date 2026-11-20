"use client";
// The language switch (round 17; CLAUDE.md 6): «EL» and «EN», each a link to the page the visitor is on in that language,
// named in its own language (Ελληνικά, English), the page's own language marked with aria-current. It stands in the
// footer's bottom row, in the third of the design's three places there (Footer in the system's _ds_nav.js writes three
// items in that row): no new visual design. The addresses come from lib/content/routes.ts (languageHrefs), which reads the
// path with or without its language prefix: the browser's address (/contact, /en/contact) and the one the proxy rewrites
// the Greek pages to on the server (/el/contact) give the same two links, so the server's HTML and the browser's agree.
// Home leads to Home in the other language, never elsewhere. next/navigation's hook, as SiteFrame's reader uses it: it is
// null only outside the app router (a test without its context), and the switch then names Home.
import { usePathname } from "next/navigation";
import type { ReactElement } from "react";
import { LanguageLinks } from "@/components/ds/Footer/LanguageLinks";
import { languageHrefs } from "@/lib/content/routes";

export function FooterLanguages(): ReactElement {
  const pathname: string | null = usePathname();
  return (
    <span className="fb-footer-lang">
      <LanguageLinks hrefs={languageHrefs(pathname ?? "/")} />
    </span>
  );
}
