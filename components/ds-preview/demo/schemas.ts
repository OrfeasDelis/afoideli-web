// The shapes of the package's template arguments that the props adapters share, as Zod schemas: an adapter parses a
// template's unknown arguments with them and fails, naming the field, when a fixture gives anything else. Records are
// read with z.object, which keeps only the fields a template reads; options with z.strictObject, so that an option the
// site's component does not take fails instead of passing unnoticed. A Localized value or a paired list holds Greek and
// English and nothing else, so it is strict too.
import * as z from "zod";

/** The two languages a template renders in (its lang option or argument). */
export const Lang = z.enum(["el", "en"]);
export type Lang = z.infer<typeof Lang>;

/** A template's options that hold the language alone: { lang }. */
export const LangOption = z.strictObject({ lang: Lang });

/** The preview-only state classes a template's state option writes (components/ui/types.ts, PreviewState). */
export const PreviewState = z.enum(["is-hover", "is-focus"]);

/** The package's Localized (design-system/vendor/components/index.d.ts): one string for both, or Greek and English. */
export const Localized = z.union([z.string(), z.strictObject({ el: z.string().optional(), en: z.string().optional() })]);

/** A list in each language, as the package pairs card facts, addresses and a programme's appliances. */
export const LocalizedList = z.strictObject({ el: z.array(z.string()), en: z.array(z.string()).optional() });

/** The package's Image (design-system/vendor/components/index.d.ts), as the templates read it: address and alt text. */
export const SystemImage = z.object({ src: z.string(), alt: Localized });
