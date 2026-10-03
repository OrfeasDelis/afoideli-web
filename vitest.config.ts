import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { staticImages } from "./tests/vitest/static-images.ts";

export default defineConfig({
  // staticImages: an image import gives next/image's StaticImageData, as in Next.js (tests/vitest/static-images.ts).
  plugins: [react(), staticImages()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", ".next/**", "tests/e2e/**", "design-system/vendor/**", ".agents/**"],
    coverage: {
      provider: "v8",
      include: ["lib/**", "components/**", "scripts/**", "i18n/**"],
      reporter: ["text-summary", "text"],
    },
  },
});
