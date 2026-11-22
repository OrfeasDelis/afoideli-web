// The integrity pass of SITE_PLAN.md 2.8, run on a content set whose files all passed their schemas. It collects
// every problem and fails once: rules 1 to 5, the placeholder rules, the redirects' rule (round 17) and the search's
// synonyms' rule (wave 8) in every stage, the review gates in every stage, and the publish gates in the production stage
// only (`npm run content:check -- --stage=production`).
import type { Stage } from "../constants.ts";
import type { Problem } from "../problems.ts";
import type { ContentSet } from "../source.ts";
import { checkFiles } from "./files.ts";
import type { PublicFiles } from "./files.ts";
import { placeholderGate, publishGates, swatchGate } from "./gates.ts";
import { checkIdentity } from "./identity.ts";
import { checkKeys } from "./keys.ts";
import { checkParity } from "./parity.ts";
import { checkPlaceholders } from "./placeholders.ts";
import { indexOf, recordsOf } from "./records.ts";
import { checkRedirects } from "./redirects.ts";
import { checkReferences } from "./references.ts";
import { checkSynonyms } from "./synonyms.ts";

export interface IntegrityOptions {
  readonly stage: Stage;
  readonly publicFiles: PublicFiles;
}

export function checkIntegrity(content: ContentSet, options: IntegrityOptions): Problem[] {
  const entries = recordsOf(content);
  const index = indexOf(content);
  return [
    ...checkIdentity(content, index),
    ...checkReferences(content, entries, index),
    ...checkKeys(content),
    ...checkFiles(entries, options.publicFiles),
    ...checkParity(entries),
    ...checkPlaceholders(entries),
    ...checkRedirects(content),
    ...checkSynonyms(content),
    ...placeholderGate(entries),
    ...swatchGate(entries),
    ...(options.stage === "production" ? publishGates(entries, index) : []),
  ];
}
