// A collection record's card in a listing (moved from RecordCollectionView, round 13 task B): the record's summary and
// card photograph, with how many products it holds and how many options, both counted from the record. What the options
// are called follows the record's category, as on its page: colours, finishes, or a kitchen's door types.
import { createElement, type ReactElement } from "react";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { doorTypes, familyOf, optionsWord, productUnits } from "@/components/floor-bath/collection/model";
import type { CollectionView } from "@/lib/content";
import { countLabel } from "./trails";

const OPTION_UNITS = {
  colours: { one: "χρώμα", other: "χρώματα" },
  finishes: { one: "φινίρισμα", other: "φινιρίσματα" },
  "door-types": { one: "τύπος πόρτας", other: "τύποι πόρτας" },
} as const;

export function recordCollectionCard(record: CollectionView, href: string, eager = true): ReactElement {
  const family = familyOf(record.category);
  const options = family.options === "door-types" ? doorTypes(record).length : record.colours.length;
  // The source's own word for the options, when the record gives one (Giant's «8 υφές»), else the family's.
  const own = optionsWord(record, family);
  const optionCount = own === optionsWord({ colours: [] }, family) ? countLabel(options, OPTION_UNITS[family.options]) : `${options} ${own.toLocaleLowerCase("el")}`;
  const facts = [...(record.products.total > 0 ? [countLabel(record.products.total, productUnits(family))] : []), ...(options > 0 ? [optionCount] : [])];
  return createElement(CollectionCard, {
    key: record.id,
    id: record.id,
    brand: record.brand.name,
    name: record.name,
    href,
    summary: record.summary,
    facts,
    colours: [],
    image: record.media.card,
    eager,
  });
}
