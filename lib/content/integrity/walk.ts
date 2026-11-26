// Generic traversal of a validated record: every value, its path and its parent. The rules find what they check by
// shape (an object with exactly el and en strings is a Localized, one with exactly type and id is an EntityRef),
// which the strict schemas make unambiguous; no rule has to list every field that can hold one.
import { ENTITY_TYPES, PAGE_KEYS } from "../constants.ts";
import type { EntityType, PageKey } from "../constants.ts";
import type { PathSegment } from "../problems.ts";

export interface Node {
  readonly path: readonly PathSegment[];
  readonly value: unknown;
  readonly parent: unknown;
}

type Plain = Readonly<Record<string, unknown>>;

export function isObject(value: unknown): value is Plain {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Every value inside `value`, depth first, the root included. */
export function* walk(value: unknown, path: readonly PathSegment[] = [], parent: unknown = undefined): Generator<Node> {
  yield { path, value, parent };
  if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) yield* walk(item, [...path, index], value);
  } else if (isObject(value)) {
    for (const [key, child] of Object.entries(value)) yield* walk(child, [...path, key], value);
  }
}

function hasExactKeys(value: Plain, keys: readonly string[]): boolean {
  const own = Object.keys(value);
  return own.length === keys.length && keys.every((key) => key in value);
}

function hasKeys(value: Plain, keys: readonly string[]): boolean {
  return keys.every((key) => key in value);
}

export function isLocalized(value: unknown): value is { readonly el: string; readonly en: string } {
  return isObject(value) && hasExactKeys(value, ["el", "en"]) && typeof value.el === "string" && typeof value.en === "string";
}

function isStringList(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

/**
 * Lines stored by language, as Showroom.address in the original design package: exactly el and en, each a list of
 * strings.
 */
export function isLocalizedLines(value: unknown): value is { readonly el: readonly string[]; readonly en: readonly string[] } {
  return isObject(value) && hasExactKeys(value, ["el", "en"]) && isStringList(value.el) && isStringList(value.en);
}

export function isEntityRef(value: unknown): value is { readonly type: EntityType; readonly id: string } {
  return (
    isObject(value) &&
    hasExactKeys(value, ["type", "id"]) &&
    (ENTITY_TYPES as readonly unknown[]).includes(value.type) &&
    typeof value.id === "string"
  );
}

export function isPageTarget(value: unknown): value is { readonly page: PageKey } {
  return isObject(value) && hasExactKeys(value, ["page"]) && (PAGE_KEYS as readonly unknown[]).includes(value.page);
}

export function isImageRef(value: unknown): value is {
  readonly src: string | null;
  readonly width: number | null;
  readonly height: number | null;
  readonly rights: string;
} {
  return isObject(value) && hasKeys(value, ["src", "width", "height", "alt", "rights"]);
}

export function isMaterialImage(value: unknown): value is { readonly src: string | null; readonly swatch: string | null } {
  return isObject(value) && hasExactKeys(value, ["src", "swatch"]);
}

export function isOption(value: unknown): value is { readonly id: string; readonly swatch: string | null } {
  return isObject(value) && hasKeys(value, ["id", "name", "swatch", "status"]);
}

export function isDownload(value: unknown): value is {
  readonly status: string;
  readonly file: string | null;
  readonly sizeBytes: number | null;
} {
  return isObject(value) && hasKeys(value, ["label", "type", "sizeBytes", "languages", "source", "status", "file"]);
}

export function isFormatRow(value: unknown): value is {
  readonly thickness: number | null;
  readonly codes: Readonly<Record<string, string | null>>;
} {
  return isObject(value) && hasKeys(value, ["format", "thickness", "codes"]);
}

export function isTechRow(value: unknown): value is { readonly norm: string | null; readonly values: readonly unknown[] } {
  return isObject(value) && hasKeys(value, ["label", "norm", "values"]);
}

export function isSpecRow(value: unknown): value is { readonly value: unknown } {
  return isObject(value) && hasExactKeys(value, ["label", "value"]);
}

export function isAction(value: unknown): value is { readonly showroom?: string } {
  return isObject(value) && hasKeys(value, ["label", "target"]);
}
