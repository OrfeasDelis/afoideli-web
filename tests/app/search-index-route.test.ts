// No page carries the search list: the route under /search/index/<version> (app/[locale]/(site)/search/index/[version]/
// route.ts) serves it, one document per language. The address names the document's version, so the answer at the
// current version is kept by the browser for a year; an earlier version's address gets the current document,
// revalidated on every use. The answer is the same for every visitor (no cookie, nothing of the request in it), any
// cache may keep it while the site is open and only the visitor's own browser behind the site password. A server whose
// stage is not its build's answers nothing.
import { describe, expect, it, vi, afterEach } from "vitest";

vi.mock("server-only", () => ({}));
const guard = vi.hoisted(() => ({ refuse: false }));
vi.mock("@/lib/stage-guard", async (original) => {
  const actual = await original<typeof import("@/lib/stage-guard")>();
  return {
    ...actual,
    assertBuiltStage: () => (guard.refuse ? actual.assertBuiltStage({ SITE_STAGE: "" }, { SITE_STAGE: "production", DS_PREVIEW: false }) : undefined),
  };
});

import { GET } from "@/app/[locale]/(site)/search/index/[version]/route";
import { siteSearchDocument, siteSearchHref } from "@/components/pages/site-search";

afterEach(() => {
  guard.refuse = false;
  vi.unstubAllEnvs();
});

function ask(locale: string, version: string, headers: Record<string, string> = {}): Promise<Response> {
  return GET(new Request(`http://localhost:3000/search/index/${version}`, { headers }), { params: Promise.resolve({ locale, version }) });
}

describe("the search document's route", () => {
  it("answers the current document at its version, kept for a year, the same whoever asks", async () => {
    const document = await siteSearchDocument("el");
    const first = await ask("el", document.version, { cookie: "visitor=one", "accept-language": "el" });
    expect(first.status).toBe(200);
    expect(first.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(first.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(first.headers.get("etag")).toBe(`"${document.version}"`);
    expect(first.headers.get("set-cookie")).toBeNull();
    const body = await first.text();
    expect(JSON.parse(body)).toEqual(document);
    const second = await ask("el", document.version, { cookie: "visitor=two", "accept-language": "en", authorization: "Basic eDp5" });
    expect(await second.text()).toBe(body);
  });

  it("serves each language its own document, at the address the frame names", async () => {
    const greek = await siteSearchDocument("el");
    const english = await siteSearchDocument("en");
    expect(english.version).not.toBe(greek.version);
    expect(await siteSearchHref("el")).toBe(`/search/index/${greek.version}`);
    expect(await siteSearchHref("en")).toBe(`/en/search/index/${english.version}`);
    expect(JSON.parse(await (await ask("en", english.version)).text())).toEqual(english);
  });

  it("answers an earlier version's address with the current document, which no cache may reuse unchecked", async () => {
    const document = await siteSearchDocument("el");
    const stale = await ask("el", "0000000000000000");
    expect(stale.status).toBe(200);
    expect(stale.headers.get("cache-control")).toBe("public, no-cache");
    expect(JSON.parse(await stale.text())).toEqual(document);
  });

  it("answers 304 with no body when the browser already holds the current version", async () => {
    const document = await siteSearchDocument("el");
    for (const held of [`"${document.version}"`, `W/"${document.version}"`, `"older", "${document.version}"`]) {
      const response = await ask("el", document.version, { "if-none-match": held });
      expect(response.status, held).toBe(304);
      expect(await response.text()).toBe("");
    }
    expect((await ask("el", document.version, { "if-none-match": '"older"' })).status).toBe(200);
  });

  it.each([
    ["SITE_ACCESS_PASSWORD_SHA256", "a".repeat(64)],
    ["SITE_PASSWORD", "fake-password-of-this-test"],
  ])("is the visitor's own browser's to keep while %s is set", async (name, value) => {
    vi.stubEnv(name, value);
    const document = await siteSearchDocument("el");
    expect((await ask("el", document.version)).headers.get("cache-control")).toBe("private, max-age=31536000, immutable");
    expect((await ask("el", "0000000000000000")).headers.get("cache-control")).toBe("private, no-cache");
  });

  it("answers Not found for a language the site does not have", async () => {
    expect((await ask("de", "0000000000000000")).status).toBe(404);
  });

  it("answers nothing when the server's stage is not its build's", async () => {
    guard.refuse = true;
    await expect(ask("el", "0000000000000000")).rejects.toThrow(/refuses to run/u);
  });
});
