// By the owner's decision, copy that begins with «[PLACEHOLDER]» renders nothing on the live site; the page then leaves
// out the block it empties (the help block under the listings, a product's summary line, a showroom's introduction and
// description). The content layer applies this to every view it gives at the production stage (api.ts); in the review
// stage the markers stay, as the content rules require, so a reviewer sees what is missing. The content check refuses a
// published record that holds a placeholder (integrity/placeholders.ts), so this is the safety beneath it: a placeholder
// that reached a view at the production stage all the same is never shown. Pure: the value given is never changed.
import { PLACEHOLDER } from "./constants.ts";

/** The value with every string that begins with the placeholder marker made empty, at any depth; a copy, the value untouched. */
export function withoutPlaceholders<T>(value: T): T {
  if (typeof value === "string") return (value.startsWith(PLACEHOLDER) ? "" : value) as T;
  if (Array.isArray(value)) return value.map((item: unknown) => withoutPlaceholders(item)) as T;
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withoutPlaceholders(item)])) as T;
}
