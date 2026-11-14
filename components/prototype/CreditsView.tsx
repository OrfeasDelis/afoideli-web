// The photograph credits page (/credits, round 11, task 4): the sources of the seven freely licensed category photographs
// (public/categories/credits.json: title, creator, licence, licence page, source page), which the CC BY and CC BY-SA licences
// ask to be given before the site is published (DECISIONS.md round 7), and one sentence on the supplier photographs, which are
// review material until their publication rights are confirmed (CLAUDE.md 3). Every value is a field of credits.json; a creator
// the record does not name is left out, never guessed. Only the system's classes and layout: the three-across collection grid.
import type { ReactElement } from "react";
import { Media, SIZES_CARD_THREE } from "@/components/ds/Media";
import { PageIntro, SiteMain, SiteSectionHead } from "@/components/site/Rhythm";
import { photoSources, type PhotoSource } from "./categories";

const INTRO = "Φωτογραφίες ελεύθερης άδειας που εμφανίζονται στις κατηγορίες χωρίς καταχωρισμένα προϊόντα.";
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
        <p className="ad-caption">
          <span lang="en">{source.title}</span>
        </p>
        {source.creator === "" ? null : <p className="ad-caption">{`Δημιουργός: ${source.creator}`}</p>}
        <p className="ad-caption">
          {source.licenseUrl === "" ? source.license : <External href={source.licenseUrl}>{source.license}</External>}
          {" · "}
          <External href={source.sourceUrl}>Πηγή</External>
        </p>
        {source.cropped ? <p className="ad-caption">Περικομμένη</p> : null}
      </figcaption>
    </figure>
  );
}

export function CreditsView(): ReactElement {
  const sources = photoSources();
  return (
    <SiteMain>
      <div className="ad-wrap">
        <PageIntro title="Πηγές φωτογραφιών" intro={INTRO} />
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
