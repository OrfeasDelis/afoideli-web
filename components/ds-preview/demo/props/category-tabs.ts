// tpl.tabs's arguments as CategoryTabs' props (step 1.7). The template takes the tabs, the current tab's id and an
// optional name for the list; it links every tab to "#" and drops the asterisk the demo writes after a proposed label.
// The component takes each tab's final address and its label as the site stores it, without the marker (a category's
// `proposed` flag, SITE_PLAN.md 2.7 item 15). Options are read with z.strictObject.
import * as z from "zod";
import type { CategoryTab, CategoryTabsProps } from "@/components/ui/CategoryTabs";

const TabsArgs = z.tuple([
  z.array(z.object({ id: z.string(), label: z.string() })),
  z.string(),
  z.strictObject({ label: z.string().optional() }).optional(),
]);

/** A demo label as the site stores it: without the asterisk that marks a proposed label (bundle.js, clean()). */
const withoutMarker = (label: string): string => label.replace(/\*$/, "");

/** The tabs of one call of tpl.tabs, each linked to `href(id)`; "#" as the template links them. */
export function categoryTabsProps(args: readonly unknown[], href: (id: string) => string = () => "#"): CategoryTabsProps {
  const [items, current, options] = TabsArgs.parse(args);
  const tabs: readonly CategoryTab[] = items.map((item) => ({ id: item.id, label: withoutMarker(item.label), href: href(item.id) }));
  return { items: tabs, current, label: options?.label };
}
