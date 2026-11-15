// Home's dark company band (section.company-band of the design's Home page): the company paragraph with its button, three counts
// the site's own data gives (showrooms, categories, brands), and the line of every brand sliding slowly across the band
// (BrandLine), where the design has a static grid of logos. The copy is the design's, in Greek: a draft for the client.
import Link from "next/link";
import type { ReactElement } from "react";
import { BrandLine, type LineBrand } from "./BrandLine";

export type BandBrand = LineBrand;

export interface CompanyBandProps {
  readonly showroomCount: number;
  readonly categoryCount: number;
  readonly brandCount: number;
  readonly brands: readonly BandBrand[];
  readonly partnersHref: string;
}

const pad2 = (n: number): string => String(n).padStart(2, "0");

export function CompanyBand({ showroomCount, categoryCount, brandCount, brands, partnersHref }: CompanyBandProps): ReactElement {
  const counts = [
    { value: showroomCount, label: "Showrooms στην Αθήνα" },
    { value: categoryCount, label: "Κατηγορίες προϊόντων" },
    { value: brandCount, label: "Brands" },
  ];
  return (
    <section className="company-band fb-home-band" aria-labelledby="home-company-title">
      <div className="shell company-band-grid">
        <p className="kicker">Η εταιρεία</p>
        <div>
          <h2 id="home-company-title">Ένας οίκος υλικών στην Αθήνα, γύρω από ολόκληρο τον χώρο.</h2>
          <p>
            Η Αφοί Δελή συνεργάζεται με αρχιτέκτονες, διακοσμητές και ιδιώτες, σε επιφάνειες, συστήματα μπάνιου και κουζίνες. Ο ρόλος της είναι και
            επιμελητικός και πρακτικός: στήνει την παλέτα, δοκιμάζει το δείγμα, λύνει τη λεπτομέρεια και συντονίζει την παραγγελία.
          </p>
          <Link className="button button-light" href={partnersHref}>
            Γνωρίστε τους συνεργάτες μας
          </Link>
        </div>
        <dl>
          {counts.map((count) => (
            <div key={count.label}>
              <dt>{pad2(count.value)}</dt>
              <dd>{count.label}</dd>
            </div>
          ))}
        </dl>
      </div>
      <BrandLine brands={brands} />
    </section>
  );
}
