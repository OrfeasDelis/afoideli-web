// tpl.eyebrow's argument as Eyebrow's props (step 1.7): the section tag, already in the page's language.
import * as z from "zod";
import type { EyebrowProps } from "@/components/ui/Eyebrow";

const EyebrowArgs = z.tuple([z.string()]);

/** Eyebrow's props for one call of tpl.eyebrow(text). */
export function eyebrowProps(args: readonly unknown[]): EyebrowProps {
  const [text] = EyebrowArgs.parse(args);
  return { children: text };
}
