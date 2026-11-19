// SITE_PLAN.md 2.6 and 2.9: `Site` is stored in two files (site/settings.json holds every key but `navigation`,
// site/navigation.json holds `navigation`), beside the redirects (validated, unused in this iteration) and the
// design system's categories (taxonomy/categories.json).
import { z } from "zod";
import { STATUSES } from "../constants.ts";
import { HttpUrl, ImageRef, LocalId, Localized, NavItem, NonEmpty, Source } from "./shared.ts";

export const SiteSettingsSchema = z.strictObject({
  status: z.enum(STATUSES),
  sources: z.array(Source),
  company: z.strictObject({
    name: Localized,
    since: z.number().int().positive().nullable(),
    email: z.email({ error: "must be an email address" }),
    web: NonEmpty,
    vat: z.string().nullable(),
    gemi: z.string().nullable(),
  }),
  footer: z.strictObject({ line: Localized, social: z.array(z.strictObject({ label: NonEmpty, url: HttpUrl })) }),
  assist: z.strictObject({ title: Localized, body: Localized }),
  seo: z.strictObject({ titleTemplate: Localized, description: Localized, image: ImageRef.nullable() }),
});

export const SiteNavigationSchema = z.strictObject({
  header: z.array(NavItem),
  footer: z.array(z.strictObject({ title: Localized, items: z.array(NavItem) })),
});

/**
 * A path on this site: one leading slash and not two, no backslash, whitespace or control character. A URL parser reads
 * "//host", "/\host" and "/<tab>/host" as another host, so a redirect to any of them would leave the site.
 */
const SitePath = z.string().regex(/^\/(?![/\\])[^\s\\\p{Cc}]*$/u, { error: "must be a path on this site, beginning with one / and holding no \\ or space" });

export const RedirectSchema = z.strictObject({ from: SitePath, to: SitePath });
export const RedirectsSchema = z.array(RedirectSchema);

/** The system's category with `label` and `proposed` in place of el, en and the asterisk (SITE_PLAN.md 2.7, item 15). */
export const CategorySchema = z.strictObject({
  id: LocalId,
  label: Localized,
  proposed: z.boolean().optional(),
  subs: z.array(z.strictObject({ id: LocalId, label: Localized, proposed: z.boolean().optional() })),
});
export const CategoriesSchema = z.array(CategorySchema);
