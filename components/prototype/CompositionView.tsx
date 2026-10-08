// A kitchen composition that is a content record (Scavolini Poetica 1 to 7): the page of KitchenView, built from the record
// instead of the demo dataset. The system's composition module gives it the wide photograph with «Στη φωτογραφία» (the
// parts of the composition its legend prints), the key facts and the project action. The module has no front view here: the
// source prints no unit widths, so nothing is drawn, and no chips of what it integrates, since the source states none
// (CompositionModule leaves both out). Below the module come the composition's own finishes, by the part each is for,
// and its other printed notes, in the product page's two columns, then its files and the project enquiry.
import type { ReactElement } from "react";
import { BackLink } from "@/components/ds/BackLink";
import { CompositionModule } from "@/components/ds/CompositionModule";
import { Downloads } from "@/components/ds/Downloads";
import { Icon } from "@/components/ds/Icon";
import { SectionHead } from "@/components/ds/SectionHead";
import { SwatchGroup, type SwatchOption } from "@/components/ds/Swatch";
import { SWATCH_PIXELS } from "@/components/site/product-pictures";
import { SiteMain } from "@/components/site/Rhythm";
import { getProduct, type OptionView, type ProductView } from "@/lib/content";
import { EnquirySection } from "./EnquirySection";

const LANG = "el";
/** Where the wide photograph is held in its frame: the room's working height, as the Kover kitchen's is. */
const SCENE_POSITION = "50% 60%";

function swatchOption(finish: OptionView): SwatchOption {
  return {
    value: finish.id,
    name: finish.name,
    swatch: finish.swatch === null ? null : { src: finish.swatch, width: SWATCH_PIXELS, height: SWATCH_PIXELS, alt: "" },
    status: finish.status,
    ...(finish.note === undefined ? {} : { note: finish.note }),
  };
}

/** The finishes by the part of the composition each is for, in the legend's order. */
function finishGroups(finishes: readonly OptionView[]): readonly { readonly legend: string; readonly options: readonly SwatchOption[] }[] {
  const groups = new Map<string, SwatchOption[]>();
  for (const finish of finishes) {
    const legend = finish.group ?? "";
    groups.set(legend, [...(groups.get(legend) ?? []), swatchOption(finish)]);
  }
  return [...groups].map(([legend, options]) => ({ legend, options }));
}

function Finishes({ product }: { readonly product: ProductView }): ReactElement {
  return (
    <div className="ad-span-6 ad-stack site-col" id="finishes">
      <SectionHead className="site-sechead" eyebrow="Υπόμνημα" title="Φινιρίσματα της σύνθεσης" />
      {finishGroups(product.finishes).map((group) => (
        <SwatchGroup key={group.legend} legend={group.legend} options={group.options} size="lg" defaultValue={null} />
      ))}
      <p className="ad-caption">Μόνο τα φινιρίσματα που αναγράφει το υπόμνημα αυτής της σύνθεσης· δεν σημαίνει ότι κάθε φινίρισμα της συλλογής υπάρχει σε αυτήν.</p>
    </div>
  );
}

function Notes({ product }: { readonly product: ProductView }): ReactElement {
  return (
    <div className="ad-span-5 ad-start-8 ad-stack site-col" id="notes">
      <SectionHead className="site-sechead" eyebrow="Στοιχεία" title="Επιπλέον στοιχεία" />
      {product.features.length > 0 ? (
        <ul className="ad-features">
          {product.features.map((feature, position) => (
            <li key={`${position} ${feature}`}>
              <Icon name="check" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="ad-caption">Η πηγή δεν δίνει διαστάσεις, συσκευές ή φωτισμό για αυτή τη σύνθεση, γι’ αυτό δεν εμφανίζονται.</p>
    </div>
  );
}

export async function CompositionView({ slug }: { readonly slug: string }): Promise<ReactElement | null> {
  const product = await getProduct(LANG, slug);
  if (product === null) return null;
  const [first] = product.gallery;
  const hero = first === null || first === undefined ? null : { ...first, position: SCENE_POSITION };
  const shown = (first?.shown ?? []).map((row) => ({ role: row.role, product: row.product, size: row.size, ...(row.href === undefined ? {} : { href: row.href }) }));
  return (
    <SiteMain>
      <div className="ad-wrap">
        <BackLink href={product.back.href}>{product.back.label}</BackLink>
        <div style={{ marginTop: "var(--space-4)" }}>
          <CompositionModule
            id={product.id}
            brand={product.brand.name}
            name={product.name}
            summary={product.summary}
            facts={product.keyFacts}
            shown={shown}
            media={{ hero }}
            enquiryHref="#enquiry"
            headingLevel="h1"
          />
        </div>
        <p className="ad-caption" style={{ marginTop: "var(--space-4)" }}>
          Το κουμπί «Προσθήκη στη λίστα επιλογών» της ενότητας δεν είναι ακόμη συνδεδεμένο στο πρωτότυπο: δεν αποθηκεύει τίποτα.
        </p>
      </div>
      <section className="ad-wrap" aria-label="Φινιρίσματα και στοιχεία">
        <div className="ad-cols">
          {product.finishes.length > 0 ? <Finishes product={product} /> : null}
          <Notes product={product} />
        </div>
      </section>
      {product.downloads.length > 0 ? (
        <section className="ad-wrap" id="files">
          <div className="ad-cols">
            <div className="ad-span-4 site-col">
              <SectionHead className="site-sechead" eyebrow="Αρχεία" title="Κατάλογος" />
              <Downloads items={product.downloads} enquiryHref="#enquiry" />
            </div>
          </div>
        </section>
      ) : null}
      <EnquirySection name={product.name} type="project" />
    </SiteMain>
  );
}
