// The photograph credits page (/credits, round 11 task 4, round 12 task 3): the sources of the seven category photographs from
// the manufacturers' sites (public/categories/credits.json: brand, collection, source page), and one sentence on the supplier
// photographs, which are review material until their publication rights are confirmed (CLAUDE.md 3); that sentence now covers
// these seven too. Every value is a field of credits.json. Only the system's classes and layout: the three-across collection grid.
import type { ReactElement } from "react";
import { Media, SIZES_CARD_THREE } from "@/components/ds/Media";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SiteMain, SiteSectionHead } from "@/components/site/Rhythm";
import { HOME_TRAIL } from "./trails";
import { photoSources, type PhotoSource } from "./categories";

const INTRO = "Φωτογραφίες συλλογών από τους ιστότοπους των κατασκευαστών, για τις κατηγορίες χωρίς καταχωρισμένα προϊόντα.";
const SUPPLIER_TITLE = "Φωτογραφίες προϊόντων";
const SUPPLIER_SENTENCE = "Οι φωτογραφίες των προϊόντων και των συλλογών είναι των κατασκευαστών τους και εμφανίζονται για αξιολόγηση· τα δικαιώματα δημοσίευσης δεν έχουν επιβεβαιωθεί.";

/** An external link, opened as the category pages' own credit link opens. */
function External({ href, children }: { readonly href: string; readonly children: string }): ReactElement {
  return (
    <a href={href} target="_blank" rel="noopener">
      {children}
    </a>
  );
}

function CreditEntry({ source, eager }: { readonly source: PhotoSource; readonly eager: boolean }): ReactElement {
  return (
    <figure id={source.id}>
      <Media image={source.image} ratio="3x2" sizes={SIZES_CARD_THREE} eager={eager} />
      <figcaption className="ad-figcaption">
        <p className="ad-caption">
          <a href={source.href}>{source.label}</a>
        </p>
        <p className="ad-caption">{`${source.brand} · ${source.collection}`}</p>
        <p className="ad-caption">
          <External href={source.sourceUrl}>Πηγή</External>
        </p>
      </figcaption>
    </figure>
  );
}

export function CreditsView(): ReactElement {
  const sources = photoSources();
  return (
    <SiteMain>
      <PageHero trail={HOME_TRAIL} kicker={`${sources.length} φωτογραφίες`} title="Πηγές φωτογραφιών" deck={INTRO} />
      <div className="ad-wrap">
        <div className="ad-grid ad-grid--collections">
          {sources.map((source, index) => (
            <CreditEntry key={source.id} source={source} eager={index < 3} />
          ))}
        </div>
      </div>
      <section className="ad-wrap" aria-labelledby="credits-suppliers">
        <SiteSectionHead eyebrow="Δικαιώματα" title={SUPPLIER_TITLE} titleId="credits-suppliers">
          <p className="ad-body ad-muted ad-measure">{SUPPLIER_SENTENCE}</p>
        </SiteSectionHead>
      </section>
    </SiteMain>
  );
}
