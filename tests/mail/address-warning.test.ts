// Finding 1 of the security review: behind a reverse proxy on this machine, npm run serve without --tunnel sees every
// visitor at this machine's address, and the form's limits count them all as one. The limit stays; the server says so
// once per process (lib/mail/address-warning.ts, components/prototype/enquiry-action.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HIDDEN_BEFORE_WARNING, hidesVisitors, isLoopbackAddress, LOOPBACK_WARNING, NONE_SEEN, seenAfter } from "@/lib/mail/address-warning";
import { issueFormToken } from "@/lib/mail/form-token";
import { IDLE } from "@/lib/mail/result";

const request = vi.hoisted(() => ({ headers: new Headers() }));
vi.mock("next/headers", () => ({ headers: async () => request.headers }));
vi.mock("@/lib/content", () => ({
  getSite: async () => ({ company: { name: "Αφοί Δελή Ε.Ε.", email: "info@afoideli.test" }, enquiry: { consent: "[Δοκιμή] Συμφωνώ." } }),
  getPage: async () => null,
  listShowrooms: async () => ({ items: [] }),
}));

const { sendEnquiry } = await import("@/components/prototype/enquiry-action");
const SEEN = Symbol.for("afoideli.enquiry.addresses-seen");

describe("isLoopbackAddress", () => {
  it("is this machine's addresses, as the client address is written", () => {
    for (const address of ["127.0.0.1", "127.0.0.8", "127.255.255.254", "::1"]) expect(isLoopbackAddress(address), address).toBe(true);
    for (const address of ["203.0.113.9", "10.0.0.1", "::2", "2001:db8::1", "unknown", "127.0.0", "localhost", "128.0.0.1"]) expect(isLoopbackAddress(address), address).toBe(false);
  });
});

describe("hidesVisitors", () => {
  it("holds for a request from this machine to a site whose address is not this machine's", () => {
    expect(hidesVisitors("127.0.0.1", "https://www.afoideli.gr")).toBe(true);
    expect(hidesVisitors("::1", "https://afoideli.gr")).toBe(true);
  });

  it("does not hold for a visitor's own address, a site on this machine, or no site address", () => {
    expect(hidesVisitors("203.0.113.9", "https://www.afoideli.gr")).toBe(false);
    expect(hidesVisitors("127.0.0.1", "http://localhost:3600")).toBe(false);
    expect(hidesVisitors("127.0.0.1", "http://127.0.0.1:3600")).toBe(false);
    expect(hidesVisitors("127.0.0.1", "http://[::1]:3600")).toBe(false);
    expect(hidesVisitors("127.0.0.1", null)).toBe(false);
  });
});

describe("seenAfter", () => {
  it("warns once, at the third request in a row from a process's start that hides its visitor", () => {
    const warns = [true, true, true, true].reduce<{ seen: typeof NONE_SEEN; warns: boolean[] }>(
      (acc, hidden) => {
        const seen = seenAfter(acc.seen, hidden);
        return { seen, warns: [...acc.warns, seen.warn] };
      },
      { seen: NONE_SEEN, warns: [] },
    ).warns;
    expect(warns).toEqual([false, false, true, false]);
  });
});

describe("the action", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const data = (): FormData => {
    const form = new FormData();
    for (const [key, value] of Object.entries({ type: "info", showroom: "any", role: "other", name: "Ελένη", email: "eleni@example.com", consent: "on", lang: "el", token: issueFormToken(Date.now() - 60_000), website: "" })) form.append(key, value);
    return form;
  };

  beforeEach(() => {
    delete (globalThis as Record<symbol, unknown>)[SEEN];
    warn.mockClear();
    vi.stubEnv("SMTP_HOST", "");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("writes the warning once per process when its first requests all come from this machine to a site that is not on it", async () => {
    vi.stubEnv("SITE_URL", "https://www.afoideli.test");
    request.headers = new Headers({ "x-forwarded-for": "127.0.0.1" });
    for (let sent = 0; sent < HIDDEN_BEFORE_WARNING + 3; sent += 1) await sendEnquiry(IDLE, data());
    expect(warn.mock.calls).toEqual([[LOOPBACK_WARNING]]);
  });

  it("never warns once a visitor's own address has come, nor for a single request from this machine", async () => {
    vi.stubEnv("SITE_URL", "https://www.afoideli.test");
    request.headers = new Headers({ "x-forwarded-for": "127.0.0.1" });
    await sendEnquiry(IDLE, data());
    request.headers = new Headers({ "x-forwarded-for": "203.0.113.9" });
    await sendEnquiry(IDLE, data());
    request.headers = new Headers({ "x-forwarded-for": "127.0.0.1" });
    for (let sent = 0; sent < HIDDEN_BEFORE_WARNING + 1; sent += 1) await sendEnquiry(IDLE, data());
    expect(warn).not.toHaveBeenCalled();
  });

  it("writes nothing for a visitor's own address, or for a site on this machine", async () => {
    vi.stubEnv("SITE_URL", "https://www.afoideli.test");
    request.headers = new Headers({ "x-forwarded-for": "203.0.113.9" });
    await sendEnquiry(IDLE, data());
    vi.stubEnv("SITE_URL", "http://localhost:3600");
    request.headers = new Headers({ "x-forwarded-for": "127.0.0.1" });
    await sendEnquiry(IDLE, data());
    expect(warn).not.toHaveBeenCalled();
  });
});
