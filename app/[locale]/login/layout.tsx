import type { Metadata } from "next";
import type { ReactNode } from "react";
import SiteLayout, { generateMetadata as siteMetadata } from "@/app/[locale]/(site)/layout";
import { passwordPageOn } from "@/lib/env";

// The password page's layout (app/[locale]/login/page.tsx). While SITE_PASSWORD is set it draws nothing of its own:
// the page stands outside the site's frame, with metadata of its own. Without it, /login and /en/login are addresses
// the site does not serve, and they answer as every such address does: the site's own Not found page (not-found.tsx
// beside this file), inside the site's frame and with the site's metadata ((site)/layout.tsx), as they did before the
// page existed. The setting is read from the server's environment as the proxy reads it (passwordPageOn, lib/env.ts).
// Because this file imports the site's layout, the browser loads the script of the frame's client parts (its header,
// menu and search) on the password page too: code the same for every visitor, which the page never draws or runs.

type LoginLayoutProps = {
  readonly children: ReactNode;
  readonly params: Promise<{ readonly locale: string }>;
};

export async function generateMetadata({ params }: Pick<LoginLayoutProps, "params">): Promise<Metadata> {
  return passwordPageOn() ? {} : siteMetadata({ params });
}

export default async function LoginLayout({ children, params }: LoginLayoutProps): Promise<ReactNode> {
  if (passwordPageOn()) return children;
  return <SiteLayout params={params}>{children}</SiteLayout>;
}
