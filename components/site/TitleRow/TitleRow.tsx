// M-4, the title row (SITE_PLAN.md 3.5; deviation 1 in 3.8), on Collection, Product, Brand and Showroom: .ad-cols in
// three cells, bottom-aligned. On three columns, the label line and one caption line: the manufacturer in
// .ad-brand-label on Collection and Product, with no lead rule; the page type's word in .ad-eyebrow on Brand and
// Showroom; the caption is the collection on Product and the legal name on Brand. On five columns, the page's name,
// its one h1: .ad-display on Collection and Product, .ad-h1 on Brand and Showroom; a long name wraps inside its cell, as
// a card's name does. On four, the introduction in .ad-body-lg, an optional facts line and the actions: on Product the
// primary is the large one InfoPanel gives a model's main action and the visit is secondary; on Collection the primary
// is the default size and the save is the system's secondary save button with its label swap; Brand and Showroom have
// the primary alone. Below 1024px the cells stack, space-4 apart.
import type { ReactElement } from "react";
import type { SavedItem } from "@/components/ds/behaviour";
import { Button } from "@/components/ds/Button";
import { Facts } from "@/components/ds/Facts";
import { SaveToggle } from "@/components/ds/SaveButton";
import type { LinkView } from "@/components/ds/types";

/** The page the row opens, which decides its label line, its name's style and its primary's size. */
export type TitleRowPage = "collection" | "product" | "brand" | "showroom";

export interface TitleRowProps {
  readonly page: TitleRowPage;
  /** The manufacturer (Collection, Product) or the page type's word (Brand, Showroom), in the page's language. */
  readonly label: string;
  /** The one caption line under the label: the collection on Product, the legal name on Brand. */
  readonly caption?: string;
  /** The page's name, as the manufacturer or the record writes it. */
  readonly name: string;
  /** The introduction or summary, at most two sentences. */
  readonly intro: string;
  /** Two or three facts from the source (Collection). */
  readonly facts?: readonly string[];
  /** The view's one primary action. */
  readonly primary: LinkView;
  /** A secondary action (Product: «Ραντεβού σε showroom»). */
  readonly secondary?: LinkView;
  /** What the save button saves (Collection). */
  readonly save?: SavedItem;
}

/** Collection and Product name the manufacturer and set the name large; Brand and Showroom name the page type. */
const CATALOGUE: ReadonlySet<TitleRowPage> = new Set(["collection", "product"]);

export function TitleRow({ page, label, caption, name, intro, facts = [], primary, secondary, save }: TitleRowProps): ReactElement {
  const catalogue = CATALOGUE.has(page);
  return (
    <div className="ad-cols site-titlerow">
      <div className="ad-span-3">
        <p className={catalogue ? "ad-brand-label" : "ad-eyebrow"}>{label}</p>
        {caption ? <p className="ad-caption">{caption}</p> : null}
      </div>
      <div className="ad-span-5">
        <h1 className={`${catalogue ? "ad-display" : "ad-h1"} site-titlerow__name`}>{name}</h1>
      </div>
      <div className="ad-span-4 ad-stack">
        <p className="ad-body-lg">{intro}</p>
        <Facts facts={facts} />
        <div className="ad-btnrow">
          <Button variant="primary" size={page === "product" ? "lg" : undefined} href={primary.href}>
            {primary.label}
          </Button>
          {secondary ? (
            <Button variant="secondary" href={secondary.href}>
              {secondary.label}
            </Button>
          ) : null}
          {save ? <SaveToggle variant="secondary" item={save} /> : null}
        </div>
      </div>
    </div>
  );
}
