// The original design package's token values (design-system/vendor/tokens.json), for tests that check a component's
// number against the token it stands for: a logo width, a spacing a site class carries. tokens.json lists each
// family's tokens as { name, value, usage }.
import tokens from "../../design-system/vendor/tokens.json";

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null;
}

/** A token's value as tokens.json gives it ("12px"), from whichever family lists it; throws when none does. */
export function tokenValue(name: string): string {
  const families: readonly unknown[] = Object.values(tokens);
  const found = families
    .flatMap((family): readonly unknown[] => (isRecord(family) && Array.isArray(family.tokens) ? family.tokens : []))
    .find((token) => isRecord(token) && token.name === name);
  if (!isRecord(found) || typeof found.value !== "string") throw new Error(`tokens.json has no token ${name}`);
  return found.value;
}
