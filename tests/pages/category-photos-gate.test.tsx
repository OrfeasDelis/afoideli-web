// @vitest-environment jsdom
// The category photographs from the brands' own sites (components/pages/category-credits.json) follow their rights at
// the production stage: one whose rights the file records as cleared stands for its category where the category holds
// nothing (the owner's statement clears all six the file lists), and one it records under review does not, nor is it
// credited: the tile is the design's dark ground and the category's page shows the pending frame. Here credits.json is
// read with every entry under review, as a new pick is listed until the owner clears it, over a copy of content/ with
// the test publication (tests/fixtures/production-content.ts). No record of the real content/ is published by this
// test.
import "@testing-library/jest-dom/vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound: vi.fn(), permanentRedirect: vi.fn(), redirect: vi.fn(), usePathname: (): string | null => null }));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));
vi.mock("@/components/pages/category-credits.json", async (importOriginal) => {
  const real = (await importOriginal<{ default: readonly Record<string, unknown>[] }>()).default;
  return { default: real.map((entry) => Object.fromEntries([...Object.entries(entry).filter(([key]) => key !== "rightsSource" && key !== "rights"), ["rights", "review"]])) };
});

import { cataloguePresence, holds } from "@/components/pages/catalogue-records";
import { categoryEntries } from "@/components/pages/categories";
import credits from "@/components/pages/category-credits.json";
import { EmptyCategoryView } from "@/components/pages/CategoryViews";
import { getStage } from "@/lib/content";
import { publishedCopy } from "../fixtures/production-content";
import { renderClient } from "../behaviour/render-client.tsx";

const ROOT = join(import.meta.dirname, "..", "..");
let site: string;

beforeAll(() => {
  site = mkdtempSync(join(tmpdir(), "category-photos-gate-"));
  publishedCopy(join(ROOT, "content"), join(ROOT, "public"), site);
  vi.spyOn(process, "cwd").mockReturnValue(site);
  vi.stubEnv("SITE_STAGE", "production");
  vi.stubEnv("SITE_URL", "https://www.example.test");
});
afterEach(cleanup);
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  rmSync(site, { recursive: true, force: true });
});

describe("a photograph from a brand's site, under review at the production stage", () => {
  it("stands for no category and is credited on no category's page", async () => {
    expect(getStage()).toBe("production");
    expect(credits.every((credit) => credit.rights === "review")).toBe(true);
    const presence = await cataloguePresence("el");
    const empty = (await categoryEntries("el")).filter((entry) => !holds(presence.get(entry.id)) && credits.some((credit) => credit.id === entry.id));
    expect(empty.length, "a category with a round 12 photograph holds nothing at this stage").toBeGreaterThan(0);
    for (const entry of empty) {
      expect(entry.image, entry.id).toBeNull();
      cleanup();
      const element = (await EmptyCategoryView({ id: entry.id, locale: "el" })) as ReactElement<Record<string, unknown>>;
      const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
      const { container } = renderClient(await frame(element.props), { locale: "el" });
      expect(container.querySelector("figcaption"), entry.id).toBeNull();
      expect(container.querySelector(`img[src*="/categories/"]`), entry.id).toBeNull();
    }
  }, 30_000);
});
