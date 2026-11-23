// Image rights (round 17): the owner's answers of 2026-11-20 say that every maker has given permission to publish its
// photographs and logos (D-02: «Every brand has said yes already»; I-01: he has the permissions). Pure: an image with a file
// in a record moves from review to cleared and names that statement; an empty frame, an image whose rights are already
// decided, and every other value stay as they are. On 2026-11-21 he confirmed that the statement covers the three makers
// collected since (Zebis, Opificio Ceramico, 4Design); their brand files name that confirmation. On 2026-11-22 he answered that
// the drawings cut from the makers' data sheets are covered by his statement too; the brand file of a maker whose records show
// such a drawing names that answer (rights.drawings), and the digest writes it on those drawings. No record's status changes:
// publishing stays the owner's decision.

/** The source every image cleared by the owner's answers names. */
export const OWNER_RIGHTS_STATEMENT =
  "The owner's statement of 2026-11-20 (round 17 review, D-02 and I-01): every maker has given permission to publish its photographs and logos.";

/**
 * The source the three makers collected after that statement name (round 17, wave 5): asked whether it covers Zebis,
 * Opificio Ceramico and 4Design, the owner answered «Yes» in the chat on 2026-11-21 at 20:07 Athens time.
 */
export const OWNER_RIGHTS_CONFIRMATION =
  "The owner's confirmation of 2026-11-21 (round 17, wave 5; asked whether his statement covers Zebis, Opificio Ceramico and 4Design, he answered «Yes»): his statement of 2026-11-20, that every maker has given permission to publish its photographs and logos, covers these three.";

/**
 * The source a drawing cut from a maker's data sheet names (round 17, wave 6). Asked whether his statement covers such
 * drawings (the question of round 17, wave 3, left open since: Aurelia's products show their data sheets' drawings), the
 * owner answered on 2026-11-22, on the page "Afoi Deli new families", that they are covered by his statement.
 */
export const OWNER_DRAWINGS_STATEMENT =
  "The owner's statement of 2026-11-20 (round 17 review, D-02 and I-01), as he extended it on 2026-11-22 (round 17, wave 6; asked whether it covers the drawings cut from the makers' data sheets, he answered that they are covered by it): every maker has given permission to publish its photographs and logos, and the drawings cut from the makers' data sheets.";

/**
 * The source the round 12 category photographs name (components/prototype/category-credits.json, written by
 * scripts/fetch-category-photos.ts; round 17, wave 9). Asked whether the photographs from the brands' own sites that stand
 * for the categories holding no collection are cleared on his statement, the owner answered on 2026-11-23, on the page
 * "Afoi Deli: after the cleanup", «Clear them on my statement that the brands permit it, as for the makers' photographs».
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
