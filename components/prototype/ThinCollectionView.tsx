// The collection pages for SensiTerre, Kore, Giant and Crush, on the Floor + Bath collection page (lab head, hero photograph,
// fact rail, section nav, .lab-section blocks). Their dataset records are thin: a summary, facts, colour swatches, surface
// names, applications and one to three photographs, with no size tables, codes or technical data. So each page shows exactly
// those, and a notice says what the source does not give. Nothing is filled in.
import type { ReactElement } from "react";
import { demoImage } from "@/components/ds-preview/demo/assets";
import { brandName, byId, demo, localize } from "@/components/ds-preview/demo/data";
import { SystemImage } from "@/components/ds-preview/demo/schemas";
import { swatchGroupProps } from "@/components/ds-preview/demo/props/swatch";
import { interfaceWord } from "@/components/ds-preview/demo/words";
import { Button } from "@/components/ds/Button";
import { Facts } from "@/components/ds/Facts";
import { Notice } from "@/components/ds/Feedback";
import { SaveToggle } from "@/components/ds/SaveButton";
import { SwatchGroup } from "@/components/ds/Swatch";
import { FactRail, factsFromLines, HeroMedia, LabHead, LabSection, SectionNav, type SectionLink } from "@/components/floor-bath/detail";
import { Figure } from "@/components/site/Figure";
import { SiteMain } from "@/components/site/Rhythm";
import { EnquirySection } from "./EnquirySection";
import { brandHref, categoryLabel, cleanLabel, collectionHref, HREF, tileSubHref } from "./nav";
import { detailTrail } from "./trails";

const LANG = "el";

export function ThinCollectionView({ id }: { readonly id: string }): ReactElement {
  const collection = byId(demo.collections, id, "collection");
  const photographs = Object.entries(collection.media).map(([key, value]) => ({ key, image: SystemImage.parse(value) }));
  const main = photographs.find((photo) => photo.key === "card") ?? photographs[0];
  const others = photographs.filter((photo) => photo !== main);
  const mainView = main ? demoImage(main.image.src, localize(main.image.alt, LANG)) : null;
  const lookLabel = demo.categories.find((category) => category.id === "tiles")?.subs.find((sub) => sub.id === collection.sub)?.el;
  const look = lookLabel === undefined ? undefined : cleanLabel(lookLabel);
  const surfaces = (collection.surfaces ?? []).map((surface) => surface.name);
  const applications = (collection.applications ?? []).map((application) => interfaceWord(LANG, `apps.${application}`));
  const colours = collection.colours ?? [];
  const hasUse = surfaces.length > 0 || applications.length > 0;
  const sections: readonly SectionLink[] = [
    ...(colours.length > 0 ? [{ id: "colours", label: "Χρώματα" }] : []),
    ...(hasUse ? [{ id: "surfaces", label: "Επιφάνειες και χρήση" }] : []),
    ...(others.length > 0 ? [{ id: "photographs", label: "Φωτογραφίες" }] : []),
  ];
  const trail = detailTrail({ href: HREF.tiles, label: categoryLabel("tiles") }, ...(look === undefined || collection.sub === null ? [] : [{ href: tileSubHref(collection.sub), label: look }]));
  return (
    <SiteMain>
      <LabHead
        trail={trail}
        current={collection.name}
        brand={{ name: brandName(collection.brand), href: brandHref(collection.brand) }}
        note={look}
        title={collection.name}
        deck={localize(collection.summary, LANG)}
        actions={
          <div className="fb-actions">
            <Button variant="primary" href="#enquiry">
              Ζητήστε δείγματα
            </Button>
            <SaveToggle
              variant="secondary"
              item={{ id: collection.id, kind: "collection", name: collection.name, brand: brandName(collection.brand), href: collectionHref(collection.id), ...(mainView ? { image: mainView.src } : {}) }}
            />
          </div>
        }
      >
        <HeroMedia image={mainView} />
        <FactRail facts={factsFromLines(collection.facts.el)} />
      </LabHead>
      <SectionNav sections={sections} />

      {colours.length > 0 && (
        <LabSection id="colours" kicker="Γκάμα" title="Χρώματα">
          <SwatchGroup {...swatchGroupProps([colours, { lang: LANG, size: "lg", legend: "Χρώμα" }])} />
        </LabSection>
      )}

      {hasUse && (
        <LabSection id="surfaces" alt kicker="Επιφάνειες και χρήση" title="Επιφάνειες και χρήση">
          <div className="fb-columns">
            {surfaces.length > 0 && (
              <div>
                <h3 className="fb-columns__title">Επιφάνειες</h3>
                <Facts facts={surfaces} />
              </div>
            )}
            {applications.length > 0 && (
              <div>
                <h3 className="fb-columns__title">Χρήση</h3>
                <Facts facts={applications} />
              </div>
            )}
          </div>
        </LabSection>
      )}

      {others.length > 0 && (
        <LabSection id="photographs" kicker="Φωτογραφίες" title="Φωτογραφίες">
          <div className="fb-photo-pair">
            {others.map((photo) => (
              <Figure
                key={photo.key}
                image={demoImage(photo.image.src, localize(photo.image.alt, LANG))}
                caption={localize(photo.image.alt, LANG)}
                ratio="3x2"
              />
            ))}
          </div>
        </LabSection>
      )}

      <div className="shell fb-notice-row">
        <Notice title="Δεν αναφέρονται στην πηγή">
          Μεγέθη και πάχη ανά επιφάνεια, κωδικοί, τεχνικά στοιχεία και αρχεία δεν δίνονται για αυτή τη συλλογή και δεν εμφανίζονται.
        </Notice>
      </div>
      <EnquirySection name={collection.name} type="samples" />
    </SiteMain>
  );
}
