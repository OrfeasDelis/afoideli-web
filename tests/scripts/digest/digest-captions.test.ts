// Round 17, wave 8: a product's picture captioned by role (the owner's answer on the Flaminia seats: the room photographs
// in a seat's own gallery, after its product picture, «captioned by role»). The sidecar names the products a picture
// shows, each by its role and its printed code; the digest checks that the picture is one the product shows, that each
// code is a product of collected.json printed in the picture's file name, and that each role's English is words of that
// product's printed type line, and writes «role: name» for each, joined by « · », in both languages.
import { describe, expect, it } from "vitest";
import { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const ROOM = "images/RV100_SP200_ph.jpg";
const PROOF = "The mixer's page shows it in its gallery; the file name prints both codes.";

const collected = edited(FAMILY_COLLECTED, (copy) => {
  const [mixer, spout] = copy.products;
  Object.assign(mixer ?? {}, { code: "RV100" });
  (mixer?.images as object[] | undefined)?.push({ file: ROOM, url: null, pageUrl: null, kind: "ambient", caption: null, width: 1200, height: 1600 });
  Object.assign(spout ?? {}, { code: "SP200" });
});

const MIXER = { role: { el: "Μπαταρία", en: "Mixer" }, product: "RV100" };
const SPOUT = { role: { el: "Στόμιο", en: "Spout" }, product: "SP200" };

const site = (captions: object) => edited(FAMILY_SIDECAR, (copy) => Object.assign(copy.products, { items: { RV100: { captions } } }));
const digest = (sidecar: unknown) => digestCollection(input(collected, sidecar, FAMILY_BRAND_SIDECAR, FOLDER));

describe("a product's picture captioned by role (round 17, wave 8)", () => {
  it("names each product the picture shows by its role and its printed name, in both languages, joined by « · »", () => {
    const [mixer, spout] = digest(site({ [ROOM]: { shows: [MIXER, SPOUT], proof: PROOF } })).products;

    expect(mixer?.gallery.map((image) => image.caption)).toEqual([undefined, { el: "Μπαταρία: Rivo basin mixer · Στόμιο: Rivo spout", en: "Mixer: Rivo basin mixer · Spout: Rivo spout" }]);
    expect(mixer?.gallery[0]).not.toHaveProperty("caption");
    expect(mixer?.media.card).not.toHaveProperty("caption");
    expect(spout?.gallery).toEqual([]);
    expect(() => ProductSchema.parse(mixer)).not.toThrow();
  });

  it("writes no caption where the sidecar gives none", () => {
    const [mixer] = digestCollection(input(collected, FAMILY_SIDECAR, FAMILY_BRAND_SIDECAR, FOLDER)).products;
    for (const image of mixer?.gallery ?? []) expect(image).not.toHaveProperty("caption");
  });

  it.each([
    [
      "a picture the product does not show",
      { "images/other.jpg": { shows: [MIXER], proof: PROOF } },
      /site\.json: products\.items\["RV100"\]\.captions\["images\/other\.jpg"\]: "images\/other\.jpg" is not a picture this product shows/,
    ],
    [
      "a product collected.json does not hold",
      { [ROOM]: { shows: [MIXER, { ...SPOUT, product: "BD300" }], proof: PROOF } },
      /site\.json: products\.items\["RV100"\]\.captions\["images\/RV100_SP200_ph\.jpg"\]\.shows\[1\]\.product: no product of collected\.json has the code or name "BD300"/,
    ],
    [
      "a product whose code the picture's file name does not print",
      { "images/rv100.jpg": { shows: [MIXER], proof: PROOF } },
      /site\.json: products\.items\["RV100"\]\.captions\["images\/rv100\.jpg"\]\.shows\[0\]\.product: the file name «rv100\.jpg» does not print the code «RV100»/,
    ],
    [
      "a role whose words the product's printed type line does not hold",
      { [ROOM]: { shows: [{ ...MIXER, role: { el: "Βρύση", en: "Tap" } }], proof: PROOF } },
      /site\.json: products\.items\["RV100"\]\.captions\["images\/RV100_SP200_ph\.jpg"\]\.shows\[0\]\.role\.en: "Tap" is not words of the printed type "Basin mixer"/,
    ],
    [
      "a role worded as prestige",
      { [ROOM]: { shows: [{ ...MIXER, role: { el: "Πολυτελής μπαταρία", en: "Mixer" } }], proof: PROOF } },
      /site\.json: products\.items\["RV100"\]\.captions\["images\/RV100_SP200_ph\.jpg"\]\.shows\[0\]\.role\.el: "πολυτελής" describes prestige/,
    ],
    ["a caption that names no product", { [ROOM]: { shows: [], proof: PROOF } }, /captions\.images\/RV100_SP200_ph\.jpg\.shows: names at least one product/],
  ])("refuses %s", (_, captions, message) => {
    expect(() => digest(site(captions))).toThrow(message);
  });

  it("refuses a product that prints no code, since no file name can name it", () => {
    const uncoded = edited(collected, (copy) => Object.assign(copy.products[1] ?? {}, { code: null }));
    expect(() => digestCollection(input(uncoded, site({ [ROOM]: { shows: [MIXER, { ...SPOUT, product: "Rivo spout" }], proof: PROOF } }), FAMILY_BRAND_SIDECAR, FOLDER))).toThrow(
      /site\.json: products\.items\["RV100"\]\.captions\["images\/RV100_SP200_ph\.jpg"\]\.shows\[1\]\.product: "Rivo spout" prints no code for the file name to name/,
    );
  });
});
