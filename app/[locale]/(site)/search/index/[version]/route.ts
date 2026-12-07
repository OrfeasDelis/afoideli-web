// The search document of a language: the list the header's and the menu's search fields match against, loaded once when
// the search is first opened, instead of riding in every page. Served at /search/index/<version> and
// /en/search/index/<version>; the version is the document's own hash (components/pages/site-search.ts), so the answer
// at an address never changes and the browser may keep it (lib/search/response.ts), its own browser alone while either
// site password is on. It holds the records the stage serves, made once per server process, and nothing of the request.
// A server whose stage is not its build's answers nothing, as the locale layout does for every page
// (lib/stage-guard.ts): a route handler runs no layout.
import { siteSearchJson } from "@/components/pages/site-search";
import { isLocale } from "@/lib/content/constants";
import { getEnv } from "@/lib/env";
import { passwordOn } from "@/lib/indexing";
import { searchIndexResponse } from "@/lib/search/response";
import { assertBuiltStage } from "@/lib/stage-guard";

export async function GET(request: Request, { params }: { params: Promise<{ locale: string; version: string }> }): Promise<Response> {
  assertBuiltStage();
  const { locale, version } = await params;
  if (!isLocale(locale)) return new Response("Not Found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const current = await siteSearchJson(locale);
  return searchIndexResponse(current, { version, ifNoneMatch: request.headers.get("if-none-match"), gated: passwordOn(getEnv()) });
}
