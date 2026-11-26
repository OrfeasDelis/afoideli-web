// The standard layout's head, compact: the breadcrumb, then two columns from 761px (one below, the photographs after
// the name), so that a 1024px window holds the name, the facts and the action beside the photographs. On the left the
// brand and the place in the catalogue, the collection's name as the page's one h1 at the section step, the record's
// introduction in ink at the body size, its fact sentences, the facts it states as a label-and-value list, the one
// primary action and the save toggle; on the right the photographs the record has as one stage (the gallery with its
// thumbnails), or the one photograph with its caption, or the placeholder.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { EnquiryAction } from "@/components/ui/Button";
import { Media, SIZES_HALF } from "@/components/ui/Media";
import { SaveToggle } from "@/components/ui/SaveButton";
import { Shown } from "@/components/ui/Shown";
import { Breadcrumb } from "@/components/shell/Breadcrumb";
import type { Trail } from "@/components/templates/PageHero";
import type { CollectionView, EnquiryType, ImageView } from "@/lib/content";
import { HeadGallery, type StageImage } from "./HeadGallery";
import { BrandKicker, FactList, NoteList, useActionLabel } from "./HeadParts";
import type { HeadStatements } from "./model";

export interface CollectionHeadProps {
  readonly view: CollectionView;
  readonly trail: Trail;
  /** The category or sub-category the kicker names after the brand. */
  readonly place?: string;
  readonly statements: HeadStatements;
  readonly request: EnquiryType;
  readonly images: readonly ImageView[];
  /** A line under the actions: what the source does not give. */
  readonly note?: string;
}

function stageImage(image: ImageView): StageImage {
  return {
    image: { src: image.src, width: image.width, height: image.height, alt: image.alt, ...(image.position === undefined ? {} : { position: image.position }) },
    ...(image.shown === undefined ? {} : { shown: image.shown }),
    ...(image.caption === undefined ? {} : { caption: image.caption }),
  };
}

function Stage({ images }: { readonly images: readonly ImageView[] }): ReactElement {
  const t = useTranslations("site.common");
  const [first] = images;
  if (first === undefined) return <Media image={null} ratio="3x2" />;
  if (images.length > 1) {
    return (
      <>
        <h2 className="ad-sr">{t("photos")}</h2>
        <HeadGallery images={images.map(stageImage)} />
      </>
    );
  }
  const shown = first.shown ?? [];
  return (
    <figure className="fb-collection-figure">
      <Media image={first} ratio="3x2" eager sizes={SIZES_HALF} />
      {first.caption === undefined && shown.length === 0 ? null : (
        <figcaption>
          {first.caption === undefined ? null : <p className="fb-collection-caption">{first.caption}</p>}
          <Shown items={shown} />
        </figcaption>
      )}
    </figure>
  );
}

export function CollectionHead({ view, trail, place, statements, request, images, note }: CollectionHeadProps): ReactElement {
  const action = useActionLabel(request, view.name);
  const lead = view.intro === "" ? view.summary : view.intro;
  const cover = images[0] ?? view.media.card;
  return (
    <section className="fb-collection-head">
      <div className="shell">
        <Breadcrumb items={trail} current={view.name} />
        <div className="fb-collection-head__grid">
          <div className="fb-collection-head__title">
            <BrandKicker brand={view.brand} place={place} />
            <h1>{view.name}</h1>
          </div>
          <div className="fb-collection-head__media">
            <Stage images={images} />
          </div>
          <div className="fb-collection-head__body">
            {lead === "" ? null : <p className="fb-collection-head__lead">{lead}</p>}
            <NoteList notes={statements.notes} />
            <FactList facts={statements.facts} />
            <div className="fb-actions">
              <EnquiryAction variant="primary" enquiryHref={view.enquiry.href}>
                {action}
              </EnquiryAction>
              <SaveToggle
                variant="secondary"
                item={{ id: view.id, kind: "collection", name: view.name, brand: view.brand.name, href: view.href, ...(cover ? { image: cover.src } : {}) }}
              />
            </div>
            {note === undefined ? null : <p className="fb-collection-head__note">{note}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
