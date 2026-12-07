// lib/content/error-contact.ts: the way to reach the shop (both showrooms' phones and the email) that the site-wide
// error page offers when the site's layout cannot be served, since that page is then all a visitor sees. Through the
// content layer when the content serves; when the content fails its check (one damaged record stops every page), the
// site record and the showroom records are each read and checked alone with their own schema, so that a fault
// elsewhere leaves the shop's phones and email on the error page. A record that fails its own schema, or that the stage
// does not serve (production: published records only), gives nothing. The records are the repository's own, copied
// into a scratch folder for the cases that break or publish one; nothing in content/ is changed.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { errorContactOf, readErrorContact } from "@/lib/content/error-contact";

const CONTENT = join(process.cwd(), "content");
const LOCALES = ["el", "en"] as const;

type Json = Record<string, unknown>;
const read = (file: string): Json => JSON.parse(readFileSync(join(CONTENT, file), "utf8")) as Json;

/** The site record and every showroom record, by their content paths, as the repository holds them. */
function ownFiles(): Record<string, Json> {
  const rooms = readdirSync(join(CONTENT, "showrooms")).filter((name) => name.endsWith(".json"));
  return Object.fromEntries([["site/settings.json", read("site/settings.json")], ...rooms.map((name) => [`showrooms/${name}`, read(`showrooms/${name}`)])]);
}

/** What the records say, in the content layer's order (order, then name): the expectation every case starts from. */
function expected(files: Record<string, Json>, locale: "el" | "en"): { email: string; showrooms: { name: string; phones: string[] }[] } {
  const rooms = Object.entries(files)
    .filter(([file]) => file.startsWith("showrooms/"))
    .map(([, record]) => record as { order?: number; name: Record<string, string>; phones: string[] })
    .sort((a, b) => (a.order ?? Number.POSITIVE_INFINITY) - (b.order ?? Number.POSITIVE_INFINITY) || (a.name[locale] ?? "").localeCompare(b.name[locale] ?? "", locale));
  const company = (files["site/settings.json"] as { company: { email: string } }).company;
  return { email: company.email, showrooms: rooms.map((room) => ({ name: room.name[locale] ?? "", phones: room.phones })) };
}

const scratch: string[] = [];
afterEach(() => {
  for (const dir of scratch.splice(0)) rmSync(dir, { recursive: true, force: true });
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

/** A copy of content/ in a scratch folder, changed by `change`, with the project's picture list beside it. */
function contentCopy(change: (dir: string) => void): string {
  const dir = mkdtempSync(join(tmpdir(), "error-contact-"));
  scratch.push(dir);
  cpSync(CONTENT, join(dir, "content"), { recursive: true });
  cpSync(join(CONTENT, "..", "generated"), join(dir, "generated"), { recursive: true });
  change(join(dir, "content"));
  return dir;
}

describe("the contact the error page offers, from the records alone", () => {
  it.each(LOCALES)("is the company's email and each showroom's name and phones, in the page's language (%s)", (locale) => {
    const files = ownFiles();
    expect(errorContactOf(files, locale, "review")).toEqual(expected(files, locale));
  });

  it("leaves out a showroom whose record fails its own schema, and keeps the others", () => {
    const files = ownFiles();
    const [first, ...rest] = Object.keys(files).filter((file) => file.startsWith("showrooms/"));
    expect(first).toBeDefined();
    const broken = { ...files, [first ?? ""]: { ...files[first ?? ""], phones: "not a list" } };
    const result = errorContactOf(broken, "el", "review");
    expect(result?.showrooms).toEqual(expected(Object.fromEntries(Object.entries(files).filter(([file]) => file !== first)), "el").showrooms);
    expect(result?.showrooms).toHaveLength(rest.length);
  });

  it("gives no email when the site record fails its schema, and nothing at all when no record serves", () => {
    const files = ownFiles();
    expect(errorContactOf({ ...files, "site/settings.json": { status: "review" } }, "el", "review")?.email).toBeNull();
    expect(errorContactOf({ "site/settings.json": { broken: true } }, "el", "review")).toBeNull();
  });

  it("serves at the production stage only what is published: nothing of a record under review", () => {
    const files = ownFiles();
    const statuses = Object.values(files).map((record) => record.status);
    expect(statuses.every((status) => status !== "published")).toBe(true);
    expect(errorContactOf(files, "el", "production")).toBeNull();
    const published = Object.fromEntries(Object.entries(files).map(([file, record]) => [file, { ...record, status: "published" }]));
    expect(errorContactOf(published, "el", "production")).toEqual(expected(files, "el"));
  });
});

describe("reading the records from a content folder", () => {
  it("finds them when another record breaks the content's check", async () => {
    const dir = contentCopy((content) => {
      const [collection] = readdirSync(join(content, "collections"));
      writeFileSync(join(content, "collections", collection ?? "x.json"), "{ not json");
    });
    expect(await readErrorContact(join(dir, "content"), "en", "review")).toEqual(expected(ownFiles(), "en"));
  });

  it("gives nothing for a folder without the records", async () => {
    const dir = mkdtempSync(join(tmpdir(), "error-contact-empty-"));
    scratch.push(dir);
    mkdirSync(join(dir, "content"));
    expect(await readErrorContact(join(dir, "content"), "el", "review")).toBeNull();
  });
});

describe("getErrorContact, the content layer's way in", () => {
  it.each(LOCALES)("is the content layer's own site and showrooms while the content serves (%s)", async (locale) => {
    vi.resetModules();
    const content = await import("@/lib/content");
    const [site, showrooms] = await Promise.all([content.getSite(locale), content.listShowrooms(locale)]);
    expect(await content.getErrorContact(locale)).toEqual({ email: site.company.email, showrooms: showrooms.items.map((room) => ({ name: room.name, phones: room.phones })) });
  });

  it("falls back to the records alone when the content fails its check, and never throws", async () => {
    const dir = contentCopy((content) => {
      const [collection] = readdirSync(join(content, "collections"));
      const file = join(content, "collections", collection ?? "x.json");
      writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, "utf8")), name: null }));
    });
    vi.spyOn(process, "cwd").mockReturnValue(dir);
    vi.resetModules();
    const content = await import("@/lib/content");
    await expect(content.getSite("el")).rejects.toThrow();
    expect(await content.getErrorContact("el")).toEqual(expected(ownFiles(), "el"));
  });
});
