// The brand logos the client supplies, found in public/brands/: a file named <slug>.svg, .png or .webp (the slug is the
// brand's name in lower case, accents left off, with hyphens: ceramica-cielo.svg, ceramica-ferres.svg; a file's address
// carries no escape, which proxy.ts refuses). The Home page's brand line draws each one in paper on its ink
// band through a filter, so a logo in one dark colour on a transparent ground works best; a brand with no file, or whose
// record says its mark cannot stand on ink (inkLogos, round 17, wave 9), is written by name. Read at build time, on the server.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const FOLDER = join(process.cwd(), "public", "brands");
const LOGO_FILE = /\.(svg|png|webp)$/i;

/** The public address of each logo supplied, by brand slug. */
export function brandLogos(): Readonly<Record<string, string>> {
  if (!existsSync(FOLDER)) return {};
  return Object.fromEntries(
    readdirSync(FOLDER)
      .filter((file) => LOGO_FILE.test(file))
      .map((file) => [file.replace(LOGO_FILE, "").toLowerCase(), `/brands/${file}`]),
  );
}

/** What a brand record says of its mark (lib/content's listBrandMarks): whether it can stand in paper on an ink ground. */
export interface InkMark {
  readonly slug: string;
  readonly onInk: boolean;
}

/**
 * The logos Home's ink band draws (round 17, wave 9; the owner's «Move it into the brand's record»): every logo supplied
 * but those of the brands whose record says the mark cannot stand on ink, which the band writes by name.
 */
export function inkLogos(logos: Readonly<Record<string, string>>, marks: readonly InkMark[]): Readonly<Record<string, string>> {
  const offInk = new Set(marks.filter((mark) => !mark.onInk).map((mark) => mark.slug));
  return Object.fromEntries(Object.entries(logos).filter(([slug]) => !offInk.has(slug)));
}
