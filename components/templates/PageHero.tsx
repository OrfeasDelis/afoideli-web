// The page hero every page but Home opens with (round 13, task 4): the breadcrumb, then the title in the design's three-part
// grid (kicker, large h1, short deck; .page-hero in floor-bath.css), or in its two other arrangements: "split" (Material
// Category and Collection Archive: kicker and h1 on the left, the deck on the right) and "stack" (Contact: kicker, h1, deck
// one under the other). The h1 is the page's one h1. Every ancestor is a link, the current page is text (Breadcrumb); a page
// with no trail (Not found) shows none.
import type { ReactElement, ReactNode } from "react";
import { Breadcrumb } from "@/components/shell/Breadcrumb";
import type { NavLink } from "@/components/site/types";

export type Trail = readonly Pick<NavLink, "href" | "label">[];

export interface PageHeroProps {
  /** The ancestors, nearest the root first; none leaves the breadcrumb out. */
  readonly trail?: Trail;
  /** The current page's name in the breadcrumb; defaults to the title. */
  readonly current?: string;
  /** The small line over the title: a label or a real count, never a claim. */
  readonly kicker?: string;
  readonly title: string;
  readonly deck?: string;
  readonly variant?: "grid" | "split" | "stack";
  /** The title's step: the design's page step, or its smaller display step for the catalogue pages. */
  readonly size?: "page" | "display";
  /** Links or buttons after the deck. */
  readonly children?: ReactNode;
}

const SECTION_CLASS = { grid: "page-hero fb-page-hero", split: "fb-page-hero fb-page-hero--split", stack: "contact-intro fb-page-hero fb-page-hero--stack" } as const;
const GRID_CLASS = { grid: "page-hero-grid fb-page-hero__grid", split: "fb-page-hero__split", stack: "fb-page-hero__stack" } as const;

export function PageHero({ trail, current, kicker, title, deck, variant = "grid", size = "page", children }: PageHeroProps): ReactElement {
  const titleBlock = (
    <>
      {kicker === undefined ? null : <p className="kicker">{kicker}</p>}
      <h1>{title}</h1>
    </>
  );
  const deckBlock =
    deck === undefined && children === undefined ? null : (
      <div className="fb-page-hero__deck">
        {deck === undefined ? null : <p>{deck}</p>}
        {children}
      </div>
    );
  const classes = [SECTION_CLASS[variant], size === "display" ? "fb-page-hero--display" : "", kicker === undefined && variant === "grid" ? "fb-page-hero--no-kicker" : ""].filter(Boolean).join(" ");
  return (
    <section className={classes}>
      <div className="shell">
        {trail === undefined ? null : <Breadcrumb items={trail} current={current ?? title} />}
        <div className={GRID_CLASS[variant]}>
          {variant === "split" ? <div>{titleBlock}</div> : titleBlock}
          {deckBlock}
        </div>
      </div>
    </section>
  );
}
