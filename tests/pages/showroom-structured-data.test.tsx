// A showroom's structured data: a schema.org Store built from the showroom record's own facts, as the record writes
// them, and given only for a published record, which the content layer serves at the production stage alone, so that,
// by the owner's decision, no showroom fact is announced before he has confirmed it. The record writes its hours and
// its address as text, so the data carries the address as text and no opening hours; geo is null in the record and is
// left out.
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { JsonLd, ShowroomStructuredData } from "@/components/pages/ShowroomStructuredData";
import { showroomStructuredData } from "@/components/pages/showroom-structured-data";
import { getShowroom } from "@/lib/content";
import type { ShowroomView } from "@/lib/content";

afterEach(() => {
  vi.unstubAllEnvs();
});

const room = {
  id: "peristeri",
  slug: "peristeri",
  name: "Περιστέρι",
  href: "/showrooms/peristeri",
  address: ["Θηβών 196 & Αγ. Βασιλείου", "121 34 Περιστέρι"],
  phones: ["210 5772304", "210 5766509"],
  email: "info@afoideli.gr",
  maps: "https://maps.google.com/?q=Thivon+196+Peristeri+12134",
  media: { hero: { src: "/media/showrooms/peristeri/hero.webp", width: 1600, height: 900, alt: "" } },
} as unknown as ShowroomView;

describe("showroomStructuredData", () => {
  it("is a Store of the company, named by the company and the showroom, with the record's facts as written", () => {
    expect(showroomStructuredData(room, "Αφοί Δελή Ε.Ε.", "https://www.example.test")).toEqual({
      "@context": "https://schema.org",
      "@type": "Store",
      name: "Αφοί Δελή Ε.Ε. · Περιστέρι",
      url: "https://www.example.test/showrooms/peristeri",
      address: "Θηβών 196 & Αγ. Βασιλείου, 121 34 Περιστέρι",
      telephone: ["210 5772304", "210 5766509"],
      email: "info@afoideli.gr",
      hasMap: "https://maps.google.com/?q=Thivon+196+Peristeri+12134",
      image: "https://www.example.test/media/showrooms/peristeri/hero.webp",
      parentOrganization: { "@type": "Organization", name: "Αφοί Δελή Ε.Ε.", url: "https://www.example.test/" },
    });
  });

  it("leaves out what the record does not have: no photograph, no phone", () => {
    const bare = { ...room, phones: [], media: {} } as unknown as ShowroomView;
    const data = showroomStructuredData(bare, "Αφοί Δελή Ε.Ε.", "https://www.example.test");
    expect(data).not.toHaveProperty("image");
    expect(data).not.toHaveProperty("telephone");
  });
});

describe("ShowroomStructuredData", () => {
  it("renders nothing in the review stage, where no showroom record is published", async () => {
    const peristeri = await getShowroom("el", "peristeri");
    expect(peristeri).not.toBeNull();
    vi.stubEnv("SITE_URL", "https://www.example.test");
    expect(await ShowroomStructuredData({ room: peristeri as ShowroomView, locale: "el" })).toBeNull();
  });

  it("writes the data as one JSON-LD block that no text in it can close", () => {
    const markup = renderToStaticMarkup(<JsonLd data={showroomStructuredData(room, "A</script><b>", "https://www.example.test")} />);
    expect(markup.startsWith('<script type="application/ld+json">')).toBe(true);
    expect(markup.match(/<\/script>/gu)).toHaveLength(1);
    expect(markup).toContain("\\u003c/script>");
  });
});
