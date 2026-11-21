// Image rights (round 17, D-02 and I-01): the owner states that every maker has given permission for its photographs and
// logos. Each image with a file in a brand, collection or product record moves from review to cleared, naming that
// statement; an empty frame, an image already decided and every other value stay as they are. No record changes status.
import { describe, expect, it } from "vitest";
import { clearImageRights, OWNER_RIGHTS_CONFIRMATION, OWNER_RIGHTS_STATEMENT } from "../../scripts/lib/rights.ts";

const image = (src: string | null, rights = "review") => ({ src, width: src === null ? null : 800, height: src === null ? null : 600, alt: { el: "α", en: "a" }, rights });

describe("clearImageRights", () => {
  it("clears every image with a file under review, at any depth, naming the owner's statement, and leaves the rest", () => {
    const record = {
      status: "review",
      media: { card: image("/media/x/a.webp"), hero: image(null) },
      gallery: [image("/media/x/b.webp"), image("/media/x/c.webp", "none")],
      finishes: [{ id: "f", swatch: "/media/x/s.webp" }],
    };
    const cleared = clearImageRights(record, OWNER_RIGHTS_STATEMENT);

    expect(cleared).toEqual({
      status: "review",
      media: { card: { ...image("/media/x/a.webp"), rights: "cleared", rightsSource: OWNER_RIGHTS_STATEMENT }, hero: image(null) },
      gallery: [{ ...image("/media/x/b.webp"), rights: "cleared", rightsSource: OWNER_RIGHTS_STATEMENT }, image("/media/x/c.webp", "none")],
      finishes: [{ id: "f", swatch: "/media/x/s.webp" }],
    });
    expect(record.media.card.rights).toBe("review");
  });

  it("names the owner's statement, its date and the review's ids", () => {
    expect(OWNER_RIGHTS_STATEMENT).toMatch(/2026-11-20/);
    expect(OWNER_RIGHTS_STATEMENT).toMatch(/D-02/);
    expect(OWNER_RIGHTS_STATEMENT).toMatch(/I-01/);
  });

  it("states the owner's confirmation of 2026-11-21 that his statement covers the three makers collected since", () => {
    expect(OWNER_RIGHTS_CONFIRMATION).toMatch(/2026-11-21/);
    expect(OWNER_RIGHTS_CONFIRMATION).toMatch(/2026-11-20/);
    for (const maker of ["Zebis", "Opificio Ceramico", "4Design"]) expect(OWNER_RIGHTS_CONFIRMATION).toContain(maker);
    expect(OWNER_RIGHTS_CONFIRMATION).toContain("photographs and logos");
  });
});

/**
 * The makers collected after the owner's statement of 2026-11-20 (round 17, wave 5): he confirmed on 2026-11-21 that the
 * statement covers them, so their files state that confirmation. No maker is awaiting him.
 */
const CONFIRMED_ON_2026_11_21 = ["4DESIGN", "OPIFICIO-CERAMICO", "ZEBIS"];

describe("the brand files", () => {
  it("each state the makers' permission in the owner's words, so a digest writes its pictures cleared: the statement, or for the three makers collected since, his confirmation", async () => {
    const { readdirSync, readFileSync, existsSync } = await import("node:fs");
    const brands = readdirSync("scraping").filter((name) => existsSync(`scraping/${name}/brand.json`));
    expect(brands.length).toBeGreaterThan(5);
    for (const brand of brands) {
      const file = JSON.parse(readFileSync(`scraping/${brand}/brand.json`, "utf8")) as { rights?: { source: string } };
      expect([OWNER_RIGHTS_STATEMENT, OWNER_RIGHTS_CONFIRMATION], brand).toContain(file.rights?.source);
      expect(file.rights?.source, brand).toBe(CONFIRMED_ON_2026_11_21.includes(brand) ? OWNER_RIGHTS_CONFIRMATION : OWNER_RIGHTS_STATEMENT);
    }
    for (const brand of CONFIRMED_ON_2026_11_21) expect(brands, brand).toContain(brand);
  });

  it("keep no sentence saying a file has no rights line, once it has one", async () => {
    const { readdirSync, readFileSync, existsSync } = await import("node:fs");
    for (const brand of readdirSync("scraping").filter((name) => existsSync(`scraping/${name}/brand.json`))) {
      const file = JSON.parse(readFileSync(`scraping/${brand}/brand.json`, "utf8")) as { rights?: unknown; unknown?: string[] };
      if (file.rights !== undefined) expect((file.unknown ?? []).filter((line) => /no rights line/u.test(line)), brand).toEqual([]);
    }
  });
});
