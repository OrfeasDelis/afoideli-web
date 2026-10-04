// The compact introduction of a page that is a configurator (Octo X, Itaca), a prototype piece (DECISIONS.md, round 7) in
// place of the title row (M-4) and the wide photograph: the back link, the manufacturer, the name as the page's h1, the
// introduction, two or three facts and the one primary action in a column of five, and the photograph beside them in seven,
// so that the variations start within the first screen. On a phone the text comes first and the photograph follows. The
// photograph names its products by role, linked, as the system's «Στη φωτογραφία» does (Figure). Tokens and system classes only.
import type { ReactElement } from "react";
import { BackLink } from "@/components/ds/BackLink";
import { Button } from "@/components/ds/Button";
import { Facts } from "@/components/ds/Facts";
import type { ShownItem } from "@/components/ds/Shown";
import type { ImageView, LinkView } from "@/components/ds/types";
import { Figure } from "@/components/site/Figure";

export interface ProductIntroProps {
  readonly backHref: string;
  readonly backLabel: string;
  /** The manufacturer, as it writes its name. */
  readonly brand: string;
  /** The page's name, its one h1. */
  readonly name: string;
  /** The introduction: at most two sentences. */
  readonly intro: string;
  readonly facts?: readonly string[];
  /** The page's one primary action. */
  readonly primary: LinkView;
  /** The photograph beside the text. */
  readonly image: ImageView;
  /** What the photograph shows, by role. */
  readonly shown?: readonly ShownItem[];
  /** The caption line, when the photograph has no «Στη φωτογραφία» rows. */
  readonly caption?: string;
}

export function ProductIntro({ backHref, backLabel, brand, name, intro, facts = [], primary, image, shown = [], caption }: ProductIntroProps): ReactElement {
  return (
    <div className="ad-cols site-intro">
      <div className="ad-span-5 site-intro__text">
        <BackLink href={backHref}>{backLabel}</BackLink>
        <div className="ad-stack">
          <p className="ad-brand-label">{brand}</p>
          <h1 className="ad-h1">{name}</h1>
          <p className="ad-body-lg">{intro}</p>
          <Facts facts={facts} />
          <div className="ad-btnrow">
            <Button variant="primary" href={primary.href}>
              {primary.label}
            </Button>
          </div>
        </div>
      </div>
      <Figure className="ad-span-7 site-intro__figure" image={image} shown={shown} caption={caption} ratio="wide" eager />
    </div>
  );
}
