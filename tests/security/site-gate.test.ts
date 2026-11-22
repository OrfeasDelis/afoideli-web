// lib/security/site-gate.ts: the site-wide password. HTTP Basic, any user name, the password's digest compared with the
// configured ones; no credentials is a challenge, never a failure; a wrong password counts towards the lock-out. A request
// with no Host header, which only the image optimizer's own fetch of a photograph sends, passes once per authenticated
// optimizer request for that photograph, for a moment. Passwords and digests are the test's own.
import { describe, expect, it } from "vitest";
import { sha256Hex } from "@/lib/security/secrets";
import { createSiteGate, siteGateFromEnv, type GateRequest, type SiteGateOptions } from "@/lib/security/site-gate";

const PASSWORD = "correct horse battery staple, κωδικός";
const SUPERVISOR = "a one-time password of npm run serve";
const HOST = "site.example.test";
const ADDRESS = "203.0.113.10";

function clock(start = 1_000_000): { now: () => number; advance: (ms: number) => void } {
  let time = start;
  return { now: () => time, advance: (ms) => (time += ms) };
}

const basic = (user: string, password: string): string =>
  `Basic ${btoa(String.fromCharCode(...new TextEncoder().encode(`${user}:${password}`)))}`;

function request(path: string, headers: Record<string, string> = {}, method = "GET"): GateRequest {
  const url = new URL(path, `http://${HOST}`);
  return { method, pathname: url.pathname, searchParams: url.searchParams, headers: new Headers({ host: HOST, "x-forwarded-for": ADDRESS, ...headers }) };
}

/** The optimizer's own fetch of a photograph: no header at all but those Next.js adds, and no Host. */
function internalFetch(path: string, method = "GET"): GateRequest {
  return { method, pathname: path, searchParams: new URLSearchParams(), headers: new Headers({ "x-forwarded-for": ADDRESS, "x-forwarded-proto": "http" }) };
}

function gated(options: Partial<SiteGateOptions> = {}) {
  const time = clock();
  return { time, gate: createSiteGate({ digests: [sha256Hex(PASSWORD)], now: time.now, ...options }) };
}

describe("an open site", () => {
  it("passes everything when no digest is set", () => {
    const gate = createSiteGate({ digests: [] });
    expect(gate.enabled).toBe(false);
    expect(gate.check(request("/"))).toEqual({ kind: "pass" });
    expect(gate.check(internalFetch("/media/a/b/c.webp"))).toEqual({ kind: "pass" });
  });

  it("is what the environment gives without SITE_ACCESS_PASSWORD_SHA256, even with the supervisor's digest", () => {
    expect(siteGateFromEnv({ SITE_ACCESS_PASSWORD_SHA256: null, SITE_ACCESS_SUPERVISOR_SHA256: sha256Hex(SUPERVISOR) }).enabled).toBe(false);
    expect(siteGateFromEnv({ SITE_ACCESS_PASSWORD_SHA256: sha256Hex(PASSWORD), SITE_ACCESS_SUPERVISOR_SHA256: null }).enabled).toBe(true);
  });
});

describe("a gated site", () => {
  it("challenges a request without credentials, or with credentials of another scheme, and never counts it", () => {
    const { gate } = gated();
    for (let i = 0; i < 50; i += 1) {
      expect(gate.check(request("/"))).toEqual({ kind: "challenge" });
      expect(gate.check(request("/", { authorization: "Bearer abc" }))).toEqual({ kind: "challenge" });
    }
    expect(gate.check(request("/", { authorization: basic("x", PASSWORD) }))).toEqual({ kind: "pass" });
  });

  it.each(["/", "/collections/kronos-kore", "/media/kronos/kore/kore-p4-1.webp", "/_next/image", "/_next/static/chunks/a.js", "/robots.txt"])(
    "lets %s through with the password, under any user name",
    (path) => {
      const { gate } = gated();
      expect(gate.check(request(path, { authorization: basic("", PASSWORD) }))).toEqual({ kind: "pass" });
      expect(gate.check(request(path, { authorization: basic("anyone", PASSWORD) }))).toEqual({ kind: "pass" });
      expect(gate.check(request(path))).toEqual({ kind: "challenge" });
    },
  );

  it("reads a password that holds a colon, and the scheme in any case", () => {
    const gate = createSiteGate({ digests: [sha256Hex("a:b:c")] });
    expect(gate.check(request("/", { authorization: basic("user", "a:b:c") }))).toEqual({ kind: "pass" });
    expect(gate.check(request("/", { authorization: basic("user", "a:b:c").replace("Basic", "basic") }))).toEqual({ kind: "pass" });
  });

  it("takes npm run serve's one-time password beside the site's, even from a locked-out address and on alert", () => {
    const { gate } = gated({ supervisorDigest: sha256Hex(SUPERVISOR) });
    expect(gate.check(request("/", { authorization: basic("serve", SUPERVISOR) }))).toEqual({ kind: "pass" });
    for (let i = 0; i < 100; i += 1) gate.check(request("/", { authorization: basic("x", `guess ${i}`), "x-forwarded-for": `198.51.${i % 3}.${i}` }));
    for (let i = 0; i < 10; i += 1) gate.check(request("/", { authorization: basic("x", "guess") }));
    expect(gate.check(request("/", { authorization: basic("x", "guess") })).kind).toBe("locked");
    expect(gate.check(request("/", { authorization: basic("serve", SUPERVISOR) }))).toEqual({ kind: "pass" });
  });

  it("does not take the one-time digest as the site password when none is set", () => {
    const gate = siteGateFromEnv({ SITE_ACCESS_PASSWORD_SHA256: sha256Hex(PASSWORD), SITE_ACCESS_SUPERVISOR_SHA256: null });
    expect(gate.check(request("/", { authorization: basic("serve", SUPERVISOR) }))).toEqual({ kind: "challenge" });
  });

  it("answers wrong passwords from an address 429 after ten, for a growing time; the right one always passes", () => {
    const { gate, time } = gated();
    const wrong = (): ReturnType<typeof gate.check> => gate.check(request("/", { authorization: basic("x", "guess") }));
    // Ten are challenged, as the API answers ten wrong keys 401 (docs/agent-api.md: "after 10"; BR-20): the tenth starts
    // the lock-out, which answers the ones after it.
    for (let i = 0; i < 10; i += 1) expect(wrong()).toEqual({ kind: "challenge" });
    expect(wrong()).toEqual({ kind: "locked", retryAfterSeconds: 60 });
    expect(wrong()).toEqual({ kind: "locked", retryAfterSeconds: 60 });
    // Whoever names the owner's address cannot keep the owner out: a right password is never refused.
    expect(gate.check(request("/", { authorization: basic("x", PASSWORD) }))).toEqual({ kind: "pass" });
    // A request without credentials is the browser asking for the prompt: always the challenge, never a 429.
    expect(gate.check(request("/"))).toEqual({ kind: "challenge" });
    time.advance(60_000);
    for (let i = 0; i < 10; i += 1) wrong();
    expect(wrong()).toEqual({ kind: "locked", retryAfterSeconds: 120 });
    expect(gate.check(request("/", { authorization: basic("x", PASSWORD) }))).toEqual({ kind: "pass" });
  });

  it.each([
    ["a Basic header that is not base64", "Basic !!!"],
    ["a Basic header without a colon", `Basic ${btoa("nocolon")}`],
    ["an empty Basic header", "Basic "],
  ])("counts %s as a wrong password", (_label, authorization) => {
    const { gate } = gated();
    for (let i = 0; i < 10; i += 1) expect(gate.check(request("/", { authorization }))).toEqual({ kind: "challenge" });
    expect(gate.check(request("/", { authorization }))).toEqual({ kind: "locked", retryAfterSeconds: 60 });
  });

  it("on alert after 100 wrong passwords across addresses, answers a new address's wrong one 429, and its right one passes", () => {
    const { gate } = gated();
    for (let i = 0; i < 100; i += 1) gate.check(request("/", { authorization: basic("x", `guess ${i}`), "x-forwarded-for": `198.51.${Math.floor(i / 200)}.${i % 200}` }));
    expect(gate.check(request("/", { authorization: basic("x", PASSWORD), "x-forwarded-for": "192.0.2.77" }))).toEqual({ kind: "pass" });
    expect(gate.check(request("/", { authorization: basic("x", "one more guess"), "x-forwarded-for": "192.0.2.78" }))).toEqual({ kind: "locked", retryAfterSeconds: 900 });
    expect(gate.check(request("/", { "x-forwarded-for": "192.0.2.79" }))).toEqual({ kind: "challenge" });
  });

  it("answers a wrong password the same, 401 or 429, whatever it is; the guard does not slow a right one", () => {
    const { gate } = gated();
    for (let i = 0; i < 10; i += 1) gate.check(request("/", { authorization: basic("x", "guess") }));
    expect(gate.check(request("/", { authorization: basic("x", "a very different guess") }))).toEqual({ kind: "locked", retryAfterSeconds: 60 });
    expect(gate.check(request("/", { authorization: "Basic !!!" }))).toEqual({ kind: "locked", retryAfterSeconds: 60 });
  });

  it("counts an IPv6 address by its /64: a new address in the same /64 is still locked out", () => {
    const { gate } = gated();
    for (let i = 0; i < 10; i += 1) gate.check(request("/", { authorization: basic("x", "guess"), "x-forwarded-for": `2001:db8:1:2::${i + 1}` }));
    expect(gate.check(request("/", { authorization: basic("x", "guess"), "x-forwarded-for": "2001:db8:1:2::ffff" })).kind).toBe("locked");
    expect(gate.check(request("/", { authorization: basic("x", PASSWORD), "x-forwarded-for": "2001:db8:1:3::1" }))).toEqual({ kind: "pass" });
  });
});

describe("the image optimizer's own fetch", () => {
  const OPTIMIZED = "/_next/image?url=%2Fmedia%2Fkronos%2Fkore%2Fkore-p4-1.webp&w=640&q=75";
  const PHOTO = "/media/kronos/kore/kore-p4-1.webp";

  it("is challenged unless an authenticated optimizer request for the same photograph came first", () => {
    const { gate } = gated();
    expect(gate.check(internalFetch(PHOTO))).toEqual({ kind: "challenge" });
    expect(gate.check(request(OPTIMIZED, { authorization: basic("x", PASSWORD) }))).toEqual({ kind: "pass" });
    expect(gate.check(internalFetch("/media/kronos/kore/other.webp"))).toEqual({ kind: "challenge" });
    expect(gate.check(internalFetch(PHOTO))).toEqual({ kind: "pass" });
  });

  it("follows an optimizer request npm run serve made with its one-time password, as one made with the site's", () => {
    const { gate } = gated({ supervisorDigest: sha256Hex(SUPERVISOR) });
    expect(gate.check(request(OPTIMIZED, { authorization: basic("serve", SUPERVISOR) }))).toEqual({ kind: "pass" });
    expect(gate.check(internalFetch(PHOTO))).toEqual({ kind: "pass" });
    expect(gate.check(internalFetch(PHOTO))).toEqual({ kind: "challenge" });
  });

  it("passes once per authenticated optimizer request", () => {
    const { gate } = gated();
    gate.check(request(OPTIMIZED, { authorization: basic("x", PASSWORD) }));
    gate.check(request(OPTIMIZED.replace("w=640", "w=1080"), { authorization: basic("x", PASSWORD) }));
    expect(gate.check(internalFetch(PHOTO))).toEqual({ kind: "pass" });
    expect(gate.check(internalFetch(PHOTO))).toEqual({ kind: "pass" });
    expect(gate.check(internalFetch(PHOTO))).toEqual({ kind: "challenge" });
  });

  it("passes only for a moment after the optimizer request: five seconds", () => {
    const { gate, time } = gated();
    gate.check(request(OPTIMIZED, { authorization: basic("x", PASSWORD) }));
    time.advance(4999);
    expect(gate.check(internalFetch(PHOTO))).toEqual({ kind: "pass" });
    gate.check(request(OPTIMIZED, { authorization: basic("x", PASSWORD) }));
    time.advance(5000);
    expect(gate.check(internalFetch(PHOTO))).toEqual({ kind: "challenge" });
  });

  it("grants nothing for an optimizer request that was not authenticated, or for a path the optimizer does not serve", () => {
    const { gate } = gated();
    gate.check(request(OPTIMIZED));
    gate.check(request(OPTIMIZED, { authorization: basic("x", "guess") }));
    expect(gate.check(internalFetch(PHOTO))).toEqual({ kind: "challenge" });
    gate.check(request("/_next/image?url=%2Fcollections%2Fkronos-kore&w=640&q=75", { authorization: basic("x", PASSWORD) }));
    expect(gate.check(internalFetch("/collections/kronos-kore"))).toEqual({ kind: "challenge" });
  });

  it("passes no request without Host but a GET of the very photograph", () => {
    const { gate } = gated();
    gate.check(request(OPTIMIZED, { authorization: basic("x", PASSWORD) }));
    expect(gate.check(internalFetch(PHOTO, "POST"))).toEqual({ kind: "challenge" });
    expect(gate.check(internalFetch("/"))).toEqual({ kind: "challenge" });
  });
});
