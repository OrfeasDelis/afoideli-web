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
    // Half the machine's threads. With Vitest's default, all but one, the main thread that serves every worker its
    // modules chokes while the workers start together, and the heaviest files' first tests ran past the 5 s timeout
    // (FilterBar's first behaviour test took 5.7 s, against 0.5 s alone). Vitest caps its browser pool at 12 for this.
    maxWorkers: "50%",
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", ".next/**", "tests/e2e/**", "design-system/vendor/**", ".agents/**"],
    coverage: {
      provider: "v8",
      include: ["lib/**", "components/**", "scripts/**", "i18n/**"],
      reporter: ["text-summary", "text"],
    },
  },
});
