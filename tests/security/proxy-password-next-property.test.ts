// A seeded property test of where the password page sends a visitor (lib/security/login-address.ts, proxy.ts), run
// through Next.js's own proxy adapter (next/dist/server/web/adapter.js), which reads every Location on the site's own
// host as one of its own addresses and writes it back as its path alone. Values of next are built at random, from a
// fixed seed, out of the pieces that move an address: slashes, dots and their escapes, backslashes, Next.js's
// _next/data, .json, .rsc and _rsc, query and fragment marks, @ and :, host-like words, the language prefix, api and
// login. Every value the check accepts must come back as the Location the gate decided for what it received, exactly,
// on both ways a next is followed (the right password on /login, and a visitor with a session on /en/login): a path of
// the site that does not begin with "//". What the gate receives is what the adapter hands it: the adapter first drops
// the first ".rsc" that ends the address or comes before a "?" (normalizeRscURL), even inside the query, so a next
// ending in ".rsc" reaches the gate without it, and is checked as it arrives. Every value the check refuses leads
// Home. The same values asked for as addresses without a session may lead only to a path of the site: a password page,
// or, for an address in the shape of a data address, which the adapter reads as /<page> and answers in the same shape,
// the password page as a data address (/_next/data/<build>/login.json, or /login with no build). Every redirect of
// content/site/redirects.json comes back as its own target. The seed is fixed, so a failure names a value that fails
// again. The password is an obviously fake one of this test's own.
import { AsyncLocalStorage } from "node:async_hooks";
import { readFileSync } from "node:fs";
import type { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { acceptedNext, safeNext } from "@/lib/security/login-address";

// Next.js's server gives its runtime this global; the adapter's request store needs it.
(globalThis as { AsyncLocalStorage?: unknown }).AsyncLocalStorage ??= AsyncLocalStorage;

const SITE = "https://site.example.test";
const PASSWORD = "fake-password-of-this-test";
const SEED = 20_261_208;
const VALUES = 4000;

/** The pieces a value is built from. */
const PIECES = [
  "/", "/", "/", "//", ".", "..", "%2e", "%2E", "%2e%2e", "%2f", "%2F", "%5c", "%5C", "\\", "%25", "%252f", "_next", "_next/data",
  "data", "_next/static", ".json", ".rsc", "_rsc", "?", "#", "@", ":", "=", "&", "evil.example", "evil.example.json", "localhost",
  "127.0.0.1", "example.com:443", "en", "el", "api", "login", "index", "x", "a.b", "https:", "http:", "javascript:", "~", "%09", "%00",
];

type Proxy = (request: NextRequest) => Response | Promise<Response>;
type Adapter = (params: unknown) => Promise<{ readonly response: Response }>;

let proxy: Proxy;
let adapter: Adapter;
let normalizeRscURL: (url: string) => string;
let session: Readonly<Record<string, string>>;

/** mulberry32: a small seeded generator, so every run builds the same values. */
function generator(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/**
 * The parts of an address in the shape of Next.js's data addresses, /_next/data/<build>/<page>.json, each with its
 * weight: the shape its proxy adapter rewrites, and the ways of reaching it (an empty build, extra slashes, dot
 * segments, escapes, a language, another suffix), so that the class turns up often, not once in a million values.
 */
const SHAPED: ReadonlyArray<ReadonlyArray<readonly [string, number]>> = [
  [["", 7], ["/en", 3]],
  [["/_next/data/", 4], ["/_next/data", 1], ["/", 2], ["/a/../_next/data/", 1], ["/%2e/_next/data/", 1], ["/x/", 1]],
  [["", 5], ["abc", 2], ["%2e", 1], [".", 1], ["index", 1]],
  [["//", 4], ["/", 3], ["///", 1], ["/./", 1], ["/%2e/", 1]],
  [["evil.example", 5], ["evil.example/x", 2], ["index", 1], ["@evil.example", 1], ["evil.example:80", 1]],
  [[".json", 6], ["", 2], [".rsc", 1], [".json?x=1", 1]],
];

/** One choice of a weighted list. */
function weighted(random: () => number, choices: ReadonlyArray<readonly [string, number]>): string {
  const total = choices.reduce((sum, [, weight]) => sum + weight, 0);
  let left = random() * total;
  for (const [choice, weight] of choices) {
    left -= weight;
    if (left < 0) return choice;
  }
  return choices[0]?.[0] ?? "";
}

/**
 * The values, every one once: half of them pieces at random (most begin with "/", some with "/en/", a few with nothing;
 * one to seven pieces each), half of them in the shape of a data address (SHAPED).
 */
function values(count: number): readonly string[] {
  const random = generator(SEED);
  const pick = (): string => PIECES[Math.floor(random() * PIECES.length)] ?? "/";
  const made = new Set<string>();
  while (made.size < count) {
    if (random() < 0.5) {
      made.add(SHAPED.map((choices) => weighted(random, choices)).join(""));
      continue;
    }
    const start = random();
    let value = start < 0.08 ? "" : start < 0.25 ? "/en/" : "/";
    const length = 1 + Math.floor(random() * 7);
    for (let i = 0; i < length; i += 1) value += pick();
    made.add(value);
  }
  return [...made];
}

/** A request through the adapter, as the server hands it over: the site's host, an address of this test's own. */
async function run(url: string, init: { readonly method?: string; readonly headers?: Readonly<Record<string, string>>; readonly body?: string } = {}): Promise<Response> {
  const body = init.body === undefined ? undefined : new Blob([init.body]).stream();
  const request = { url, method: init.method ?? "GET", headers: { host: new URL(SITE).host, "x-forwarded-for": "203.0.113.30", ...init.headers }, nextConfig: {}, body, signal: new AbortController().signal };
  return (await adapter({ page: "/proxy", handler: proxy, request })).response;
}

const submit = (path: string): Promise<Response> =>
  run(`${SITE}${path}`, { method: "POST", body: `password=${encodeURIComponent(PASSWORD)}`, headers: { "content-type": "application/x-www-form-urlencoded", "sec-fetch-site": "same-origin" } });

/** Whether a Location stays on the site: a path, never "//…", never a backslash, resolving to the site's own origin. */
function onSite(location: string): boolean {
  return location.startsWith("/") && !location.startsWith("//") && !location.includes("\\") && new URL(location, SITE).origin === SITE;
}

beforeAll(async () => {
  vi.resetModules();
  for (const [name, value] of Object.entries({ SITE_STAGE: "", SITE_PASSWORD: PASSWORD, SITE_ACCESS_PASSWORD_SHA256: "", SITE_ACCESS_SUPERVISOR_SHA256: "" })) vi.stubEnv(name, value);
  proxy = (await import("../../proxy.ts")).default;
  adapter = ((await import("next/dist/server/web/adapter.js")) as unknown as { adapter: Adapter }).adapter;
  normalizeRscURL = ((await import("next/dist/shared/lib/router/utils/app-paths.js")) as unknown as { normalizeRscURL: (url: string) => string }).normalizeRscURL;
  session = { cookie: ((await submit("/login")).headers.get("set-cookie") ?? "").split(";")[0] ?? "" };
});

afterAll(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("where a next leads, for values built at random from the pieces that move an address", () => {
  const all = values(VALUES);
  const accepted = all.filter((value) => acceptedNext(value) !== null);

  it("builds values both accepted and refused, many of them with the pieces Next.js rewrites", () => {
    expect(all).toHaveLength(VALUES);
    expect(accepted.length).toBeGreaterThan(VALUES / 5);
    expect(all.length - accepted.length).toBeGreaterThan(VALUES / 5);
    expect(all.filter((value) => value.includes("_next/data")).length).toBeGreaterThan(VALUES / 5);
    // The very shape that left the site before the check refused empty and _next segments.
    expect(all.filter((value) => /^\/_next\/data\/\/\/[^/]+\.json$/u.test(value)).length).toBeGreaterThan(0);
  });

  it("leads every refused value Home, in the page's language", () => {
    for (const value of all.filter((one) => acceptedNext(one) === null)) {
      expect(safeNext(value, "el"), value).toBe("/");
      expect(safeNext(value, "en"), value).toBe("/en");
    }
  });

  it("writes every accepted value as the Location the gate decided, after the right password and with a session alike", { timeout: 180_000 }, async () => {
    const wrong: string[] = [];
    let unchanged = 0;
    for (const value of accepted) {
      const query = `?next=${encodeURIComponent(value)}`;
      for (const [path, locale] of [["/login", "el"], ["/en/login", "en"]] as const) {
        const url = `${SITE}${path}${query}`;
        const received = new URL(normalizeRscURL(url)).searchParams.get("next");
        if (received === value) unchanged += 1;
        const expected = safeNext(received, locale);
        const response = path === "/login" ? await submit(`${path}${query}`) : await run(url, { headers: session });
        const location = response.headers.get("location") ?? "";
        if (response.status !== 303 || location !== expected || !onSite(location)) wrong.push(`${path} ${value} -> ${response.status} ${location}`);
      }
    }
    expect(wrong).toEqual([]);
    // Nearly every value reaches the gate as it was sent; the few that end in ".rsc" lose it on the way.
    expect(unchanged).toBeGreaterThan(accepted.length * 2 * 0.9);
  });

  it("leads every value asked for as an address without a session only to a password page of the site", { timeout: 180_000 }, async () => {
    const wrong: string[] = [];
    let dataShaped = 0;
    for (const value of all.filter((one) => one.startsWith("/"))) {
      const url = `${SITE}${value.split("#", 1)[0] ?? ""}`;
      const { pathname } = new URL(url);
      const data = pathname.startsWith("/_next/data/") && pathname.endsWith(".json");
      if (data) dataShaped += 1;
      const page = data ? /^(?:\/_next\/data\/[^/]+)?\/(?:en\/)?login(?:\.json)?(?:\?|$)/u : /^\/(?:en\/)?login(?:\?|$)/u;
      const response = await run(url);
      for (const location of [response.headers.get("location"), response.headers.get("x-nextjs-redirect")]) {
        if (location !== null && !(onSite(location) && page.test(location))) wrong.push(`${value} -> ${response.status} ${location}`);
      }
    }
    expect(wrong).toEqual([]);
    expect(dataShaped).toBeGreaterThan(0);
  });
});

describe("the site's own redirects (content/site/redirects.json)", () => {
  it("each come back from the adapter as their own target, a path of the site", async () => {
    const entries = JSON.parse(readFileSync("content/site/redirects.json", "utf8")) as ReadonlyArray<{ readonly from: string; readonly to: string }>;
    expect(entries.length).toBeGreaterThan(0);
    for (const { from, to } of entries) {
      const response = await run(`${SITE}${from}`, { headers: session });
      const location = response.headers.get("location") ?? "";
      expect(response.status, from).toBe(308);
      expect(onSite(location), `${from} -> ${location}`).toBe(true);
      expect(new URL(location, SITE).href, from).toBe(new URL(to, SITE).href);
    }
  });
});
