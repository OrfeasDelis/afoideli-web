// The photographs of the showrooms the owner supplies, found in public/showrooms/: a file named <showroom id>.jpg, .webp
// or .png (peristeri.jpg, kolonaki.jpg). Until one is supplied the Home page shows the image placeholder, «Εικόνα σε
// αναμονή», in its place: a photograph of another place is never shown as the showroom. Read on the server, as each page
// is rendered.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { imageSize } from "@/lib/content/sources/image-size";

const FOLDER = join(process.cwd(), "public", "showrooms");
const EXTENSIONS = ["jpg", "jpeg", "webp", "png"] as const;

export interface ShowroomPhoto {
  readonly src: string;
  readonly width: number;
  readonly height: number;
}

/** The photograph of a showroom by its id, or null when none has been supplied. */
export function showroomPhoto(id: string): ShowroomPhoto | null {
  for (const extension of EXTENSIONS) {
    const file = join(FOLDER, `${id}.${extension}`);
    if (!existsSync(file)) continue;
    const size = imageSize(readFileSync(file));
    if (size !== null) return { src: `/showrooms/${id}.${extension}`, width: size.width, height: size.height };
  }
  return null;
}
