// tpl.swatch's and tpl.swatchGroup's arguments as Swatch's and SwatchGroup's props (step 1.9). The templates take the
// system's Option or Colour (components/index.d.ts): an id, a Localized name, a material image's address or null, and,
// for an Option, a status and a Localized note. The ports take each option as a view gives it: in the page's language,
// its material image as an ImageView (image.ts). The group's options are its legend, the chosen option (checked), the
// chip size and how many options show before «Εμφάνιση όλων (n)»; its name option only feeds bundle.js's
// data-ad-swatches hook and is not read. The site's documented differences from the group's markup are in
// site-markup.ts (withRestAsContents, withTabStopOnFirstAvailable).
import * as z from "zod";
import type { SwatchGroupFields, SwatchOption, SwatchProps } from "@/components/ds/Swatch";
import { localize } from "../component-parity.ts";
import { demoImage } from "./image.ts";
import { Lang, Localized, PreviewState } from "./schemas.ts";

/** The system's Option, or a Colour, which has neither status nor note (components/index.d.ts). */
export const DemoOption = z.object({
  id: z.string(),
  name: Localized,
  swatch: z.string().nullable().optional(),
  status: z.enum(["documented", "unavailable", "unknown"]).optional(),
  note: Localized.optional(),
});
export type DemoOption = z.infer<typeof DemoOption>;

const SwatchSize = z.enum(["sm", "lg"]);

const SwatchOptions = z.strictObject({
  lang: Lang.optional(),
  size: SwatchSize.optional(),
  checked: z.boolean().optional(),
  state: PreviewState.optional(),
});

const GroupOptions = z.strictObject({
  lang: Lang.optional(),
  legend: z.string().optional(),
  size: SwatchSize.optional(),
  checked: z.string().optional(),
  max: z.number().optional(),
  name: z.string().optional(),
});

const SwatchArgs = z.tuple([DemoOption, SwatchOptions]);
const GroupArgs = z.tuple([z.array(DemoOption), GroupOptions]);

/** One option as a view gives it, in lang: the name and note resolved as L() resolves them, the image as a view. */
export function swatchOption(option: DemoOption, lang: Lang): SwatchOption {
  const note = localize(option.note, lang);
  return {
    value: option.id,
    name: localize(option.name, lang),
    swatch: option.swatch ? demoImage(option.swatch, "") : null,
    ...(option.status ? { status: option.status } : {}),
    ...(note ? { note } : {}),
  };
}

/** Swatch's props for one call of tpl.swatch(option, options); the template's language defaults to Greek. */
export function swatchProps(args: readonly unknown[]): SwatchProps {
  const [option, { lang = "el", size, checked, state }] = SwatchArgs.parse(args);
  return { option: swatchOption(option, lang), size, checked, state };
}

/**
 * SwatchGroup's props for one call of tpl.swatchGroup(list, options). The template shows every option unless it is
 * given a maximum, so the props give the whole list as the maximum then: the port's own rule for long groups
 * (Swatch README, more than eight) is proven against the template with max 8 in Swatch.test.tsx. The chosen option is
 * the template's checked; left out, the port chooses as the template does unless the first option is unavailable.
 */
export function swatchGroupProps(args: readonly unknown[]): SwatchGroupFields {
  const [list, { lang = "el", legend, size, checked, max }] = GroupArgs.parse(args);
  return {
    legend,
    options: list.map((option) => swatchOption(option, lang)),
    size,
    max: max || list.length || undefined,
    defaultValue: checked,
  };
}
