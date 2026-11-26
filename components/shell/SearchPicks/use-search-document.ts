"use client";
// The search document as a search field holds it (RD-02; wave 8): idle until the field is first used, then loading, then
// ready or failed. A field opened again in the same visit finds the document already loaded (search-loader.ts). A new address
// (a page of a newer process names a newer version) starts over at idle.
import { useCallback, useState } from "react";
import type { SearchDocument } from "@/lib/search/document";
import { loadSearchDocument, loadedSearchDocument } from "./search-loader";

export type DocumentLoad =
  | { readonly href: string; readonly status: "idle" | "loading" | "failed" }
  | { readonly href: string; readonly status: "ready"; readonly document: SearchDocument };

function initial(href: string): DocumentLoad {
  const document = loadedSearchDocument(href);
  return document === null ? { href, status: "idle" } : { href, status: "ready", document };
}

/** The document at `href` as the field holds it, and `want`, which starts loading it unless it is loaded or loading. */
export function useSearchDocument(href: string): { readonly load: DocumentLoad; readonly want: () => void } {
  const [state, setState] = useState<DocumentLoad>(() => initial(href));
  const load = state.href === href ? state : initial(href);
  const busy = load.status === "ready" || load.status === "loading";
  const want = useCallback((): void => {
    if (busy) return;
    setState({ href, status: "loading" });
    loadSearchDocument(href).then(
      (document) => setState({ href, status: "ready", document }),
      () => setState({ href, status: "failed" }),
    );
  }, [busy, href]);
  return { load, want };
}
