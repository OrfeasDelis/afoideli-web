// The collection page's head, compact: the breadcrumb, then two columns from 1050px (one below, the photographs after the
// name). On the left the brand and the place in the catalogue, the collection's name as the page's one h1 at the section
// step, the record's introduction in ink at the body size, its fact sentences, the facts it states as a label-and-value
// list, the one primary action and the save toggle; on the right the photographs the record has as one stage (the
// system's gallery with its thumbnails), or the one photograph with its caption, or the system's placeholder.
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { EnquiryAction } from "@/components/ds/Button";
import { Media, SIZES_HALF } from "@/components/ds/Media";
import { SaveToggle } from "@/components/ds/SaveButton";
import { Shown } from "@/components/ds/Shown";
import { Breadcrumb } from "@/components/floor-bath/Breadcrumb";
import type { Trail } from "@/components/floor-bath/PageHero";
import { brandHref, HREF } from "@/components/prototype/nav";
import type { CollectionView, EnquiryType, ImageView } from "@/lib/content";
import { HeadGallery, type StageImage } from "./HeadGallery";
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
  const [first] = images;
  if (first === undefined) return <Media image={null} ratio="3x2" />;
  if (images.length > 1) {
    return (
      <>
        <h2 className="ad-sr">Φωτογραφίες</h2>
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

/** The one action's words: the system's, for the request the page makes. */
function useActionLabel(request: EnquiryType, name: string): string {
  const ds = useTranslations("ds");
  const panel = useTranslations("tpl.infoPanel");
  if (request === "samples") return ds("requestSamples");
  if (request === "showroom") return ds("book");
  if (request === "project") return ds("discussProject");
  return panel("askAbout", { name });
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
            <p className="kicker">
              {/* A brand the prototype has no page for is named, never linked to the shared «not built» page. */}
              {brandHref(view.brand.slug) === HREF.soon ? view.brand.name : <Link href={brandHref(view.brand.slug)}>{view.brand.name}</Link>}
              {place === undefined ? null : <span>{` · ${place}`}</span>}
            </p>
            <h1>{view.name}</h1>
          </div>
          <div className="fb-collection-head__media">
            <Stage images={images} />
          </div>
          <div className="fb-collection-head__body">
            {lead === "" ? null : <p className="fb-collection-head__lead">{lead}</p>}
            {statements.notes.length === 0 ? null : (
              <ul className="fb-collection-notes">
                {statements.notes.map((line, position) => (
                  <li key={`${position} ${line}`}>{line}</li>
                ))}
              </ul>
            )}
            {statements.facts.length === 0 ? null : (
              <dl className="fb-collection-facts">
                {statements.facts.map((fact) => (
                  <div key={fact.label} className={fact.wide ? "fb-collection-facts__wide" : undefined}>
                    <dt>{fact.label}</dt>
                    <dd>{fact.value}</dd>
                  </div>
                ))}
              </dl>
            )}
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
