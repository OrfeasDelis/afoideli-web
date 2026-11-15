// The Ceramica Cielo Itaca page, the sanitary ware collection: the title row and photograph, the washbasin configurator
// (type, cabinet and width, colour and finish, fittings), then the rest of the collection as model cards (WCs, bidets,
// fittings and the floor module), then the enquiry. The configurator's data is the import's (prototype-data/itaca.json);
// the cards are the collection record's products that the configurator does not cover.
import { createElement, type ReactElement } from "react";
import { ModelCard } from "@/components/ds/ModelCard";
import { Button } from "@/components/ds/Button";
import { FactRail, HeroMedia, LabHead, LabSection, SectionNav } from "@/components/floor-bath/detail";
import { SiteMain } from "@/components/site/Rhythm";
import { getCollection, type ProductCard } from "@/lib/content";
import { CIELO_ITEMS } from "./catalogue";
import { itacaData } from "./configurator/itaca-data";
import { ItacaConfigurator } from "./configurator/ItacaConfigurator";
import { EnquirySection } from "./EnquirySection";
import { brandHref, categoryHref, categoryLabel, sanitarySubHref } from "./nav";
import { detailTrail } from "./trails";

const LANG = "el";
const MODELS = { one: "προϊόν", other: "προϊόντα" } as const;
/** The floor module is a model card: it is a cabinet unit for housing a washbasin, not a washbasin to configure. */
const MODULE_SLUG = "ceramica-cielo-itaca-floor-module-40";

/** The slugs the configurator covers: every washbasin of the listing but the module. */
const CONFIGURED = new Set(CIELO_ITEMS.filter((item) => item.sub === "washbasins" && item.slug !== MODULE_SLUG).map((item) => item.slug));

function modelCard(card: ProductCard): ReactElement {
  return createElement(ModelCard, {
    key: card.id,
    id: card.id,
    brand: card.brand.name,
    collection: card.collection?.name,
    name: card.name,
    href: card.href,
    type: card.type,
    image: card.image,
    imageMode: card.imageMode,
  });
}

export async function ItacaView(): Promise<ReactElement> {
  const data = itacaData();
  const record = await getCollection(LANG, "ceramica-cielo-itaca");
  const hero = record?.media.hero ?? null;
  const cards = (record?.products.items ?? []).filter((card) => !CONFIGURED.has(card.slug));
  const washbasins = Object.keys(data.products).filter((id) => id !== "355").length;
  return (
    <SiteMain>
      <LabHead
        trail={detailTrail({ href: categoryHref("sanitary"), label: categoryLabel("sanitary") }, { href: sanitarySubHref("washbasins"), label: "Νιπτήρες" })}
        current={data.name}
        brand={{ name: "Ceramica Cielo", href: brandHref("ceramica-cielo") }}
        title={data.name}
        deck={record?.summary ?? ""}
        actions={
          <Button variant="primary" href="#configurator">
            Διαμορφώστε τον νιπτήρα σας
          </Button>
        }
      >
        <HeroMedia image={hero} />
        <FactRail facts={[{ label: "Σχεδιασμός", value: data.designer }, { label: "Νιπτήρες", value: String(washbasins) }]} />
      </LabHead>
      <SectionNav
        sections={[{ id: "configurator", label: "Διαμόρφωση" }, ...(cards.length === 0 ? [] : [{ id: "models", label: "Λεκάνες, μπιντέ και αξεσουάρ" }])]}
      />
      <LabSection id="configurator" kicker="Διαμόρφωση" title="Επιλέξτε νιπτήρα, χρώμα και φινίρισμα">
        <ItacaConfigurator data={data} enquiryHref="#enquiry" />
      </LabSection>
      {cards.length === 0 ? null : (
        <LabSection id="models" alt kicker={`${cards.length} ${cards.length === 1 ? MODELS.one : MODELS.other}`} title="Λεκάνες, μπιντέ και αξεσουάρ">
          <div className="ad-grid ad-grid--models">{cards.map(modelCard)}</div>
        </LabSection>
      )}
      <EnquirySection name={data.name} />
    </SiteMain>
  );
}
