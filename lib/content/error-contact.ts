// What the site-wide error page offers a visitor when the site's frame cannot be served (round 17, wave 8, BR-14; the
// owner's answer of 22 November, "Fix all three": the error page with the logo, the page's margin, both showrooms' phones
// and the email): the company's email from the site record, and each showroom's name and phones from its record, in the
// page's language. index.ts reads them through the content layer while the content serves. When the content fails its check
// (one damaged record stops every page: CD-06, the owner keeps it so), this module reads the site record and the showroom
// records alone, each checked with its own schema, so that a fault elsewhere leaves the shop's phones on the error page. A
// record that fails its own schema gives nothing, and so does one the stage does not serve (production: published records
// only), so the error page never shows what the pages would not.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { ENTITY_FOLDERS } from "./constants.ts";
import type { Locale, Stage } from "./constants.ts";
import { isServed } from "./resolve/context.ts";
import { classifyFile, validateFile } from "./schemas/index.ts";
import type { Showroom, SiteSettings } from "./schemas/index.ts";

/** A showroom as the error page names it: its name in the page's language and its phones as printed. */
export interface ErrorShowroom {
  readonly name: string;
  readonly phones: readonly string[];
}

export interface ErrorContact {
  /** The company's email address, or null when the site record cannot give it. */
  readonly email: string | null;
  readonly showrooms: readonly ErrorShowroom[];
}

const SETTINGS = "site/settings.json";
const SHOWROOMS = ENTITY_FOLDERS.showroom;

/** A record checked alone with its own schema; null when it fails it. */
function checked<T>(file: string, data: unknown): T | null {
  const kind = classifyFile(file);
  if (kind === null) return null;
  const result = validateFile(file, kind, data);
  return result.ok ? (result.data as T) : null;
}

/**
 * The contact from the site record and the showroom records, given by their content paths as parsed JSON: in the content
 * layer's order of the showrooms (their order, then their name in the page's language); null when no record serves.
 */
export function errorContactOf(files: Readonly<Record<string, unknown>>, locale: Locale, stage: Stage): ErrorContact | null {
  const settings = checked<SiteSettings>(SETTINGS, files[SETTINGS]);
  const site = settings !== null && isServed(settings.status, stage) ? settings : null;
  const collator = new Intl.Collator(locale);
  const showrooms = Object.keys(files)
    .filter((file) => file.startsWith(`${SHOWROOMS}/`))
    .map((file) => checked<Showroom>(file, files[file]))
    .filter((room): room is Showroom => room !== null && isServed(room.status, stage))
    .sort((a, b) => (a.order ?? Number.POSITIVE_INFINITY) - (b.order ?? Number.POSITIVE_INFINITY) || collator.compare(a.name[locale], b.name[locale]) || collator.compare(a.id, b.id))
    .map((room) => ({ name: room.name[locale], phones: room.phones }));
  if (site === null && showrooms.length === 0) return null;
  return { email: site?.company.email ?? null, showrooms };
}

/** A JSON file of the content folder, or null when it is missing or no JSON. */
async function parsed(file: string): Promise<unknown> {
  try {
    return JSON.parse((await readFile(file, "utf8")).replace(/^﻿/u, "")) as unknown;
  } catch {
    return null;
  }
}

/** The contact read from the content folder's site record and showroom records alone, whatever the other records hold. */
export async function readErrorContact(contentDir: string, locale: Locale, stage: Stage): Promise<ErrorContact | null> {
  const names = await readdir(join(contentDir, SHOWROOMS)).catch((): string[] => []);
  const files = [SETTINGS, ...names.filter((name) => name.endsWith(".json") && !name.startsWith(".")).map((name) => `${SHOWROOMS}/${name}`)];
  const entries = await Promise.all(files.map(async (file) => [file, await parsed(join(contentDir, file))] as const));
  return errorContactOf(Object.fromEntries(entries), locale, stage);
}
