// What the address Contact is opened at presets in its form (SITE_PLAN.md 1.3; lib/content/routes.ts, contactPath): the
// request type (?type=), the showroom (?showroom=, a showroom's booking link) and the category the request is about
// (?category=, Home's entries for the categories that hold nothing yet, D-07). Each value is taken only when it is one the
// site offers: a request type of the form, a showroom of content, a category of the category list (enquiry-category.ts);
// anything else, or a value given twice, is ignored, and the form starts as it does without it.
import { isEnquiryType } from "@/components/ds/EnquiryForm/types";
import type { Locale } from "@/lib/content/constants";
import type { ContactPreset } from "./ContactView";
import { enquiryCategory } from "./enquiry-category";

/** A page's query as Next.js gives it. */
export type PageQuery = Readonly<Record<string, string | readonly string[] | undefined>>;

function one(query: PageQuery, key: string): string | undefined {
  const value = query[key];
  return typeof value === "string" ? value : undefined;
}

export function contactPreset(query: PageQuery, showrooms: readonly string[], locale: Locale): ContactPreset {
  const type = one(query, "type");
  const showroom = one(query, "showroom");
  const categoryId = one(query, "category");
  const category = categoryId === undefined ? null : enquiryCategory(categoryId, locale);
  return {
    ...(type !== undefined && isEnquiryType(type) ? { type } : {}),
    ...(showroom !== undefined && showrooms.includes(showroom) ? { showroom } : {}),
    ...(category === null ? {} : { category }),
  };
}
