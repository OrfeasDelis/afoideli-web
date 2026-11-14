import type { Metadata } from "next";
import { NOT_FOUND_TITLE, NotFoundView } from "@/components/prototype/NotFoundView";
import { titleMeta } from "@/components/prototype/page-titles";
import { getSite } from "@/lib/content";

export function generateMetadata(): Metadata {
  return titleMeta(NOT_FOUND_TITLE);
}

export default async function NotFound() {
  const site = await getSite("el");
  return <NotFoundView assist={site.assist} />;
}
