// The shapes of the system's template arguments that the props adapters share (step 1.7), as Zod schemas: an adapter
// parses a template's unknown arguments with them and fails, naming the field, when a fixture gives anything else.
// Records are read with z.object, which keeps only the fields a template reads; options with z.strictObject, so that
// an option the port does not take fails instead of passing unnoticed. A Localized value or a paired list holds Greek
// and English and nothing else, so it is strict too.
import * as z from "zod";

/** The two languages a template renders in (its lang option or argument). */
export const Lang = z.enum(["el", "en"]);
export type Lang = z.infer<typeof Lang>;

/** A template's options that hold the language alone: { lang }. */
export const LangOption = z.strictObject({ lang: Lang });

/** The preview-only state classes a template's state option writes (components/ds/types.ts, PreviewState). */
export const PreviewState = z.enum(["is-hover", "is-focus"]);

/** The system's Localized (components/index.d.ts): one string for both languages, or Greek and English. */
export const Localized = z.union([z.string(), z.strictObject({ el: z.string().optional(), en: z.string().optional() })]);

/** A list in each language, as the system pairs card facts, addresses and a programme's appliances. */
export const LocalizedList = z.strictObject({ el: z.array(z.string()), en: z.array(z.string()).optional() });

/** The system's Image (components/index.d.ts), as far as the templates read it: its address and its alt text. */
export const SystemImage = z.object({ src: z.string(), alt: Localized });
