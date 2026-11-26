// Small helpers for writing the system's attributes the way its templates do (step 1.7).

/** A class attribute from its parts, in order, leaving out the empty ones, as the templates join their classes. */
export function cx(...parts: readonly (string | false | null | undefined)[]): string {
  return parts.filter((part): part is string => typeof part === "string" && part !== "").join(" ");
}

/**
 * An ARIA state's value as the templates write it, "true" or "false", or no attribute when the state does not apply
 * (aria-pressed on a button that is not a toggle).
 */
export function ariaFlag(value: boolean): "true" | "false";
export function ariaFlag(value: boolean | undefined): "true" | "false" | undefined;
export function ariaFlag(value: boolean | undefined): "true" | "false" | undefined {
  if (value === undefined) return undefined;
  return value ? "true" : "false";
}
