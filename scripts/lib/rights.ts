// Image rights: the owner states that every maker has given permission to publish its photographs and logos, and the
// records' images are cleared on that statement. Pure: an image with a file in a record moves from review to cleared and
// names the statement as its source; an empty frame, an image whose rights are already decided, and every other value
// stay as they are. The owner confirmed that the statement covers seven makers collected after it (Zebis, Opificio
// Ceramico and 4Design on 2026-11-21, Ceramica Sant'Agostino and Provenza on 2026-11-28, Fima on 2026-11-29, WOW Design
// on 2026-12-06), whose brand files name his confirmation of that day, and the drawings cut from the makers' data sheets:
// the brand file of a maker whose records show such a drawing names that answer (rights.drawings), and the digest writes
// it on those drawings. No record's status changes: publishing stays the owner's decision.

/** The source every image cleared on the owner's statement names. */
export const OWNER_RIGHTS_STATEMENT =
  "The owner's statement of 2026-11-20 (round 17 review, D-02 and I-01): every maker has given permission to publish its photographs and logos.";

/**
 * The source the three makers collected after that statement name (Zebis, Opificio Ceramico, 4Design): the owner's
 * confirmation that it covers them.
 */
export const OWNER_RIGHTS_CONFIRMATION =
  "The owner's confirmation of 2026-11-21 (round 17, wave 5; asked whether his statement covers Zebis, Opificio Ceramico and 4Design, he answered «Yes»): his statement of 2026-11-20, that every maker has given permission to publish its photographs and logos, covers these three.";

/**
 * The source the two makers first collected on 2026-11-28 name (Ceramica Sant'Agostino, Provenza): the owner's
 * confirmation that his statement covers them too.
 */
export const OWNER_RIGHTS_CONFIRMATION_2026_11_28 =
  "The owner's confirmation of 2026-11-28 (asked whether his statement covers Ceramica Sant'Agostino and Provenza (Emilceramica), he answered «Yes, both»): his statement of 2026-11-20, that every maker has given permission to publish its photographs and logos, covers these two.";

/**
 * The source the maker first collected on 2026-11-29 names (Fima): the owner's confirmation that his statement covers it
 * too.
 */
export const OWNER_RIGHTS_CONFIRMATION_2026_11_29 =
  "The owner's confirmation of 2026-11-29 (asked whether his statement covers Fima, he answered «Yes»): his statement of 2026-11-20, that every maker has given permission to publish its photographs and logos, covers Fima.";

/**
 * The source the maker first collected on 2026-12-06 names (WOW Design): the owner's confirmation that his statement
 * covers it too.
 */
export const OWNER_RIGHTS_CONFIRMATION_2026_12_06 =
  "The owner's confirmation of 2026-12-06 (asked «Publish WOW's photos?», he answered «Yes, publish them»: WOW has given permission to publish its photographs and logo, as his other makers have): his statement of 2026-11-20, that every maker has given permission to publish its photographs and logos, covers WOW Design.";

/**
 * The source a drawing cut from a maker's data sheet names (Aurelia's products show their data sheets' drawings): the
 * owner's statement, which he extended to such drawings.
 */
export const OWNER_DRAWINGS_STATEMENT =
  "The owner's statement of 2026-11-20 (round 17 review, D-02 and I-01), as he extended it on 2026-11-22 (round 17, wave 6; asked whether it covers the drawings cut from the makers' data sheets, he answered that they are covered by it): every maker has given permission to publish its photographs and logos, and the drawings cut from the makers' data sheets.";

/**
 * The source the category photographs name (components/pages/category-credits.json, written by
 * scripts/fetch-category-photos.ts): the photographs from the brands' own sites that stand for the categories holding no
 * collection, which the owner cleared on his statement that the brands permit it, as for the makers' photographs.
 */
export const OWNER_CATEGORY_PHOTOS_STATEMENT =
  "The owner's statement of 2026-11-23 (round 17, wave 9; asked whether the round 12 category photographs are cleared on his statement, he answered «Clear them on my statement that the brands permit it, as for the makers' photographs»): the brands permit the publication of these photographs of their collections.";

/**
 * A category photograph's rights as scripts/fetch-category-photos.ts writes them into category-credits.json: "cleared",
 * naming its source right after the rights (where the digest writes a record's), for a pick the owner has cleared; else
 * "review", which the production stage does not show.
 */
export function photoRights(source: string | undefined): { readonly rights: "review" } | { readonly rights: "cleared"; readonly rightsSource: string } {
  return source === undefined ? { rights: "review" } : { rights: "cleared", rightsSource: source };
}

type Json = null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json };

const isImage = (value: { readonly [key: string]: Json }): boolean => "src" in value && "rights" in value && "alt" in value;

/** The value with every image under review that has a file cleared, naming `source`; a new value, the old one untouched. */
export function clearImageRights<T>(value: T, source: string): T {
  const walk = (node: Json): Json => {
    if (Array.isArray(node)) return node.map(walk);
    if (node === null || typeof node !== "object") return node;
    const object = node as { readonly [key: string]: Json };
    if (isImage(object) && object.src !== null && object.rights === "review") {
      // The source goes right after the rights, where the digest writes it.
      return Object.fromEntries(Object.entries(object).flatMap(([key, child]) => (key === "rights" ? [["rights", "cleared"], ["rightsSource", source]] : [[key, child]])));
    }
    return Object.fromEntries(Object.entries(object).map(([key, child]) => [key, walk(child)]));
  };
  return walk(value as Json) as T;
}
