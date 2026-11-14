import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NOT_FOUND_TITLE } from "@/components/prototype/NotFoundView";
import { titleMeta } from "@/components/prototype/page-titles";

// Every address no page answers lands here and is Not found, so the 404 renders inside the site's frame (not-found.tsx
// next to the layout). Pages that exist win over a catch-all, which has the lowest priority in the router.
// The title is given here as well: the page's own metadata is what the browser keeps once the page has loaded.
export function generateMetadata(): Metadata {
  return titleMeta(NOT_FOUND_TITLE);
}

export default function UnknownPage(): never {
  notFound();
}
