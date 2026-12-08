import type { Metadata } from "next";
import type { ReactNode } from "react";
import SiteLayout, { generateMetadata as siteMetadata } from "@/app/[locale]/(site)/layout";
import { parseSiteAccessEnv } from "@/lib/env";

// The password page's layout (app/[locale]/login/page.tsx). While SITE_PASSWORD is set it adds nothing: the page stands
// outside the site's frame, with metadata of its own. Without it, /login and /en/login are addresses the site does not
// serve, and they answer as every such address does: the site's own Not found page (not-found.tsx beside this file),
// inside the site's frame and with the site's metadata ((site)/layout.tsx), as they did before the page existed. The
// setting is read from the server's environment as the proxy reads it (parseSiteAccessEnv).

type LoginLayoutProps = {
  readonly children: ReactNode;
  readonly params: Promise<{ readonly locale: string }>;
};

/** Whether the password page is on: SITE_PASSWORD is set. */
function passwordPageOn(): boolean {
  return parseSiteAccessEnv(process.env).SITE_PASSWORD !== null;
}

export async function generateMetadata({ params }: Pick<LoginLayoutProps, "params">): Promise<Metadata> {
  return passwordPageOn() ? {} : siteMetadata({ params });
}

export default async function LoginLayout({ children, params }: LoginLayoutProps): Promise<ReactNode> {
  if (passwordPageOn()) return children;
  return <SiteLayout params={params}>{children}</SiteLayout>;
}
