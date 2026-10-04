// The brand logos the client supplies, found in public/brands/: a file named <slug>.svg, .png or .webp (the slug is the
// brand's name in lower case, with hyphens: ceramica-cielo.svg). The Home page's brand band draws each one in the beige of
// the page's palette, as a mask, so a logo in any single colour with a transparent ground works; a brand with no file is
// written by name until its logo arrives. Read at build time, on the server.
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
