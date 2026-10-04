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
import { Facts } from "@/components/ds/Facts";
import { Notice } from "@/components/ds/Feedback";
import { Figure } from "@/components/site/Figure";
import { SiteMain, SitePageNav, SiteSectionHead } from "@/components/site/Rhythm";
import { TitleRow } from "@/components/site/TitleRow";
import { SwatchGroup } from "@/components/ds/Swatch";
import { EnquirySection } from "./EnquirySection";
import { categoryLabel, cleanLabel, collectionHref, HREF } from "./nav";

const LANG = "el";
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
  const mainAlt = main ? localize(main.image.alt, LANG) : "";
  const anchors = [
    ...(colours.length > 0 ? [{ href: "#colours" as const, label: "Χρώματα" }] : []),
    ...(surfaces.length > 0 || applications.length > 0 ? [{ href: "#surfaces" as const, label: "Επιφάνειες και χρήση" }] : []),
    ...(others.length > 0 ? [{ href: "#photographs" as const, label: "Φωτογραφίες" }] : []),
  ];
  return (
    <SiteMain>
      <div className="ad-wrap">
        <BackLink href={HREF.tiles} caption={look === undefined ? undefined : cleanLabel(look)}>
          {categoryLabel("tiles")}
        </BackLink>
        <TitleRow
          page="collection"
          label={brandName(collection.brand)}
          name={collection.name}
          intro={localize(collection.summary, LANG)}
          facts={collection.facts.el}
          primary={{ href: "#enquiry", label: "Ζητήστε δείγματα" }}
          save={{ id: collection.id, kind: "collection", name: collection.name, brand: brandName(collection.brand), href: collectionHref(collection.id), ...(mainView ? { image: mainView.src } : {}) }}
        />
        {anchors.length > 0 && <SitePageNav items={anchors} />}
      </div>
      <div className="ad-wrap">
        <Figure image={mainView} caption={mainAlt} ratio="wide" eager />
      </div>

      {colours.length > 0 && (
        <section className="ad-wrap" id="colours">
          <SiteSectionHead eyebrow="Γκάμα" title="Χρώματα" />
          <SwatchGroup {...swatchGroupProps([colours, { lang: LANG, size: "lg", legend: "Χρώμα" }])} />
        </section>
      )}

      {(surfaces.length > 0 || applications.length > 0) && (
        <section className="ad-wrap" id="surfaces">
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
        <section className="ad-wrap" id="photographs" aria-label="Φωτογραφίες">
          <div className="ad-cols">
            {others.map((photo) => (
              <Figure
                key={photo.key}
                className="ad-span-6"
                image={demoImage(photo.image.src, localize(photo.image.alt, LANG))}
                caption={localize(photo.image.alt, LANG)}
                ratio="3x2"
              />
            ))}
          </div>
        </section>
      )}

      <div className="ad-wrap">
        <Notice title="Δεν αναφέρονται στην πηγή">
          Μεγέθη και πάχη ανά επιφάνεια, κωδικοί, τεχνικά στοιχεία και αρχεία δεν δίνονται για αυτή τη συλλογή και δεν εμφανίζονται.
        </Notice>
      </div>
      <EnquirySection name={collection.name} type="samples" />
    </SiteMain>
  );
}
