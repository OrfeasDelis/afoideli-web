// GET /schema: what an agent needs to prepare valid uploads (docs/agent-api.md). The accepted content paths, the JSON
// Schema of every record type, emitted from the site's own Zod schemas (lib/content/schemas; zod 4's toJSONSchema), the
// media rules and the limits. What each field means, and which page section it feeds, is scraping/README.md's to say.
// The schemas check one file each; what spans files (references, images that must exist, placeholders, the gates of the
// stage) is the integrity pass's, which POST /changesets/<id>/validate runs.
import { z } from "zod";
import { ENTITY_FOLDERS, ENTITY_TYPES, PAGE_KEYS } from "../content/constants.ts";
import {
  AboutPageSchema,
  BrandSchema,
  CategoriesSchema,
  CollectionSchema,
  ContactPageSchema,
  CONTENT_FILE_FORMS,
  HomePageSchema,
  MoodboardStorySchema,
  PageBaseSchema,
  PrivacyPageSchema,
  ProductSchema,
  RedirectsSchema,
  ShowroomSchema,
  SiteNavigationSchema,
  SiteSettingsSchema,
  SynonymsSchema,
} from "../content/schemas/index.ts";
import { REQUIRED_FILES, SITE_FILES } from "../content/sources/load.ts";
import * as limits from "./limits.ts";
import { MEDIA_EXTENSIONS, MEDIA_TYPES } from "./paths.ts";

const RECORD_SCHEMAS: Readonly<Record<string, z.ZodType>> = {
  brand: BrandSchema,
  collection: CollectionSchema,
  product: ProductSchema,
  showroom: ShowroomSchema,
  story: MoodboardStorySchema,
  "page:home": HomePageSchema,
  "page:about": AboutPageSchema,
  "page:contact": ContactPageSchema,
  "page:privacy": PrivacyPageSchema,
  "page:index": PageBaseSchema,
  settings: SiteSettingsSchema,
  navigation: SiteNavigationSchema,
  redirects: RedirectsSchema,
  /** The search's synonyms (round 17, wave 8, BR-03): content/site/synonyms.json, optional, which the owner edits. */
  synonyms: SynonymsSchema,
  categories: CategoriesSchema,
};

const PAGE_RECORD: Readonly<Record<string, string>> = { home: "page:home", about: "page:about", contact: "page:contact", privacy: "page:privacy" };

function fileRecords(): Record<string, string> {
  return {
    "site/settings.json": "settings",
    "site/navigation.json": "navigation",
    "site/redirects.json": "redirects",
    "site/synonyms.json": "synonyms",
    "taxonomy/categories.json": "categories",
    ...Object.fromEntries(PAGE_KEYS.map((key) => [`pages/${key}.json`, PAGE_RECORD[key] ?? "page:index"])),
    ...Object.fromEntries(ENTITY_TYPES.map((type) => [`${ENTITY_FOLDERS[type]}/<id>.json`, type])),
  };
}

function build(): Readonly<Record<string, unknown>> {
  return {
    contentPaths: {
      forms: CONTENT_FILE_FORMS,
      names: "the <id> is lowercase letters and digits in hyphen-separated groups, at most 64 characters, and equals the record's own id",
      required: SITE_FILES,
      neverDeleted: REQUIRED_FILES,
      pageRecords: "pages/<key>.json is optional: content/ holds none today, every page being built from the other records; once one is written, the API never deletes it",
      status: 'a record\'s status is "review" (shown in the review stage only) or "published" (also at the production stage, where the publish gates check it); "placeholder" is refused: content/ holds no placeholder record',
      recordOf: fileRecords(),
    },
    records: Object.fromEntries(Object.entries(RECORD_SCHEMAS).map(([name, schema]) => [name, z.toJSONSchema(schema, { io: "input", unrepresentable: "any" })])),
    media: {
      path: "media/<brand>/<collection or product>/<name>.<extension>, each segment lowercase letters and digits in hyphen-separated groups",
      address: "a record names an uploaded file by /media/<brand>/<collection or product>/<name>.<extension>",
      types: Object.fromEntries(Object.entries(MEDIA_EXTENSIONS).map(([extension, format]) => [extension, MEDIA_TYPES[format]])),
      maxImageBytes: limits.MAX_IMAGE_BYTES,
      maxPdfBytes: limits.MAX_PDF_BYTES,
      maxImageSide: limits.MAX_IMAGE_SIDE,
      maxImagePixels: limits.MAX_IMAGE_PIXELS,
      rules: [
        "the body is the file's bytes, sent with the Content-Type its extension names",
        "the bytes must be the format the extension names, whole: an SVG, an HTML page or any other file is refused whatever its name",
        "a photograph's width and height in a record are its pixel size; a download's sizeBytes is its size in bytes",
        "a photograph is stored as it is shown: one that carries an EXIF orientation other than 1 is refused",
        "a file public/ already holds is never replaced: upload a new name and point the records at it",
      ],
    },
    limits: {
      maxJsonBodyBytes: limits.MAX_JSON_BODY_BYTES,
      maxOperations: limits.MAX_OPERATIONS,
      maxChangesetBytes: limits.MAX_CHANGESET_BYTES,
      maxOpenChangesets: limits.MAX_OPEN_CHANGESETS,
      maxNoteLength: limits.MAX_NOTE_LENGTH,
      maxReasonLength: limits.MAX_REASON_LENGTH,
      requestsPerKey: limits.REQUESTS_PER_KEY,
      requestsPerAddress: limits.REQUESTS_PER_ADDRESS,
      uploadsPerKey: limits.UPLOADS_PER_KEY,
      uploadsPerAddress: limits.UPLOADS_PER_ADDRESS,
      heavyRequestsPerKey: limits.HEAVY_REQUESTS_PER_KEY,
    },
    fieldGuide: "scraping/README.md, 'What the collection page shows from a record', says which record field feeds which page section",
  };
}

let cached: Readonly<Record<string, unknown>> | null = null;

/** The schema document, built once per process. */
export function apiSchema(): Readonly<Record<string, unknown>> {
  cached ??= build();
  return cached;
}
