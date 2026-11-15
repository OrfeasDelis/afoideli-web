// A decor's page (round 11, task 2): a decor or mosaic of a collection (Pierre Vive's Vestige, Collage, Trace Mix...) is a
// model of the demo dataset's collection record, which gives its name, type, size, thickness, codes and one photograph and
// nothing else. The page is laid out as ThinModelView's: back link to the collection's decors, title row, photograph, key
// facts, a notice for what the source does not give, then the enquiry band. Every value is the record's, as printed. A decor
// whose thickness the supplier prints two ways (`flag`) shows no thickness and gives the conflict as the collection page's
// notice words it.
import Link from "next/link";
import type { ReactElement } from "react";
import { demoImage } from "@/components/ds-preview/demo/assets";
import { brandName, demo, localize, required } from "@/components/ds-preview/demo/data";
import { Button } from "@/components/ds/Button";
import { Notice } from "@/components/ds/Feedback";
import { SaveToggle } from "@/components/ds/SaveButton";
import { FactRail, ProductHead } from "@/components/floor-bath/detail";
import { Figure } from "@/components/site/Figure";
import { SiteMain } from "@/components/site/Rhythm";
import { EnquirySection } from "./EnquirySection";
import { brandHref, categoryLabel, HREF, modelHref } from "./nav";
import { detailTrail } from "./trails";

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
      <ProductHead
        trail={detailTrail({ href: HREF.tiles, label: categoryLabel("tiles") }, { href: `${HREF.pierreVive}#products`, label: collection.name })}
        current={decor.name}
        kicker={
          <>
            <Link href={brandHref(decor.brand)}>{brandName(decor.brand)}</Link>
            {" · "}
            <Link href={HREF.pierreVive}>{collection.name}</Link>
          </>
        }
        title={decor.name}
        lead={localize(decor.type, LANG)}
        facts={<FactRail facts={decorKeyFacts(decor)} />}
        actions={
          <>
            <Button variant="primary" size="lg" href="#enquiry">
              Ζητήστε πληροφορίες
            </Button>
            <SaveToggle variant="secondary" item={{ id: decor.id, kind: "model", name: decor.name, brand: brandName(decor.brand), href: modelHref(decor.id), ...(image ? { image: image.src } : {}) }} />
          </>
        }
        media={<Figure image={image} caption={alt} ratio="3x2" eager sizes="(min-width: 1050px) 55vw, 100vw" />}
      />
      <div className="shell fb-notice-row">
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
