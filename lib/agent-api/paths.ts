// What a changeset may touch, by path (docs/agent-api.md). A content path is one of the forms classifyFile accepts
// (lib/content/schemas/index.ts), its name in slug form as integrity rule 1 requires of every id. A media path is
// media/<brand>/<collection or product>/<name>.<extension>, every segment in slug form, the extension one of jpg, jpeg,
// png, webp, avif (photographs) and pdf (documents): no SVG, no HTML, nothing else. Paths are taken as written, never
// decoded, so no escape can become a "..", a "/" or a "\" after the check; a name Windows keeps for a device (con, nul,
// com1…) is refused, since a file so named would be the device. The store checks every path again against its root.
import { randomBytes } from "node:crypto";
import { SLUG_MAX_LENGTH, SLUG_PATTERN } from "../content/constants.ts";
import { classifyFile } from "../content/schemas/index.ts";
import type { FileKind } from "../content/schemas/index.ts";

export type MediaFormat = "jpeg" | "png" | "webp" | "avif" | "pdf";
export type MediaKind = "image" | "document";

/** Each accepted extension and the format the file's bytes must have. */
export const MEDIA_EXTENSIONS: Readonly<Record<string, MediaFormat>> = {
  jpg: "jpeg",
  jpeg: "jpeg",
  png: "png",
  webp: "webp",
  avif: "avif",
  pdf: "pdf",
};

/** The Content-Type an upload of each format is sent with, and public/ serves it with. */
export const MEDIA_TYPES: Readonly<Record<MediaFormat, string>> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  pdf: "application/pdf",
};

export interface ContentPath {
  /** Content-relative, as content/ holds it: "collections/kronos-kore.json". */
  readonly path: string;
  readonly kind: FileKind;
}

export interface MediaPath {
  /** Relative to public/: "media/kronos/kronos-kore/kore-p4-1.webp". */
  readonly path: string;
  /** The address records name it by: "/media/kronos/kronos-kore/kore-p4-1.webp". */
  readonly publicPath: string;
  readonly format: MediaFormat;
  readonly kind: MediaKind;
  readonly type: string;
}

export type PathCheck<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly reason: string };

const CONTENT_FORM =
  "a content path is site/settings.json, site/navigation.json, site/redirects.json, taxonomy/categories.json, " +
  "pages/<page key>.json or <brands|collections|products|showrooms|moodboard>/<id>.json, the id in lowercase letters " +
  "and digits in hyphen-separated groups, at most 64 characters";
const MEDIA_FORM =
  "a media path is media/<brand>/<collection or product>/<name>.<jpg|jpeg|png|webp|avif|pdf>, each segment in " +
  "lowercase letters and digits in hyphen-separated groups, at most 64 characters";

const CONTENT_SHAPE = /^[a-z]+\/[a-z0-9-]+\.json$/u;
/** Names Windows keeps for devices, whatever the extension. */
const DEVICE_NAME = /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])$/u;

/** A segment in slug form, at most 64 characters, and no device name. */
function isName(segment: string): boolean {
  return SLUG_PATTERN.test(segment) && segment.length <= SLUG_MAX_LENGTH && !DEVICE_NAME.test(segment);
}

function refused<T>(reason: string): PathCheck<T> {
  return { ok: false, reason };
}

export function checkContentPath(path: string): PathCheck<ContentPath> {
  if (!CONTENT_SHAPE.test(path)) return refused(CONTENT_FORM);
  const name = path.slice(path.indexOf("/") + 1, -".json".length);
  if (!isName(name)) return refused(CONTENT_FORM);
  const kind = classifyFile(path);
  return kind === null ? refused(CONTENT_FORM) : { ok: true, value: { path, kind } };
}

export function checkMediaPath(path: string): PathCheck<MediaPath> {
  const segments = path.split("/");
  if (segments.length !== 4 || segments[0] !== "media") return refused(MEDIA_FORM);
  const [, brand = "", item = "", file = ""] = segments;
  const dot = file.indexOf(".");
  const name = file.slice(0, dot);
  const extension = file.slice(dot + 1);
  if (dot < 1 || ![brand, item, name].every(isName) || !Object.hasOwn(MEDIA_EXTENSIONS, extension)) return refused(MEDIA_FORM);
  const format = MEDIA_EXTENSIONS[extension] as MediaFormat;
  return {
    ok: true,
    value: { path, publicPath: `/${path}`, format, kind: format === "pdf" ? "document" : "image", type: MEDIA_TYPES[format] },
  };
}

// ---------------------------------------------------------------- ids

const ID_BYTES = 12;
const CHANGESET_ID = /^cs-[0-9a-f]{24}$/u;
const PUBLISH_ID = /^pub-[0-9a-f]{24}$/u;

/** A new changeset's id: "cs-" and twelve random bytes in hexadecimal. Any other form is refused wherever an id is read. */
export function newChangesetId(): string {
  return `cs-${randomBytes(ID_BYTES).toString("hex")}`;
}

/** A new publish's id (a publish, a revert or a restore): "pub-" and twelve random bytes in hexadecimal. */
export function newPublishId(): string {
  return `pub-${randomBytes(ID_BYTES).toString("hex")}`;
}

export function isChangesetId(value: string): boolean {
  return CHANGESET_ID.test(value);
}

export function isPublishId(value: string): boolean {
  return PUBLISH_ID.test(value);
}
