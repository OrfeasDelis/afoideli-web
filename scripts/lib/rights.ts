// Image rights (round 17): the owner's answers of 2026-11-20 say that every maker has given permission to publish its
// photographs and logos (D-02: «Every brand has said yes already»; I-01: he has the permissions). Pure: an image with a file
// in a record moves from review to cleared and names that statement; an empty frame, an image whose rights are already
// decided, and every other value stay as they are. On 2026-11-21 he confirmed that the statement covers the three makers
// collected since (Zebis, Opificio Ceramico, 4Design); their brand files name that confirmation. No record's status changes: publishing stays the owner's decision.

/** The source every image cleared by the owner's answers names. */
export const OWNER_RIGHTS_STATEMENT =
  "The owner's statement of 2026-11-20 (round 17 review, D-02 and I-01): every maker has given permission to publish its photographs and logos.";

/**
 * The source the three makers collected after that statement name (round 17, wave 5): asked whether it covers Zebis,
 * Opificio Ceramico and 4Design, the owner answered «Yes» in the chat on 2026-11-21 at 20:07 Athens time.
 */
export const OWNER_RIGHTS_CONFIRMATION =
  "The owner's confirmation of 2026-11-21 (round 17, wave 5; asked whether his statement covers Zebis, Opificio Ceramico and 4Design, he answered «Yes»): his statement of 2026-11-20, that every maker has given permission to publish its photographs and logos, covers these three.";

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
