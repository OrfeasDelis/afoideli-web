import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Shell } from "@/components/prototype/Shell";

// The prototype is Greek only: the English addresses answer Not found rather than showing Greek copy under /en.
export default async function SiteLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "el") notFound();
  setRequestLocale(locale);
  return <Shell>{children}</Shell>;
}
