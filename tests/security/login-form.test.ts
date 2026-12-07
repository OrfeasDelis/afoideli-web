// lib/security/login-form.ts: a submission of the password page's form, as the proxy reads it before any page. Only a
// form the browser says was sent from the site's own page is taken (Sec-Fetch-Site: same-origin, or, from a browser
// that sends none, an Origin of this host); only as a plain HTML form sends it (application/x-www-form-urlencoded, in
// UTF-8); at most 4,096 bytes, refused by its Content-Length before any is read, and by what arrives otherwise. Every
// password here is an obviously fake one of the test's own.
import { describe, expect, it } from "vitest";
import { MAX_FORM_BYTES, readLoginForm, sentFromSite } from "@/lib/security/login-form";

const URL_OF_FORM = "http://localhost:3000/login?next=%2Fcontact";
const FORM = "application/x-www-form-urlencoded";

function post(body: BodyInit | null, headers: Record<string, string> = {}): Request {
  return new Request(URL_OF_FORM, { method: "POST", body, headers: { host: "localhost:3000", "sec-fetch-site": "same-origin", "content-type": FORM, ...headers } });
}

/** A body sent in pieces, with no length beside it, as a chunked request sends one. */
function streamed(...pieces: readonly string[]): Request {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const piece of pieces) controller.enqueue(new TextEncoder().encode(piece));
      controller.close();
    },
  });
  return new Request(URL_OF_FORM, { method: "POST", body, duplex: "half", headers: { host: "localhost:3000", "sec-fetch-site": "same-origin", "content-type": FORM } } as RequestInit);
}

describe("sentFromSite", () => {
  const headers = (values: Record<string, string>): Headers => new Headers({ host: "site.example.test", ...values });

  it("takes the browser's word, Sec-Fetch-Site: same-origin, and refuses every other", () => {
    expect(sentFromSite(headers({ "sec-fetch-site": "same-origin" }))).toBe(true);
    for (const site of ["same-site", "cross-site", "none"]) expect(sentFromSite(headers({ "sec-fetch-site": site, origin: "https://site.example.test" }))).toBe(false);
  });

  it("without it, takes an Origin of this host, and no other", () => {
    expect(sentFromSite(headers({ origin: "https://site.example.test" }))).toBe(true);
    expect(sentFromSite(headers({ origin: "https://SITE.example.test" }))).toBe(true);
    expect(sentFromSite(headers({ origin: "https://evil.example" }))).toBe(false);
    expect(sentFromSite(headers({ origin: "https://site.example.test.evil.example" }))).toBe(false);
    expect(sentFromSite(headers({ origin: "null" }))).toBe(false);
  });

  it("reads this host as Next.js does: the first X-Forwarded-Host, else Host", () => {
    expect(sentFromSite(new Headers({ host: "localhost:3001", "x-forwarded-host": "www.example.test, localhost", origin: "https://www.example.test" }))).toBe(true);
    expect(sentFromSite(new Headers({ host: "localhost:3001", "x-forwarded-host": "www.example.test", origin: "http://localhost:3001" }))).toBe(false);
    expect(sentFromSite(new Headers({ host: "localhost:3000", origin: "http://localhost:3000" }))).toBe(true);
  });

  it("refuses a form that names neither, or no host to compare with", () => {
    expect(sentFromSite(headers({}))).toBe(false);
    expect(sentFromSite(new Headers({ origin: "https://site.example.test" }))).toBe(false);
  });
});

describe("readLoginForm", () => {
  it("reads the password a form sent, decoded as a form encodes it", async () => {
    expect(await readLoginForm(post("password=fake-password-of-this-test"))).toEqual({ kind: "form", password: "fake-password-of-this-test" });
    expect(await readLoginForm(post("password=fake+words+%CE%BA%CF%89%CE%B4%CE%B9%CE%BA%CF%8C%CF%82"))).toEqual({ kind: "form", password: "fake words κωδικός" });
    expect(await readLoginForm(post("other=1&password=first&password=second"))).toEqual({ kind: "form", password: "first" });
    expect(await readLoginForm(post("password=", { "content-type": `${FORM}; charset=UTF-8` }))).toEqual({ kind: "form", password: "" });
  });

  it("reads a body that arrives in pieces", async () => {
    expect(await readLoginForm(streamed("pass", "word=fake-", "password-of-this-test"))).toEqual({ kind: "form", password: "fake-password-of-this-test" });
  });

  it("refuses, 403, a form not sent from the site's own page, before reading it", async () => {
    expect(await readLoginForm(post("password=x", { "sec-fetch-site": "cross-site" }))).toEqual({ kind: "refused", status: 403 });
  });

  it.each([
    ["a multipart form", "multipart/form-data; boundary=x"],
    ["JSON", "application/json"],
    ["text", "text/plain"],
  ])("refuses, 415, %s", async (_label, type) => {
    expect(await readLoginForm(post("password=x", { "content-type": type }))).toEqual({ kind: "refused", status: 415 });
  });

  it("refuses, 415, a form that names no type", async () => {
    const request = post("password=x");
    request.headers.delete("content-type");
    expect(await readLoginForm(request)).toEqual({ kind: "refused", status: 415 });
  });

  it("refuses, 413, a body its Content-Length says is too large, and one that turns out so", async () => {
    expect(MAX_FORM_BYTES).toBe(4096);
    expect(await readLoginForm(post("password=x", { "content-length": String(MAX_FORM_BYTES + 1) }))).toEqual({ kind: "refused", status: 413 });
    expect(await readLoginForm(streamed("password=", "x".repeat(MAX_FORM_BYTES)))).toEqual({ kind: "refused", status: 413 });
    expect(await readLoginForm(post(`password=${"x".repeat(MAX_FORM_BYTES - 9)}`))).toEqual({ kind: "form", password: "x".repeat(4087) });
  });

  it("refuses, 400, a body that is not UTF-8", async () => {
    expect(await readLoginForm(post(new Uint8Array([0x70, 0x3d, 0xff, 0xfe])))).toEqual({ kind: "refused", status: 400 });
  });

  it("refuses, 400, a form without a password field, and says it is missing", async () => {
    expect(await readLoginForm(post("other=1"))).toEqual({ kind: "refused", status: 400, missing: true });
    expect(await readLoginForm(post(null))).toEqual({ kind: "refused", status: 400, missing: true });
  });
});
