// Old addresses are redirected from one place (round 17, wave 8, CN-25): content/site/redirects.json, which proxy.ts applies
// before any route. The addresses the site once served from the design system's demo dataset and has retired since (its
// collections, now their makers' records, and its kitchen programme, A-22) are entries of that list, in both languages,
// each leading to a page the site serves in the same language; the collection and kitchen routes no longer redirect them.
// The retired addresses are read from the demo dataset itself.
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  notFound: (): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  },
  permanentRedirect: (to: string): never => {
    throw new Error(`NEXT_REDIRECT;permanent;${to}`);
  },
  redirect: (to: string): never => {
    throw new Error(`NEXT_REDIRECT;${to}`);
  },
}));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));

import CollectionRoute from "@/app/[locale]/(site)/collections/[collection]/page";
import KitchenRoute from "@/app/[locale]/(site)/kitchens/[kitchen]/page";
import { demo } from "@/components/ds-preview/demo/data";
import { isCategory } from "@/components/prototype/nav";
import { listSlugs } from "@/lib/content";
import { LOCALES } from "@/lib/content/constants";
import { redirectsIn, redirectTable } from "@/lib/content/redirects";
import { localizeHref } from "@/lib/content/routes";

const RETIRED = [...demo.collections.map((collection) => ({ route: "collections", slug: collection.id })), { route: "kitchens", slug: demo.kitchen.id }] as const;
const table = redirectTable(redirectsIn(join(process.cwd(), "content")));

/** Whether a Greek path is a page the site serves: a served collection record's, or a category's. */
async function served(path: string): Promise<boolean> {
  const [, kind = "", slug = ""] = path.split("/");
  if (kind === "collections") return (await listSlugs("collection")).includes(slug);
  if (kind === "categories") return isCategory(slug);
  return false;
}

describe("the retired addresses (CN-25)", () => {
  it("are entries of redirects.json in both languages, each leading to a page the site serves in the same language", async () => {
    for (const { route, slug } of RETIRED) {
      for (const locale of LOCALES) {
        const from = localizeHref(`/${route}/${slug}`, locale);
        const to = table.lookup(from, "");
        expect(to, from).not.toBeNull();
        expect((to ?? "").startsWith("/en/") || to === "/en", from).toBe(locale === "en");
        expect(await served((to ?? "").replace(/^\/en(?=\/)/u, "")), `${from} → ${to}`).toBe(true);
      }
    }
  });

  it("are no longer redirected by a route: the collection and kitchen routes answer Not found", async () => {
    for (const { route, slug } of RETIRED) {
      for (const locale of LOCALES) {
        const page = route === "collections" ? CollectionRoute({ params: Promise.resolve({ locale, collection: slug }) }) : KitchenRoute({ params: Promise.resolve({ locale, kitchen: slug }) });
        await expect(page, `${locale} ${route}/${slug}`).rejects.toThrow(/404/u);
      }
    }
  });
});
