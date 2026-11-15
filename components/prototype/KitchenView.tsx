// Kover Kitchen Outdoor, the kitchen composition page, on the Floor + Bath page structure (the lab head with the photograph
// and the fact rail, then the .lab-section blocks): the programme's photograph, what it shows, what it can integrate, the
// front view drawn from the manufacturer's dimensions and its drawing, then a project enquiry. Every value is the demo
// record's, from the Kronos journal; the drawing shows only the photographed composition, and the total width is labelled
// as a calculation by the system.
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { byId, demo } from "@/components/ds-preview/demo/data";
import { compositionProps } from "@/components/ds-preview/demo/props/composition";
import { Button } from "@/components/ds/Button";
import { ModulesDrawing } from "@/components/ds/CompositionModule";
import { SaveToggle } from "@/components/ds/SaveButton";
import { Shown } from "@/components/ds/Shown";
import { FactRail, HeroMedia, LabHead, LabSection } from "@/components/floor-bath/detail";
import { SiteMain } from "@/components/site/Rhythm";
import { EnquirySection } from "./EnquirySection";
import { brandHref, categoryHref, categoryLabel, HREF } from "./nav";
import { withPageLinks } from "./shown-links";
import { detailTrail } from "./trails";

const LANG = "el";
const kitchen = byId([demo.kitchen], "kover-kitchen-outdoor", "kitchen programme");

export function KitchenView(): ReactElement {
  const t = useTranslations("tpl.composition");
  const composition = compositionProps([kitchen, { lang: LANG }]);
  const { drawing } = composition.media;
  return (
    <SiteMain>
      <LabHead
        trail={detailTrail({ href: categoryHref("kitchens"), label: categoryLabel("kitchens") })}
        current={composition.name}
        brand={{ name: composition.brand, href: brandHref(kitchen.brand) }}
        note={t("eyebrow")}
        title={composition.name}
        deck={composition.summary}
        actions={
          <div className="fb-actions">
            <Button variant="primary" href="#enquiry">
              Συζητήστε το έργο σας
            </Button>
            <SaveToggle variant="secondary" item={{ id: kitchen.id, kind: "model", name: composition.name, brand: composition.brand, href: HREF.kitchen, ...(composition.media.hero ? { image: composition.media.hero.src } : {}) }} />
          </div>
        }
      >
        <HeroMedia image={composition.media.hero} />
        <FactRail facts={composition.facts} />
      </LabHead>
      <LabSection id="composition" kicker={t("eyebrow")} title="Σύνθεση και όψη">
        <div className="fb-columns fb-columns--composition">
          <div className="fb-config-aside">
            <div>
              <h3 className="fb-columns__title">{t("inPhotograph")}</h3>
              <Shown items={withPageLinks(composition.shown ?? [])} />
            </div>
            <div>
              <h3 className="fb-columns__title">{t("integrates")}</h3>
              <ul className="ad-pills">
                {composition.integrates.map((item) => (
                  <li key={item} className="ad-chip ad-chip--static">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="fb-config-aside">
            <div className="ad-modules-wrap" tabIndex={0} role="region" aria-label={t("frontView")}>
              <ModulesDrawing composition={composition.composition} dims={composition.dims} />
            </div>
            <p className="ad-caption">{composition.note}</p>
            {drawing === undefined ? null : (
              <figure className="fb-figure">
                <Image src={drawing.image.src} alt={drawing.image.alt} width={drawing.image.width} height={drawing.image.height} loading="lazy" />
                <figcaption className="ad-caption">{drawing.caption}</figcaption>
              </figure>
            )}
          </div>
        </div>
      </LabSection>
      <EnquirySection name={kitchen.name} type="project" />
    </SiteMain>
  );
}
