// The brand logos the client supplies, found in public/brands/: a file named <slug>.svg, .png or .webp (the slug is the
// brand's name in lower case, accents left off, with hyphens: ceramica-cielo.svg, ceramica-ferres.svg; a file's address
// carries no escape, which proxy.ts refuses). The Home page's brand line draws each one in paper on its ink
// band through a filter, so a logo in one dark colour on a transparent ground works best; a brand with no file, or with a file
// the filter cannot draw (HomePage.tsx), is written by name. Read at build time, on the server.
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
