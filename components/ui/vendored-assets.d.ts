// Static imports of the vendored design system's SVG files (step 1.7). The logos are imported where they are, from
// design-system/vendor/assets/, and never copied into public/: Next.js serves an imported file under
// /_next/static/media/ with its intrinsic size, as next/image's StaticImageData. Next.js types every *.svg import as
// `any` (next/image-types/global, to leave room for SVGR); TypeScript prefers the ambient pattern with the longer
// prefix, so imports written through the @/ alias, as below, get the exact type instead. Under Vitest the plugin in
// tests/vitest/static-images.ts gives the same object.
declare module "@/design-system/vendor/assets/*.svg" {
  const image: import("next/image").StaticImageData;
  export default image;
}

// The vendored documents (step 1.10): next.config.ts emits every imported *.pdf as an asset, under /_next/static/media/
// with a content hash, and the import gives the address it is served at; under Vitest, Vite gives the file's path.
declare module "@/design-system/vendor/assets/*.pdf" {
  const address: string;
  export default address;
}
