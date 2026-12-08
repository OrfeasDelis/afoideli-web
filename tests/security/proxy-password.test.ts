// proxy.ts with SITE_PASSWORD set (lib/security/password-gate.ts): the site's own password page. Without a session a
// page answers 303 to the password page of its language, a file or anything else 401 in plain text; the password page,
// Next.js's scripts and styles, the page's fonts and logo, and robots.txt go on. The page's form is posted to the proxy itself, which reads it, checks the
// password and answers 303: on, with the session's cookie, or back to the page with what went wrong. Every answer
// carries X-Robots-Tag, since the site may not be indexed. The password is an obviously fake one of this test's own; the
// one wrong attempt waits the gate's real second.
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sha256Hex } from "@/lib/security/secrets";

const ORIGIN = "http://localhost:3000";
const PASSWORD = "fake-password-of-this-test";
const FILE_POLICY = "default-src 'none'; frame-ancestors 'none'; sandbox";

type Proxy = (request: NextRequest) => Response | Promise<Response>;
let proxy: Proxy;

async function freshProxy(env: Record<string, string>): Promise<Proxy> {
  vi.resetModules();
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  return (await import("../../proxy.ts")).default;
}

beforeEach(async () => {
  proxy = await freshProxy({ SITE_STAGE: "", SITE_PASSWORD: PASSWORD, SITE_ACCESS_PASSWORD_SHA256: "", SITE_ACCESS_SUPERVISOR_SHA256: "" });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.resetModules();
});

const send = (path: string, init: { method?: string; headers?: Record<string, string>; body?: string; origin?: string } = {}): Promise<Response> =>
  Promise.resolve(
    proxy(
      new NextRequest(new URL(path, init.origin ?? ORIGIN), {
        method: init.method ?? "GET",
        headers: { host: "localhost:3000", "x-forwarded-for": "203.0.113.10", ...init.headers },
        ...(init.body === undefined ? {} : { body: init.body }),
      }),
    ),
  );

/** A submission of the password page's form, as a browser sends it from the page itself. */
const submit = (path: string, body: string, headers: Record<string, string> = {}, origin = ORIGIN): Promise<Response> =>
  send(path, { method: "POST", body, origin, headers: { "content-type": "application/x-www-form-urlencoded", "sec-fetch-site": "same-origin", ...headers } });

/** The Cookie header a browser sends back after the answer's Set-Cookie. */
const cookieOf = (response: Response): Record<string, string> => ({ cookie: (response.headers.get("set-cookie") ?? "").split(";")[0] ?? "" });

describe("a visitor without a session", () => {
  it("is sent from a page to the password page of its language, carrying where to come back to, never cached", async () => {
    for (const [path, location] of [
      ["/collections/kronos-kore", `${ORIGIN}/login?next=%2Fcollections%2Fkronos-kore`],
      ["/en/contact", `${ORIGIN}/en/login?next=%2Fen%2Fcontact`],
      ["/", `${ORIGIN}/login`],
    ] as const) {
      const response = await send(path);
      expect(response.status, path).toBe(303);
      expect(response.headers.get("location")).toBe(location);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(response.headers.get("content-security-policy")).toBe(FILE_POLICY);
      expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    }
    expect((await send("/contact", { method: "HEAD" })).status).toBe(303);
  });

  it.each(["/media/kronos/kore/kore-p4-1.webp", "/_next/image?url=%2Fmedia%2Fkronos%2Fkore%2Fkore-p4-1.webp&w=640&q=75", "/sitemap.xml", "/favicon.ico", "/_next/static/media/kore-colours.1a_shjaioivje.webp"])(
    "is answered 401 for %s, in plain text, with no challenge a browser would prompt for",
    async (path) => {
      const response = await send(path);
      expect(response.status).toBe(401);
      expect(await response.text()).toBe("Authentication required: sign in at /login");
      expect(response.headers.get("www-authenticate")).toBeNull();
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(response.headers.get("content-security-policy")).toBe(FILE_POLICY);
      expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
      expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    },
  );

  it("is answered 401 for a post to a page", async () => {
    expect((await send("/contact", { method: "POST", body: "x=1" })).status).toBe(401);
  });

  it("may fetch the page's scripts, styles, fonts and logo, and robots.txt, which go on untouched", async () => {
    for (const path of ["/_next/static/chunks/a.js", "/_next/static/chunks/b.css", "/_next/static/media/Manrope_400-s.p.0vhn1v_kruahw.woff2", "/_next/static/media/afoideli-logo-gr-ink.0a1b2c.svg", "/robots.txt"]) {
      const response = await send(path);
      expect(response.headers.get("x-middleware-next"), path).toBe("1");
      expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    }
  });

  it("sees the password page, rendered as a page with its own nonce, in either language", async () => {
    const greek = await send("/login?next=%2Fcontact");
    expect(greek.headers.get("x-middleware-rewrite")).toBe(`${ORIGIN}/el/login?next=%2Fcontact`);
    expect(greek.headers.get("content-security-policy")).toMatch(/'nonce-[A-Za-z0-9+/]+={0,2}'/u);
    expect(greek.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    const english = await send("/en/login");
    expect(english.headers.get("content-security-policy")).toMatch(/'nonce-[A-Za-z0-9+/]+={0,2}'/u);
    expect(english.status).toBe(200);
  });

  it("is answered 405 for another method on the password page, naming those it takes", async () => {
    const response = await send("/login", { method: "PUT", body: "x" });
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("GET, HEAD, POST");
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });
});

describe("a submission of the password page's form", () => {
  it("with the right password sets the session's cookie and goes on to where the visitor was going; the session then opens every page and file", async () => {
    const response = await submit("/login?next=%2Fcollections%2Fkronos-kore", `password=${encodeURIComponent(PASSWORD)}`);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/collections/kronos-kore`);
    expect(response.headers.get("set-cookie")).toMatch(/^site-session=v1\.\d{10}\.[\w-]{43}; Path=\/; Max-Age=2592000; HttpOnly; SameSite=Lax$/u);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    const cookie = cookieOf(response);
    expect((await send("/collections/kronos-kore", { headers: cookie })).headers.get("x-middleware-rewrite")).toBe(`${ORIGIN}/el/collections/kronos-kore`);
    expect((await send("/media/kronos/kore/kore-p4-1.webp", { headers: cookie })).headers.get("x-middleware-next")).toBe("1");
    // On the password page with a session: on to where the visitor was going.
    expect((await send("/en/login?next=%2Fen%2Fbrands", { headers: cookie })).headers.get("location")).toBe(`${ORIGIN}/en/brands`);
  });

  it("over HTTPS sets the __Host- cookie, Secure, which the next request over HTTPS carries", async () => {
    const response = await submit("/en/login", `password=${encodeURIComponent(PASSWORD)}`, { host: "site.example.test" }, "https://site.example.test");
    expect(response.headers.get("set-cookie")).toMatch(/^__Host-site-session=[^;]+; Path=\/; Max-Age=2592000; HttpOnly; SameSite=Lax; Secure$/u);
    expect(response.headers.get("location")).toBe("https://site.example.test/en");
    const next = await send("/en/contact", { origin: "https://site.example.test", headers: { host: "site.example.test", ...cookieOf(response) } });
    expect(next.status).toBe(200);
    expect(next.headers.get("x-middleware-next") ?? next.headers.get("x-middleware-rewrite")).not.toBeNull();
  });

  it("never sends the visitor to another site, whatever next names", async () => {
    for (const next of ["https://evil.example/", "//evil.example/x", "/\\evil.example", "/login", "/.//evil.example", "/%2E%2E//evil.example", "/a/../..//evil.example"]) {
      const response = await submit(`/login?next=${encodeURIComponent(next)}`, `password=${encodeURIComponent(PASSWORD)}`);
      expect(response.headers.get("location"), next).toBe(`${ORIGIN}/`);
    }
  });

  it("with a wrong password goes back to the password page, saying so, without a cookie and without the password", async () => {
    const response = await submit("/en/login?next=%2Fen%2Fcontact", "password=fake-but-wrong-password");
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/en/login?next=%2Fen%2Fcontact&error=password`);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });

  it("from another site is refused, 403, and the password is not checked", async () => {
    const response = await submit("/login", `password=${encodeURIComponent(PASSWORD)}`, { "sec-fetch-site": "cross-site" });
    expect(response.status).toBe(403);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });

  it("of another type, or too large, is refused, 415 or 413", async () => {
    expect((await submit("/login", "password=x", { "content-type": "text/plain" })).status).toBe(415);
    expect((await submit("/login", "password=x", { "content-length": "5000" })).status).toBe(413);
  });

  it("without its password field is refused, 400, and the log says once what keeps the body away", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect((await submit("/login", "other=1")).status).toBe(400);
    expect((await submit("/login", "")).status).toBe(400);
    expect(errors).toHaveBeenCalledTimes(1);
    expect(String(errors.mock.calls[0]?.[0])).toContain("skipMiddlewareRequestBody");
  });
});

describe("npm run serve's own checks and the image optimizer", () => {
  it("pass with npm run serve's one-time password, and the optimizer's own fetch passes once after them", async () => {
    const supervisor = "a fake one-time password of npm run serve";
    proxy = await freshProxy({ SITE_STAGE: "", SITE_PASSWORD: PASSWORD, SITE_ACCESS_PASSWORD_SHA256: "", SITE_ACCESS_SUPERVISOR_SHA256: sha256Hex(supervisor) });
    const authorization = `Basic ${btoa(`serve:${supervisor}`)}`;
    expect((await send("/collections/kronos-kore", { headers: { authorization } })).headers.get("x-middleware-rewrite")).toBe(`${ORIGIN}/el/collections/kronos-kore`);
    const internal = (): Promise<Response> => Promise.resolve(proxy(new NextRequest(new URL("/media/kronos/kore/kore-p4-1.webp", ORIGIN))));
    expect((await internal()).status).toBe(401);
    await send("/_next/image?url=%2Fmedia%2Fkronos%2Fkore%2Fkore-p4-1.webp&w=640&q=75", { headers: { authorization } });
    expect((await internal()).headers.get("x-middleware-next")).toBe("1");
    expect((await internal()).status).toBe(401);
  });
});

describe("both passwords at once", () => {
  it("fail every request but the health address closed: the site takes one password at a time", async () => {
    proxy = await freshProxy({ SITE_STAGE: "", SITE_PASSWORD: PASSWORD, SITE_ACCESS_PASSWORD_SHA256: sha256Hex("another fake") });
    expect(() => proxy(new NextRequest(new URL("/", ORIGIN)))).toThrow(/SITE_PASSWORD: is set together with SITE_ACCESS_PASSWORD_SHA256/u);
    expect(() => proxy(new NextRequest(new URL("/login", ORIGIN)))).toThrow(/SITE_PASSWORD/u);
  });
});
