// The demo's files as a view gives them (steps 1.7 and 1.10). The demo data names each image and document by the
// design system's asset-store address, /_blob/<id>; here it becomes the vendored file it names, as a static import of
// that file gives it (design-system/generated/demo-assets.ts): an image's /_next/static/media/ address and intrinsic
// size, a document's served address. Nothing is copied into public/. Every adapter that passes a demo image or a
// document link uses this.
import type { StaticImageData } from "next/image";
import type { ImageView } from "@/components/ds/types";
import { DEMO_FILES, DEMO_IMAGES } from "@/design-system/generated/demo-assets";

const BLOB_ADDRESS = /^\/_blob\/([0-9a-f]{32})$/;

const IMAGES: Readonly<Record<string, StaticImageData | undefined>> = DEMO_IMAGES;
const FILES: Readonly<Record<string, string | undefined>> = DEMO_FILES;

/** The asset id of a demo address; throws on anything but /_blob/<id>. */
function blobId(address: string): string {
  const match = BLOB_ADDRESS.exec(address);
  if (match === null) throw new Error(`"${address}" is not one of the demo's /_blob/<id> addresses`);
  return match[1];
}

/** The view of a demo image, positioned when a position is given; a demo src of "" is a missing image, given as null. */
export function demoImage(src: string, alt: string, position?: string): ImageView {
  if (src === "") return null;
  const image = IMAGES[blobId(src)];
  if (image === undefined) throw new Error(`${src} names no image of design-system/generated/demo-assets.ts`);
  const view = { src: image.src, width: image.width, height: image.height, alt };
  return position === undefined ? view : { ...view, position };
}

/** The address a demo document is served at; a url of "" (a document on request) stays "". */
export function demoFile(url: string): string {
  if (url === "") return "";
  const address = FILES[blobId(url)];
  if (address === undefined) throw new Error(`${url} names no document of design-system/generated/demo-assets.ts`);
  return address;
}
