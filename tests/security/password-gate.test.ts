// lib/security/password-gate.ts: the site's own password page (SITE_PASSWORD). Without a session a page sends the visitor
// to the password page of its language, carrying where to come back to; every other request (files, the image
// optimizer, other methods) is refused. Only what the password page itself needs passes without one: its two addresses,
// Next.js's scripts and styles, the fonts and the page's logo lockups, and robots.txt; the build's other media, the
// catalogue's photographs and documents that components import among them, need a session like any file. A right
// password always opens a session of thirty days in a
// cookie; a wrong one counts towards the lock-out, and every refused submission waits a moment before its answer. npm
// run serve's one-time credentials pass as with the browser's own prompt, and the image optimizer's own fetch of a
// photograph passes once after a request for it that passed. Every password here is an obviously fake one of the
// test's own, and the clock and the wait are the test's.
import { describe, expect, it } from "vitest";
import { sha256Hex } from "@/lib/security/secrets";
import { createPasswordGate, passwordGateFromEnv, REFUSAL_DELAY_MS, type PasswordDecision, type PasswordGateOptions, type PasswordRequest } from "@/lib/security/password-gate";

const PASSWORD = "fake-password-of-this-test";
const SUPERVISOR = "a fake one-time password of npm run serve";
const ADDRESS = "203.0.113.10";
const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);
const DAY_MS = 24 * 60 * 60 * 1000;

function clock(start = NOW): { now: () => number; advance: (ms: number) => void } {
  let time = start;
  return { now: () => time, advance: (ms) => (time += ms) };
}

function gated(options: Partial<PasswordGateOptions> = {}) {
  const time = clock();
  const waits: number[] = [];
  const gate = createPasswordGate({ password: PASSWORD, now: time.now, sleep: async (ms) => void waits.push(ms), ...options });
  return { gate, time, waits };
}

function request(path: string, headers: Record<string, string> = {}, method = "GET", https = false): PasswordRequest {
  const url = new URL(path, https ? "https://site.example.test" : "http://localhost:3000");
  return { method, pathname: url.pathname, searchParams: url.searchParams, headers: new Headers({ host: url.host, ...headers }), https };
}

/** The optimizer's own fetch of a photograph: no Host. */
function internalFetch(path: string, method = "GET"): PasswordRequest {
  return { method, pathname: path, searchParams: new URLSearchParams(), headers: new Headers({ "x-forwarded-for": ADDRESS }), https: false };
}

/** The Cookie header of a session the gate opened, from its Set-Cookie value. */
function cookieOf(setCookie: string): Record<string, string> {
  return { cookie: setCookie.split(";")[0] ?? "" };
}

async function signIn(gate: ReturnType<typeof gated>["gate"], https = false): Promise<Record<string, string>> {
  const verdict = await gate.submit({ password: PASSWORD, address: ADDRESS, https, locale: "el", next: "/" });
  if (verdict.kind !== "signed-in") throw new Error("the right password did not open a session");
  return cookieOf(verdict.cookie);
}

const PASS: PasswordDecision = { kind: "pass" };
const REFUSE: PasswordDecision = { kind: "refuse" };
const seeOther = (location: string): PasswordDecision => ({ kind: "see-other", location });

describe("the gate the environment sets", () => {
  it("is none without SITE_PASSWORD, and the password page's with it", async () => {
    expect(passwordGateFromEnv({ SITE_PASSWORD: null, SITE_ACCESS_SUPERVISOR_SHA256: null })).toBeNull();
    const gate = passwordGateFromEnv({ SITE_PASSWORD: PASSWORD, SITE_ACCESS_SUPERVISOR_SHA256: sha256Hex(SUPERVISOR) });
    expect(gate?.check(request("/collections/kronos-kore"))).toEqual(seeOther("/login?next=%2Fcollections%2Fkronos-kore"));
    expect(gate?.check(request("/", { authorization: `Basic ${btoa(`serve:${SUPERVISOR}`)}` }))).toEqual(PASS);
  });
});

describe("a visitor without a session", () => {
  it.each([
    ["/", "/login"],
    ["/collections/kronos-kore", "/login?next=%2Fcollections%2Fkronos-kore"],
    ["/el/contact", "/login?next=%2Fel%2Fcontact"],
    ["/en", "/en/login"],
    ["/en/brands/kronos", "/en/login?next=%2Fen%2Fbrands%2Fkronos"],
    ["/en/search?q=a+b&_rsc=1x", "/en/login?next=%2Fen%2Fsearch%3Fq%3Da%2Bb"],
    ["/no-such-page", "/login?next=%2Fno-such-page"],
  ])("is sent from the page %s to the password page of its language, %s", (path, location) => {
    const { gate } = gated();
    expect(gate.check(request(path))).toEqual(seeOther(location));
    expect(gate.check(request(path, {}, "HEAD"))).toEqual(seeOther(location));
  });

  it("is sent to the password page without where to come back to when that cannot be carried", () => {
    const { gate } = gated();
    expect(gate.check(request(`/${"a".repeat(1100)}`))).toEqual(seeOther("/login"));
  });

  it.each([
    "/media/kronos/kore/kore-p4-1.webp",
    "/brands/fantini.svg",
    "/_next/image?url=%2Fmedia%2Fkronos%2Fkore%2Fkore-p4-1.webp&w=640&q=75",
    "/sitemap.xml",
    "/favicon.ico",
    "/%6Dedia/kronos/kore/kore-p4-1.webp",
    "/_vercel/insights",
  ])("is refused %s, which is no page", (path) => {
    expect(gated().gate.check(request(path))).toEqual(REFUSE);
  });

  it.each(["POST", "PUT", "DELETE", "OPTIONS", "PATCH"])("is refused a %s to a page", (method) => {
    expect(gated().gate.check(request("/contact", {}, method))).toEqual(REFUSE);
  });

  it.each([
    "/_next/static/chunks/0cz1d0mv5g_q7.js",
    "/_next/static/chunks/0-vhryfk-97q2.css",
    "/_next/static/css/b.css",
    "/_next/static/media/Manrope_400-s.p.0vhn1v_kruahw.woff2",
    "/_next/static/media/afoideli-logo-gr-ink.165p7_cnc_2b2.svg",
    "/_next/static/media/afoideli-logo-en-ink.11frwe-jontiz.svg",
    "/_next/static/media/afoideli-logo-gr-ink.0a1b2c3d.svg",
    "/robots.txt",
  ])("may fetch %s, which the password page needs", (path) => {
    expect(gated().gate.check(request(path))).toEqual(PASS);
  });

  it.each([
    ["a catalogue photograph a component imports", "/_next/static/media/kore-colours.1a_shjaioivje.webp"],
    ["a maker's document a component imports", "/_next/static/media/kronos-kore-and-more-journal-2026.2574fq51l0u_5.pdf"],
    ["a logo lockup the page does not show", "/_next/static/media/afoideli-logo-gr-paper.2-ahargnxpwhb.svg"],
    ["another drawing", "/_next/static/media/plan.0a1b2c.svg"],
    ["a photograph named like the logo", "/_next/static/media/afoideli-logo-gr-ink.0a1b2c.webp"],
    ["a photograph named like a font", "/_next/static/media/kore.woff2.webp"],
    ["a font's name in a folder below", "/_next/static/media/x/a.woff2"],
    ["the build's manifests", "/_next/static/8BVDroS5mUtovkjeBgwlb/_buildManifest.js"],
    ["the media folder itself", "/_next/static/media/"],
  ])("may not fetch %s without a session", (_label, path) => {
    expect(gated().gate.check(request(path))).toEqual(REFUSE);
  });

  it("may not fetch anything else of the build's own folder, or robots.txt by another path", () => {
    const { gate } = gated();
    for (const path of ["/_next/data/x.json", "/_next/staticx/a.js", "/_next/static/chunksx/a.js", "/robots.txt/x", "/en/robots.txt"]) expect(gate.check(request(path)), path).toEqual(REFUSE);
  });

  it("lets a session fetch every file of the build", async () => {
    const { gate } = gated();
    const cookie = await signIn(gate);
    for (const path of ["/_next/static/media/kore-colours.1a_shjaioivje.webp", "/_next/static/media/kronos-kore-and-more-journal-2026.2574fq51l0u_5.pdf"]) {
      expect(gate.check(request(path, cookie)), path).toEqual(PASS);
    }
  });
});

describe("the password page's own addresses", () => {
  it("show the password page to a visitor without a session, in either language", () => {
    const { gate } = gated();
    for (const path of ["/login", "/en/login", "/login?next=%2Fcontact", "/en/login?error=password"]) {
      expect(gate.check(request(path))).toEqual(PASS);
      expect(gate.check(request(path, {}, "HEAD"))).toEqual(PASS);
    }
  });

  it("send a visitor with a session on, to where they were going or Home", async () => {
    const { gate } = gated();
    const cookie = await signIn(gate);
    expect(gate.check(request("/login?next=%2Fcontact", cookie))).toEqual(seeOther("/contact"));
    expect(gate.check(request("/login", cookie))).toEqual(seeOther("/"));
    expect(gate.check(request("/en/login", cookie, "HEAD"))).toEqual(seeOther("/en"));
    expect(gate.check(request("/en/login?next=https%3A%2F%2Fevil.example", cookie))).toEqual(seeOther("/en"));
  });

  it("take a submission by POST, with where to go once in, never another site", () => {
    const { gate } = gated();
    expect(gate.check(request("/login?next=%2Fcollections%2Fkronos-kore", {}, "POST"))).toEqual({ kind: "submit", locale: "el", next: "/collections/kronos-kore" });
    expect(gate.check(request("/en/login", {}, "POST"))).toEqual({ kind: "submit", locale: "en", next: "/en" });
    expect(gate.check(request("/login?next=%2F%2Fevil.example", {}, "POST"))).toEqual({ kind: "submit", locale: "el", next: "/" });
    expect(gate.check(request("/en/login?next=%2Fen%2Flogin", {}, "POST"))).toEqual({ kind: "submit", locale: "en", next: "/en" });
  });

  it.each(["PUT", "DELETE", "OPTIONS", "PATCH"])("answer a %s that they take only GET, HEAD and POST", (method) => {
    expect(gated().gate.check(request("/login", {}, method))).toEqual({ kind: "method" });
  });
});

describe("a submission", () => {
  it("with the right password opens a session of thirty days and goes on to where the visitor was going, at once", async () => {
    const { gate, waits } = gated();
    const verdict = await gate.submit({ password: PASSWORD, address: ADDRESS, https: false, locale: "el", next: "/collections/kronos-kore" });
    expect(verdict).toEqual({ kind: "signed-in", location: "/collections/kronos-kore", cookie: expect.stringMatching(/^site-session=v1\.\d{10}\.[\w-]{43}; Path=\/; Max-Age=2592000; HttpOnly; SameSite=Lax$/u) });
    expect(waits).toEqual([]);
  });

  it("over HTTPS sets the __Host- cookie, Secure", async () => {
    const { gate } = gated();
    const verdict = await gate.submit({ password: PASSWORD, address: ADDRESS, https: true, locale: "en", next: "/en" });
    expect(verdict.kind === "signed-in" ? verdict.cookie : "").toMatch(/^__Host-site-session=v1\.\d{10}\.[\w-]{43}; Path=\/; Max-Age=2592000; HttpOnly; SameSite=Lax; Secure$/u);
  });

  it("takes the password however its accents were composed", async () => {
    const accented = "ψεύτικος-κωδικός-δοκιμής";
    const gate = createPasswordGate({ password: accented.normalize("NFC"), sleep: async () => undefined });
    const verdict = await gate.submit({ password: accented.normalize("NFD"), address: ADDRESS, https: false, locale: "el", next: "/" });
    expect(verdict.kind).toBe("signed-in");
  });

  it("takes the password with spaces, a tab or a line break around it, as the setting drops them; inside it they count", async () => {
    const { gate } = gated();
    for (const typed of [`${PASSWORD} `, ` ${PASSWORD}`, `\t${PASSWORD}\n`, `\u00a0${PASSWORD}\u00a0`]) {
      expect((await gate.submit({ password: typed, address: ADDRESS, https: false, locale: "el", next: "/" })).kind, JSON.stringify(typed)).toBe("signed-in");
    }
    const spaced = createPasswordGate({ password: "fake password of this test", sleep: async () => undefined });
    expect((await spaced.submit({ password: " fake password of this test ", address: ADDRESS, https: false, locale: "el", next: "/" })).kind).toBe("signed-in");
    expect((await spaced.submit({ password: "fake  password of this test", address: ADDRESS, https: false, locale: "el", next: "/" })).kind).toBe("refused");
  });

  it("reads spaces alone as no password", async () => {
    const { gate } = gated();
    expect(await gate.submit({ password: "   ", address: ADDRESS, https: false, locale: "el", next: "/" })).toEqual({ kind: "refused", location: "/login?error=empty" });
  });

  it("with a wrong password goes back to the password page, saying so, after the wait, and never carries the password", async () => {
    const { gate, waits } = gated();
    const verdict = await gate.submit({ password: "fake-but-wrong-password", address: ADDRESS, https: false, locale: "el", next: "/contact" });
    expect(verdict).toEqual({ kind: "refused", location: "/login?next=%2Fcontact&error=password" });
    expect(waits).toEqual([REFUSAL_DELAY_MS]);
    expect(REFUSAL_DELAY_MS).toBe(1000);
  });

  it("with no password goes back saying so, after the wait, and is not counted", async () => {
    const { gate, waits } = gated();
    for (let i = 0; i < 20; i += 1) expect(await gate.submit({ password: "", address: ADDRESS, https: false, locale: "en", next: "/en" })).toEqual({ kind: "refused", location: "/en/login?error=empty" });
    expect(waits).toHaveLength(20);
    expect((await gate.submit({ password: "fake-but-wrong-password", address: ADDRESS, https: false, locale: "en", next: "/en" })).location).toBe("/en/login?error=password");
  });

  it("is locked out after ten wrong passwords from an address, says so with no time to wait, and the right one still passes", async () => {
    const { gate, time, waits } = gated();
    const wrong = () => gate.submit({ password: "fake-but-wrong-password", address: ADDRESS, https: false, locale: "el", next: "/" });
    for (let i = 0; i < 10; i += 1) expect((await wrong()).location).toBe("/login?error=password");
    expect((await wrong()).location).toBe("/login?error=locked");
    time.advance(30_500);
    expect((await wrong()).location).toBe("/login?error=locked");
    time.advance(30_000);
    expect((await wrong()).location).toBe("/login?error=password");
    expect(waits).toHaveLength(13);
    // Another address is not locked out by this one's attempts.
    expect((await gate.submit({ password: "fake-but-wrong-password", address: "198.51.100.7", https: false, locale: "el", next: "/" })).location).toBe("/login?error=password");
    // Whoever names the owner's address cannot keep the owner out: a right password is never refused.
    expect((await gate.submit({ password: PASSWORD, address: ADDRESS, https: false, locale: "el", next: "/" })).kind).toBe("signed-in");
  });

  it("answers a fresh address's first wrong password as locked during the guard's alert, and still takes the right one", async () => {
    const { gate } = gated();
    for (let i = 0; i < 100; i += 1) {
      await gate.submit({ password: "fake-but-wrong-password", address: `198.51.100.${i % 50}`, https: false, locale: "el", next: "/" });
    }
    const fresh = { address: "192.0.2.77", https: false, locale: "el", next: "/" } as const;
    expect((await gate.submit({ ...fresh, password: "fake-but-wrong-password" })).location).toBe("/login?error=locked");
    expect((await gate.submit({ ...fresh, password: PASSWORD })).kind).toBe("signed-in");
  });

  it("waits the real time when no wait is given", async () => {
    const gate = createPasswordGate({ password: PASSWORD, delayMs: 20 });
    const started = Date.now();
    expect((await gate.submit({ password: "fake-but-wrong-password", address: ADDRESS, https: false, locale: "el", next: "/" })).kind).toBe("refused");
    expect(Date.now() - started).toBeGreaterThanOrEqual(15);
  });
});

describe("a visitor with a session", () => {
  it("passes everywhere the gate covers, pages and files alike", async () => {
    const { gate } = gated();
    const cookie = await signIn(gate);
    for (const path of ["/", "/en/collections/kronos-kore", "/media/kronos/kore/kore-p4-1.webp", "/_next/image?url=%2Fmedia%2Fa%2Fb.webp&w=640&q=75", "/sitemap.xml", "/favicon.ico"]) {
      expect(gate.check(request(path, cookie)), path).toEqual(PASS);
    }
    expect(gate.check(request("/contact", cookie, "POST"))).toEqual(PASS);
  });

  it("is sent to the password page again once thirty days have passed", async () => {
    const { gate, time } = gated();
    const cookie = await signIn(gate);
    time.advance(30 * DAY_MS - 1000);
    expect(gate.check(request("/contact", cookie))).toEqual(PASS);
    time.advance(1000);
    expect(gate.check(request("/contact", cookie))).toEqual(seeOther("/login?next=%2Fcontact"));
  });

  it("loses it when the password changes: a new server process with another password knows no earlier session", async () => {
    const { gate } = gated();
    const cookie = await signIn(gate);
    const changed = createPasswordGate({ password: "another-fake-password-of-this-test", now: () => NOW });
    expect(changed.check(request("/contact", cookie))).toEqual(seeOther("/login?next=%2Fcontact"));
  });

  it("keeps it in the cookie of the way it came: the plain cookie is no session over HTTPS, nor the __Host- one over http", async () => {
    const { gate } = gated();
    const plain = await signIn(gate, false);
    const secure = await signIn(gate, true);
    expect(gate.check(request("/contact", secure, "GET", true))).toEqual(PASS);
    expect(gate.check(request("/contact", plain, "GET", true))).toEqual(seeOther("/login?next=%2Fcontact"));
    expect(gate.check(request("/contact", secure, "GET", false))).toEqual(seeOther("/login?next=%2Fcontact"));
  });

  it.each([
    ["a token of another shape", "site-session=v1.123.abc"],
    ["a token that was changed", "site-session=v1.1999999999.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"],
    ["a very long cookie", `site-session=${"A".repeat(4000)}`],
  ])("is none with %s", (_label, cookie) => {
    expect(gated().gate.check(request("/contact", { cookie }))).toEqual(seeOther("/login?next=%2Fcontact"));
  });
});

describe("npm run serve's own checks", () => {
  const supervisor = { authorization: `Basic ${btoa(`serve:${SUPERVISOR}`)}` };

  it("pass with its one-time password, pages and files alike, and the optimizer's fetch after them", () => {
    const { gate } = gated({ supervisorDigest: sha256Hex(SUPERVISOR) });
    for (const path of ["/", "/media/kronos/kore/kore-p4-1.webp", "/_next/image?url=%2Fmedia%2Fkronos%2Fkore%2Fkore-p4-1.webp&w=640&q=75"]) {
      expect(gate.check(request(path, supervisor)), path).toEqual(PASS);
    }
    expect(gate.check(internalFetch("/media/kronos/kore/kore-p4-1.webp"))).toEqual(PASS);
  });

  it("pass with nothing else: another Basic password, unreadable credentials, or the one-time password where none is set", () => {
    const { gate } = gated({ supervisorDigest: sha256Hex(SUPERVISOR) });
    expect(gate.check(request("/", { authorization: `Basic ${btoa("serve:fake-guess")}` }))).toEqual(seeOther("/login"));
    expect(gate.check(request("/", { authorization: "Basic !!!" }))).toEqual(seeOther("/login"));
    expect(gated().gate.check(request("/", supervisor))).toEqual(seeOther("/login"));
  });
});

describe("the image optimizer's own fetch", () => {
  const OPTIMIZED = "/_next/image?url=%2Fmedia%2Fkronos%2Fkore%2Fkore-p4-1.webp&w=640&q=75";
  const PHOTO = "/media/kronos/kore/kore-p4-1.webp";

  it("passes once after an optimizer request for its photograph made with a session, and only then", async () => {
    const { gate } = gated();
    expect(gate.check(internalFetch(PHOTO))).toEqual(REFUSE);
    gate.check(request(OPTIMIZED));
    expect(gate.check(internalFetch(PHOTO))).toEqual(REFUSE);
    gate.check(request(OPTIMIZED, await signIn(gate)));
    expect(gate.check(internalFetch(PHOTO, "HEAD"))).toEqual(REFUSE);
    expect(gate.check(internalFetch(PHOTO))).toEqual(PASS);
    expect(gate.check(internalFetch(PHOTO))).toEqual(REFUSE);
  });
});
