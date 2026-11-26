// The tile page's about split (round 15), after the reference's «Concept»: the record's photograph (or the last two as a
// pair, so that none is left alone) on one side; on the other its editorial (kicker, title, text, link) when it has one,
// else the collection's own heading; then its fact sentences, the facts the head states as label and value, and the line
// on what the source does not give. The lead stays in the opener, so the split never repeats it. No tabs: a record has
// one text at most besides its fact sentences, and both show, so nothing the record states waits behind a control. Round
// 17, wave 5: a collection that is one element leads from here to the element's own page (ElementLink).
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { ArrowLink } from "@/components/ui/Button";
import { SIZES_THIRD } from "@/components/ui/Media";
import { minWidth, sizes, WIDE_UP } from "@/components/site/widths";
import type { CollectionView, ImageView, ProductCard } from "@/lib/content";
import { FactList, NoteList } from "../HeadParts";
import type { HeadStatements } from "../model";
import { CollectionFigure } from "../shared/CollectionFigure";
import { aboutText } from "./model";

/** Each of a pair takes half the split's photograph column: a quarter of the page from 1051px, half of it below. */
const PAIR_SIZES = sizes([[minWidth(1440), "340px"], [minWidth(WIDE_UP), "24vw"]], "50vw");

export interface TileAboutProps {
  readonly view: CollectionView;
  /** None, one, or a pair (tilePhotos). */
  readonly photos: readonly ImageView[];
  readonly statements: HeadStatements;
  /** What the source does not give (missingNote). */
  readonly note?: string;
  /** The one element a collection is (single: "fold", round 17, wave 5), whose own page the split leads to. */
  readonly element?: ProductCard;
}

/** The link to the page of the one element a collection is: «Σελίδα προϊόντος: Emisferi». */
export function ElementLink({ element }: { readonly element: ProductCard }): ReactElement {
  const t = useTranslations("site.collection");
  return <ArrowLink href={element.href}>{t("productPage", { name: element.name })}</ArrowLink>;
}

export function TileAbout({ view, photos, statements, note, element }: TileAboutProps): ReactElement {
  const text = aboutText(view, { t: useTranslations("site.collection"), common: useTranslations("site.common") });
  const pair = photos.length > 1;
  return (
    <section id="about" className="fb-tile-about" aria-labelledby="about-title">
      <div className="shell">
        <div className={photos.length === 0 ? "fb-tile-about__grid fb-tile-about__grid--text" : "fb-tile-about__grid"}>
          {photos.length === 0 ? null : (
            <div className={pair ? "fb-tile-about__media fb-tile-about__media--pair" : "fb-tile-about__media"}>
              {photos.map((image) => (
                <CollectionFigure key={image.src} image={image} ratio="4x5" sizes={pair ? PAIR_SIZES : SIZES_THIRD} />
              ))}
            </div>
          )}
          <div className="fb-tile-about__text">
            {text.kicker === undefined ? null : <p className="kicker">{text.kicker}</p>}
            <h2 id="about-title">{text.title}</h2>
            {text.body === undefined || text.body === "" ? null : <p className="fb-tile-about__body">{text.body}</p>}
            <NoteList notes={statements.notes} />
            <FactList facts={statements.facts} />
            {note === undefined ? null : <p className="fb-tile-about__note">{note}</p>}
            {element === undefined ? null : <ElementLink element={element} />}
            {text.link === undefined ? null : <ArrowLink href={text.link.href}>{text.link.label}</ArrowLink>}
          </div>
        </div>
      </div>
    </section>
  );
}
