// Image sizes as Next.js measures them (step 1.7): with Next.js's own copy of image-size, which its static image
// imports and its image optimizer use (next/dist/server/image-optimizer.js, getImageSize). Tests measure the vendored
// files with it, so that a width and height in a test are the ones Next.js gives the same file. It is loaded through
// createRequire because the compiled package ships no types; what it returns is checked here.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

export interface ImageSize {
  readonly width: number;
  readonly height: number;
}

type Measure = (input: Uint8Array) => { readonly width?: number; readonly height?: number };

const loadFromNext = createRequire(import.meta.url);
const imageSize: unknown = loadFromNext("next/dist/compiled/image-size");

function isMeasure(value: unknown): value is Measure {
  return typeof value === "function";
}

/**
 * A file's intrinsic size in pixels; throws when it has none (not an image, or an SVG without a size). The bytes are
 * copied into the global Uint8Array: image-size checks `instanceof Uint8Array`, and under Vitest's jsdom environment
 * (the behaviour tests of step 1.9) that global is jsdom's, which Node's Buffer is not an instance of.
 */
export function measureImage(file: string): ImageSize {
  if (!isMeasure(imageSize)) throw new Error("next/dist/compiled/image-size did not load as a function");
  const { width, height } = imageSize(new Uint8Array(readFileSync(file)));
  if (!width || !height) throw new Error(`${file} has no intrinsic size`);
  return { width, height };
}
