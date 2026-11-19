// The fittings page's head (round 15), after the reference's two columns under the photograph. On the left the brand and
// the place in the catalogue, the collection's name as the page's one h1, and the designer under it when the record
// states one (stated here once: the fact list leaves it out). On the right the lead (the introduction, else the summary),
// the record's fact sentences, the other facts as a label-and-value list, the actions, the line on what the source does
// not give, and the finishes. One photograph the rest of the page does not hold stands under the name from 1051px and
// after the finishes below it (collection-fittings.css), so that no photograph the record holds is lost.
import type { ReactElement } from "react";
import { SIZES_THIRD } from "@/components/ds/Media";
import type { CollectionView, EnquiryType, ImageView } from "@/lib/content";
import { BrandKicker, FactList, NoteList } from "../HeadParts";
import { CollectionFigure } from "../shared/CollectionFigure";
import { FinishList } from "./FinishList";
import { HeadActions } from "./HeadActions";
import type { FittingsStatements } from "./model";

export interface FittingsHeadProps {
  readonly view: CollectionView;
  /** The category or sub-category the kicker names after the brand. */
  readonly place?: string;
  readonly request: EnquiryType;
  readonly statements: FittingsStatements;
  /** What the source does not give (missingNote). */
  readonly note?: string;
  /** One photograph left over (fittingsPhotos), or null. */
  readonly photo: ImageView | null;
}

const TITLE_ID = "collection-title";

export function FittingsHead({ view, place, request, statements, note, photo }: FittingsHeadProps): ReactElement {
  const lead = view.intro === "" ? view.summary : view.intro;
  const designer = statements.designer;
  return (
    <section className="fb-fit-head" aria-labelledby={TITLE_ID}>
      <div className="shell fb-fit-head__grid">
        <div className="fb-fit-head__title">
          <BrandKicker brand={view.brand} place={place} />
          <h1 id={TITLE_ID}>{view.name}</h1>
          {designer === undefined ? null : (
            <p className="fb-fit-head__designer">
              <span className="ad-sr">{`${designer.label}: `}</span>
              {designer.value}
            </p>
          )}
        </div>
        <div className="fb-fit-head__body">
          {lead === "" ? null : <p className="fb-fit-head__lead">{lead}</p>}
          <NoteList notes={statements.notes} />
          <FactList facts={statements.facts} />
          <HeadActions view={view} request={request} />
          {note === undefined ? null : <p className="fb-fit-head__note">{note}</p>}
          <FinishList view={view} />
        </div>
        {photo === null ? null : <CollectionFigure image={photo} ratio="3x2" sizes={SIZES_THIRD} className="fb-fit-head__figure" />}
      </div>
    </section>
  );
}
