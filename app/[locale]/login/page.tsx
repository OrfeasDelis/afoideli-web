import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import type { ReactElement } from "react";
import { LoginView } from "@/components/pages/LoginView";
import { siteTranslator } from "@/components/pages/messages";
import { pageLocale } from "@/components/pages/page-locale";
import { siteTitle } from "@/components/pages/page-titles";
import { getSite } from "@/lib/content";
import { parseSiteAccessEnv } from "@/lib/env";
import { acceptedNext, loginProblem } from "@/lib/security/login-address";

// The password page, /login and /en/login (lib/security/password-gate.ts): the site's own page that asks for
// SITE_PASSWORD, outside the site's frame (components/pages/LoginView.tsx). It exists only while SITE_PASSWORD is set,
// read from the server's environment as the proxy reads it (parseSiteAccessEnv); otherwise it answers Not found, as
// every address the site does not serve, with Not found's title, inside the site's frame (layout.tsx and not-found.tsx
// beside this file). The proxy sends a visitor who has a session on before this page renders, and
// reads the form's post itself. Its address carries where the visitor was going (next) and, after a refused password,
// what went wrong (error), each checked here as the gate checks it. Never indexed.

type LoginPageProps = {
  readonly params: Promise<{ readonly locale: string }>;
  readonly searchParams: Promise<Readonly<Record<string, string | string[] | undefined>>>;
};

/** One value of a query parameter: the first when the address repeats it. */
function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Whether the password page is on: SITE_PASSWORD is set. */
function passwordPageOn(): boolean {
  return parseSiteAccessEnv(process.env).SITE_PASSWORD !== null;
}

/**
 * The tab's title, written whole («page · company»): the layout beside the page shares its segment, so no layout's title
 * template reaches it. Without SITE_PASSWORD, Not found's, as at any address the site does not serve.
 */
export async function generateMetadata({ params }: LoginPageProps): Promise<Metadata> {
  const locale = pageLocale((await params).locale);
  const site = await getSite(locale);
  const { template } = siteTitle(site.company.name, site.seo.titleTemplate);
  if (!passwordPageOn()) return { title: { absolute: template.replace("%s", siteTranslator(locale, "site.notFound")("title")) } };
  return { title: { absolute: template.replace("%s", siteTranslator(locale, "site.login")("title")) }, robots: { index: false, follow: false } };
}

export default async function LoginPage({ params, searchParams }: LoginPageProps): Promise<ReactElement> {
  const locale = pageLocale((await params).locale);
  if (!passwordPageOn()) notFound();
  setRequestLocale(locale);
  const query = await searchParams;
  return <LoginView locale={locale} next={acceptedNext(first(query.next))} problem={loginProblem(first(query.error))} />;
}
