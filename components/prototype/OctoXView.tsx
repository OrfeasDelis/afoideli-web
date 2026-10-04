// The Zucchetti Octo X page: the collection's title row and photograph, then the configurator (function and installation,
// model, finish, with the summary beside it), then the enquiry band. The configurator's data is the import's
// (prototype-data/octo-x.json): every choice is one of its products; the page's copy and photograph are the
// collection record's drafts, under review.
import type { ReactElement } from "react";
import { BackLink } from "@/components/ds/BackLink";
import { SectionHead } from "@/components/ds/SectionHead";
import type { ShownItem } from "@/components/ds/Shown";
import { Figure } from "@/components/site/Figure";
import { SiteMain } from "@/components/site/Rhythm";
import { TitleRow } from "@/components/site/TitleRow";
import { getCollection } from "@/lib/content";
import { octoHref, resolveOcto, type OctoData } from "./configurator/octo-x";
import { octoXData } from "./configurator/octo-x-data";
import { OctoXConfigurator } from "./configurator/OctoXConfigurator";
import { EnquirySection } from "./EnquirySection";
import { categoryHref } from "./nav";

const LANG = "el";

/**
 * The products the opening photograph shows, as its record names them (ZOX5515 in PVD Brushed British Gold, ZOX5516 in PVD
 * Brushed Gold): each row names the exact product and leads to the configurator with that model and finish chosen.
 */
const HERO_PRODUCTS = [
  { model: "ZOX5515", finish: "xp31" },
  { model: "ZOX5516", finish: "xp41" },
] as const;

function heroShown(data: OctoData): readonly ShownItem[] {
  return HERO_PRODUCTS.map(({ model, finish }) => {
    const group = data.groups.find((entry) => entry.models.some((candidate) => candidate.code === model));
    if (group === undefined) throw new Error(`The hero photograph names ${model}, which the Octo X data lacks`);
    const resolved = resolveOcto(data, { fn: group.fn, g: group.id, m: model, f: finish });
    return { role: group.label, product: `${model} · ${resolved.finish.name}`, href: `${octoHref(resolved)}#configurator` };
  });
}

export async function OctoXView(): Promise<ReactElement> {
  const data = octoXData();
  const record = await getCollection(LANG, "zucchetti-octo-x");
  const models = data.groups.reduce((count, group) => count + group.models.length, 0);
  const hero = record?.media.hero ?? null;
  return (
    <SiteMain>
      <div className="ad-wrap">
        <BackLink href={categoryHref("taps")}>Μπαταρίες</BackLink>
        <TitleRow
          page="collection"
          label="Zucchetti"
          name={data.name}
          intro={record?.summary ?? ""}
          facts={[`${models} μοντέλα`, `${data.finishes.length} φινιρίσματα`]}
          primary={{ href: "#configurator", label: "Διαμορφώστε το προϊόν σας" }}
        />
      </div>
      {hero === null ? null : (
        <div className="ad-wrap">
          <Figure image={hero} shown={heroShown(data)} ratio="wide" eager />
        </div>
      )}
      <section className="ad-wrap" id="configurator">
        <SectionHead className="site-sechead" eyebrow="Διαμόρφωση" title="Επιλέξτε μοντέλο και φινίρισμα" />
        <OctoXConfigurator data={data} enquiryHref="#enquiry" />
      </section>
      <EnquirySection name={data.name} />
    </SiteMain>
  );
}
