// The Ceramica Cielo Itaca page, the sanitary ware collection: the title row and photograph, the washbasin configurator
// (type, cabinet and width, colour and finish, fittings), then the rest of the collection as model cards (WCs, bidets,
// fittings and the floor module), then the enquiry. The configurator's data is the import's (prototype-data/itaca.json);
// the cards are the collection record's products that the configurator does not cover.
import { createElement, type ReactElement } from "react";
import { BackLink } from "@/components/ds/BackLink";
import { ModelCard } from "@/components/ds/ModelCard";
import { SectionHead } from "@/components/ds/SectionHead";
import { Figure } from "@/components/site/Figure";
import { HeadRow } from "@/components/site/HeadRow";
import { SiteMain } from "@/components/site/Rhythm";
import { TitleRow } from "@/components/site/TitleRow";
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
        <BackLink href={sanitarySubHref("washbasins")}>Νιπτήρες</BackLink>
        <TitleRow
          page="collection"
          label="Ceramica Cielo"
          name={data.name}
          intro={record?.summary ?? ""}
          facts={[`Σχεδιασμός ${data.designer}`, `${washbasins} νιπτήρες`]}
          primary={{ href: "#configurator", label: "Διαμορφώστε τον νιπτήρα σας" }}
        />
      </div>
      {hero === null ? null : (
        <div className="ad-wrap">
          <Figure image={hero} caption={hero.alt} ratio="wide" eager />
        </div>
      )}
      <section className="ad-wrap" id="configurator">
        <SectionHead className="site-sechead" eyebrow="Διαμόρφωση" title="Επιλέξτε νιπτήρα, χρώμα και φινίρισμα" />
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
