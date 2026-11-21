// The fittings page's head (round 15), after the reference's two columns under the photograph. On the left the brand and
// the place in the catalogue, the collection's name as the page's one h1, and the designer under it when the record
// states one (stated here once: the fact list leaves it out). On the right the lead (the introduction, else the summary),
// the record's fact sentences, the other facts as a label-and-value list, the actions, the line on what the source does
// not give, and the finishes. One photograph the rest of the page does not hold stands under the name from 1051px and
// after the finishes below it (collection-fittings.css), so that no photograph the record holds is lost: in the head's
// 3:2 frame, or in the system's 4:5 when it is square or portrait (headFrame).
import type { ReactElement } from "react";
import type { CollectionView, EnquiryType, ImageView } from "@/lib/content";
import { BrandKicker, FactList, NoteList } from "../HeadParts";
import { CollectionFigure } from "../shared/CollectionFigure";
import { FinishList } from "./FinishList";
import { HeadActions } from "./HeadActions";
import {
  HEAD_PHOTO_SIZES,
  HEAD_PHOTO_SIZES_EARLY,
  headFrame,
  type FittingsStatements,
} from "./model";

export interface FittingsHeadProps {
  readonly view: CollectionView;
  /** The category or sub-category the kicker names after the brand. */
  readonly place?: string;
  readonly request: EnquiryType;
  readonly statements: FittingsStatements;
  /** What the source does not give (missingNote). */
  readonly note?: string;
  /** The one photograph the rest of the page does not hold (fittingsPhotos): one left over, or a hero that opens nothing; or null. */
  readonly photo: ImageView | null;
  /** The head opens the page, with no photograph above it: its own loads at once. */
  readonly first?: boolean;
  /** The family stands a head with a photograph in two columns from 761px (Family.headSplit). */
  readonly splitEarly?: boolean;
}

const TITLE_ID = "collection-title";

export function FittingsHead({
  view,
  place,
  request,
  statements,
  note,
  photo,
  first = false,
  splitEarly = false,
}: FittingsHeadProps): ReactElement {
  const lead = view.intro === "" ? view.summary : view.intro;
  const designer = statements.designer;
  // Round 17: a head with a photograph stands in two columns from 761px (A-03's step) where it opens the page or its family
  // asks (`splitEarly`), so that a 1024px window holds the photograph, the words and the action; a head that opens the
  // page, with no photograph above it, keeps its photograph under the name on a phone too, so that the first view holds
  // one (Flaminia App). The grid's areas place it whatever its order. Taps keep round 15's 1051px.
  const early = first && photo !== null;
  const splits = photo !== null && (first || splitEarly);
  const figure =
    photo === null ? null : (
      <CollectionFigure
        image={photo}
        ratio={headFrame(photo)}
        sizes={splits ? HEAD_PHOTO_SIZES_EARLY : HEAD_PHOTO_SIZES}
        className="fb-fit-head__figure"
        eager={first}
      />
    );
  return (
    <section
      className={splits ? "fb-fit-head fb-fit-head--early" : "fb-fit-head"}
      aria-labelledby={TITLE_ID}
    >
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
        {early ? figure : null}
        <div className="fb-fit-head__body">
          {lead === "" ? null : <p className="fb-fit-head__lead">{lead}</p>}
          <NoteList notes={statements.notes} />
          <FactList facts={statements.facts} />
          <HeadActions view={view} request={request} />
          {note === undefined ? null : (
            <p className="fb-fit-head__note">{note}</p>
          )}
          <FinishList view={view} />
        </div>
        {early ? null : figure}
      </div>
    </section>
  );
}
