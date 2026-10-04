// The collection pages for SensiTerre, Kore, Giant and Crush. Their dataset records are thin: a summary, facts, colour
// swatches, surface names, applications and one to three photographs, with no size tables, codes or technical data.
// So each page shows exactly those, and a notice says what the source does not give. Nothing is filled in.
import type { ReactElement } from "react";
import { demoImage } from "@/components/ds-preview/demo/assets";
import { brandName, byId, demo, localize } from "@/components/ds-preview/demo/data";
import { SystemImage } from "@/components/ds-preview/demo/schemas";
import { swatchGroupProps } from "@/components/ds-preview/demo/props/swatch";
import { interfaceWord } from "@/components/ds-preview/demo/words";
import { BackLink } from "@/components/ds/BackLink";
import { EnquiryAction } from "@/components/ds/Button";
import { Facts } from "@/components/ds/Facts";
import { Notice } from "@/components/ds/Feedback";
import { Media } from "@/components/ds/Media";
import { SaveToggle } from "@/components/ds/SaveButton";
import { SectionHead } from "@/components/ds/SectionHead";
import { SwatchGroup } from "@/components/ds/Swatch";
import { EnquirySection } from "./EnquirySection";
import { categoryLabel, cleanLabel, collectionHref, HREF } from "./nav";

const LANG = "el";
/** The photographs that are drawings or layouts, not scenes: contained, never cropped. */
const CONTAINED = new Set(["configurations"]);

export function ThinCollectionView({ id }: { readonly id: string }): ReactElement {
  const collection = byId(demo.collections, id, "collection");
  const photographs = Object.entries(collection.media).map(([key, value]) => ({ key, image: SystemImage.parse(value) }));
  const main = photographs.find((photo) => photo.key === "card") ?? photographs[0];
  const others = photographs.filter((photo) => photo !== main);
  const mainView = main ? demoImage(main.image.src, localize(main.image.alt, LANG)) : null;
  const look = demo.categories.find((category) => category.id === "tiles")?.subs.find((sub) => sub.id === collection.sub)?.el;
  const surfaces = (collection.surfaces ?? []).map((surface) => surface.name);
  const applications = (collection.applications ?? []).map((application) => interfaceWord(LANG, `apps.${application}`));
  const colours = collection.colours ?? [];
  return (
    <main id="main">
      <div className="ad-wrap" style={{ paddingTop: "var(--space-2)" }}>
        <BackLink href={HREF.tiles} caption={look === undefined ? undefined : cleanLabel(look)}>
          {categoryLabel("tiles")}
        </BackLink>
        <div className="ad-cols" style={{ marginTop: "var(--space-2)", alignItems: "center" }}>
          <div className="ad-span-6 ad-stack">
            <p className="ad-brand-label">{brandName(collection.brand)}</p>
            <h1 className="ad-h1">{collection.name}</h1>
            <p className="ad-body-lg">{localize(collection.summary, LANG)}</p>
            <Facts facts={collection.facts.el} />
            <div className="ad-btnrow">
              <EnquiryAction variant="primary" enquiryHref="#enquiry">
                Ζητήστε δείγματα
              </EnquiryAction>
              <SaveToggle
                variant="secondary"
                item={{ id: collection.id, kind: "collection", name: collection.name, brand: brandName(collection.brand), href: collectionHref(collection.id), ...(mainView ? { image: mainView.src } : {}) }}
              />
            </div>
          </div>
          <figure className="ad-span-5 ad-start-8">
            <Media image={mainView} ratio="4x5" eager />
          </figure>
        </div>
      </div>

      {colours.length > 0 && (
        <section className="ad-wrap ad-section" id="colours">
          <SectionHead className="site-sechead" eyebrow="Γκάμα" title="Χρώματα" />
          <SwatchGroup {...swatchGroupProps([colours, { lang: LANG, size: "lg", legend: "Χρώμα" }])} />
        </section>
      )}

      {(surfaces.length > 0 || applications.length > 0) && (
        <section className="ad-wrap" style={{ paddingBottom: "var(--space-section)" }}>
          <div className="ad-cols">
            {surfaces.length > 0 && (
              <div className="ad-span-4">
                <h2 className="ad-h3" style={{ marginBottom: "var(--space-4)" }}>
                  Επιφάνειες
                </h2>
                <Facts facts={surfaces} />
              </div>
            )}
            {applications.length > 0 && (
              <div className="ad-span-4">
                <h2 className="ad-h3" style={{ marginBottom: "var(--space-4)" }}>
                  Χρήση
                </h2>
                <Facts facts={applications} />
              </div>
            )}
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className="ad-wrap" style={{ paddingBottom: "var(--space-section)" }}>
          <div className="ad-cols">
            {others.map((photo) => (
              <figure key={photo.key} className="ad-span-6">
                <Media image={demoImage(photo.image.src, localize(photo.image.alt, LANG))} ratio="3x2" contain={CONTAINED.has(photo.key)} />
                <figcaption className="ad-figcaption">{localize(photo.image.alt, LANG)}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <div className="ad-wrap" style={{ paddingBottom: "var(--space-section)" }}>
        <Notice title="Δεν αναφέρονται στην πηγή">
          Μεγέθη και πάχη ανά επιφάνεια, κωδικοί, τεχνικά στοιχεία και αρχεία δεν δίνονται για αυτή τη συλλογή και δεν εμφανίζονται.
        </Notice>
      </div>
      <EnquirySection name={collection.name} type="samples" />
    </main>
  );
}
