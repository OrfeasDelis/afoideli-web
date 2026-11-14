// A decor's page (round 11, task 2): a decor or mosaic of a collection (Pierre Vive's Vestige, Collage, Trace Mix...) is a
// model of the demo dataset's collection record, which gives its name, type, size, thickness, codes and one photograph and
// nothing else. The page is laid out as ThinModelView's: back link to the collection's decors, title row, photograph, key
// facts, a notice for what the source does not give, then the enquiry band. Every value is the record's, as printed. A decor
// whose thickness the supplier prints two ways (`flag`) shows no thickness and gives the conflict as the collection page's
// notice words it.
import type { ReactElement } from "react";
import { demoImage } from "@/components/ds-preview/demo/assets";
import { brandName, demo, localize, required } from "@/components/ds-preview/demo/data";
import { BackLink } from "@/components/ds/BackLink";
import { Notice } from "@/components/ds/Feedback";
import { SectionHead } from "@/components/ds/SectionHead";
import { KeyFacts } from "@/components/ds/SpecTable";
import { Figure } from "@/components/site/Figure";
import { SiteMain } from "@/components/site/Rhythm";
import { TitleRow } from "@/components/site/TitleRow";
import { EnquirySection } from "./EnquirySection";
import { HREF, modelHref } from "./nav";

const LANG = "el";
/** A number and its unit stay together. */
const NBSP = " ";

type DemoCollection = (typeof demo.collections)[number];
type DemoDecor = NonNullable<DemoCollection["decors"]>[number];

/** The decor and its collection, by the decor's id; throws, naming it, when the dataset lacks it. */
export function findDecor(id: string): { readonly collection: DemoCollection; readonly decor: DemoDecor } {
  for (const collection of demo.collections) {
    const decor = (collection.decors ?? []).find((candidate) => candidate.id === id);
    if (decor !== undefined) return { collection, decor };
  }
  throw new Error(`The demo dataset has no decor ${id}`);
}

const isFlagged = (decor: DemoDecor): boolean => "flag" in decor && decor.flag === true;

/** The decor's key facts: size, thickness (unless the supplier prints it two ways) and codes, as printed. */
export function decorKeyFacts(decor: DemoDecor): readonly { readonly label: string; readonly value: string }[] {
  return [
    { label: "Μέγεθος", value: `${decor.format}${NBSP}cm` },
    ...(isFlagged(decor) ? [] : [{ label: "Πάχος", value: `${decor.thickness}${NBSP}mm` }]),
    { label: "Κωδικοί", value: decor.codes },
  ];
}

/**
 * The collection's flag about this decor, without its closing sentence: the collection's notice says which thickness it
 * shows, and this page shows none. Flags are written «<decor name>: ...».
 */
export function decorConflicts(collection: DemoCollection, decor: DemoDecor): readonly string[] {
  if (!isFlagged(decor)) return [];
  return (collection.flags ?? [])
    .filter((flag) => flag.startsWith(`${decor.name}:`))
    .map((flag) => flag.split(/(?<=\.)\s+/).filter((sentence) => !sentence.startsWith("Εμφανίζεται")).join(" "));
}

export function DecorView({ id }: { readonly id: string }): ReactElement {
  const { collection, decor } = findDecor(id);
  const alt = `${decor.name}, ${localize(decor.type, LANG)} (${collection.name})`;
  const image = demoImage(required(decor.image, `${id} photograph`), alt);
  const conflicts = decorConflicts(collection, decor);
  return (
    <SiteMain>
      <div className="ad-wrap">
        <BackLink href={`${HREF.pierreVive}#decors`}>{collection.name}</BackLink>
        <TitleRow
          page="product"
          label={brandName(decor.brand)}
          caption={collection.name}
          name={decor.name}
          intro={localize(decor.type, LANG)}
          primary={{ href: "#enquiry", label: "Ζητήστε πληροφορίες" }}
          save={{ id: decor.id, kind: "model", name: decor.name, brand: brandName(decor.brand), href: modelHref(decor.id), ...(image ? { image: image.src } : {}) }}
        />
      </div>
      <div className="ad-wrap">
        <div className="ad-cols">
          <Figure className="ad-span-8" image={image} caption={alt} ratio="3x2" eager sizes="(min-width: 1440px) 900px, (min-width: 1024px) 66vw, 100vw" />
          <div className="ad-span-4">
            <SectionHead className="site-sechead" eyebrow="Στοιχεία" title="Βασικά στοιχεία" />
            <KeyFacts rows={decorKeyFacts(decor)} />
          </div>
        </div>
      </div>
      <div className="ad-wrap">
        <div className="ad-stack">
          {isFlagged(decor) ? (
            <Notice title="Σε έλεγχο με τον κατασκευαστή">
              {conflicts.map((conflict) => (
                <p key={conflict}>{conflict}</p>
              ))}
              <p>Το πάχος δεν εμφανίζεται μέχρι να επιβεβαιωθεί.</p>
            </Notice>
          ) : null}
          <Notice title="Δεν αναφέρονται στην πηγή">
            Η πηγή δίνει μόνο το όνομα, τον τύπο, το μέγεθος, το πάχος, τους κωδικούς και μία φωτογραφία. Χρώματα, επιφάνειες και διαθεσιμότητα δεν αναφέρονται.
          </Notice>
        </div>
      </div>
      <EnquirySection name={decor.name} />
    </SiteMain>
  );
}
