import type { Metadata } from "next";
import type { ReactElement } from "react";
import SiteNotFound, { generateMetadata as siteNotFoundMetadata } from "@/app/[locale]/(site)/not-found";
import { passwordPageOn } from "@/lib/env";

// Not found at the password page's addresses. Without SITE_PASSWORD they are addresses the site does not serve
// (app/[locale]/login/page.tsx), and this is the site's own Not found page, which the layout beside this file draws
// inside the site's frame, as at any such address. With SITE_PASSWORD set the page never answers Not found, yet Next.js
// renders a segment's Not found into every answer of the segment (it hands it to the client router as an element): so
// it renders nothing then, and the password page carries no part of the site's Not found view.

export async function generateMetadata(): Promise<Metadata> {
  return passwordPageOn() ? {} : siteNotFoundMetadata();
}

export default async function LoginNotFound(): Promise<ReactElement | null> {
  return passwordPageOn() ? null : <SiteNotFound />;
}
