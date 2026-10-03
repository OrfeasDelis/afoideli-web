// tpl.scope's arguments as SetScope's props (step 1.7): the three groups of the system's SetScope, each item in the
// page's language as L() reads it (an item written in Greek only reads in Greek on English pages, as the preview's
// labelled faucet template does).
import * as z from "zod";
import type { SetScopeProps } from "@/components/ds/SetScope";
import { localize } from "../component-parity.ts";
import { LangOption } from "./schemas.ts";

/** The system's ScopeItem (components/index.d.ts): Greek, and English when given. */
const ScopeItem = z.strictObject({ el: z.string(), en: z.string().optional() });

const ScopeArgs = z.tuple([
  z.strictObject({ included: z.array(ScopeItem), separate: z.array(ScopeItem), shown: z.array(ScopeItem) }),
  LangOption,
]);

/** SetScope's props for one call of tpl.scope(scope, { lang }). */
export function scopeProps(args: readonly unknown[]): SetScopeProps {
  const [scope, { lang }] = ScopeArgs.parse(args);
  const resolve = (items: readonly z.infer<typeof ScopeItem>[]): readonly string[] => items.map((item) => localize(item, lang));
  return { included: resolve(scope.included), separate: resolve(scope.separate), shown: resolve(scope.shown) };
}
