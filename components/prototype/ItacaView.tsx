// The Ceramica Cielo Itaca page, the sanitary ware collection: the title row and photograph, the washbasin configurator
// (type, cabinet and width, colour and finish, fittings), then the rest of the collection as model cards (WCs, bidets,
// fittings and the floor module), then the enquiry. The configurator's data is the import's (prototype-data/itaca.json);
// the cards are the collection record's products that the configurator does not cover.
import { createElement, type ReactElement } from "react";
import { ModelCard } from "@/components/ds/ModelCard";
import { HeadRow } from "@/components/site/HeadRow";
import { ProductIntro } from "@/components/site/ProductIntro";
import { SiteMain } from "@/components/site/Rhythm";
import { getCollection, type ProductCard } from "@/lib/content";
import { CIELO_ITEMS } from "./catalogue";
import { itacaData } from "./configurator/itaca-data";
import { ItacaConfigurator } from "./configurator/ItacaConfigurator";
import { EnquirySection } from "./EnquirySection";
import { sanitarySubHref } from "./nav";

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
      <div className="ad-wrap">
        <ProductIntro
          backHref={sanitarySubHref("washbasins")}
          backLabel="Νιπτήρες"
          brand="Ceramica Cielo"
          name={data.name}
          intro={record?.summary ?? ""}
          facts={[`Σχεδιασμός ${data.designer}`, `${washbasins} νιπτήρες`]}
          primary={{ href: "#configurator", label: "Διαμορφώστε τον νιπτήρα σας" }}
          image={hero}
          caption={hero?.alt}
        />
      </div>
      <section className="ad-wrap site-tight" id="configurator" aria-labelledby="configurator-title">
        <h2 className="ad-h2 site-config__title" id="configurator-title">
          Επιλέξτε νιπτήρα, χρώμα και φινίρισμα
        </h2>
        <ItacaConfigurator data={data} enquiryHref="#enquiry" />
      </section>
      {cards.length === 0 ? null : (
        <section className="ad-wrap" aria-labelledby="itaca-models">
          <HeadRow id="itaca-models" title="Λεκάνες, μπιντέ και αξεσουάρ" count={{ value: cards.length, unit: MODELS }} />
          <div className="ad-grid ad-grid--models">{cards.map(modelCard)}</div>
        </section>
      )}
      <EnquirySection name={data.name} />
    </SiteMain>
  );
}
