// Home's dark company band (section.company-band of the design's Home page): the company paragraph with its button, three counts
// the site's own data gives (showrooms, categories, brands), and the grid of the brands' logos. The copy is the design's, in
// Greek: a draft for the client. The logo grid keeps the design's filter (a logo turned to paper on ink); a cell is a link only
// when the brand has a page. A brand with no logo file has no cell, and with no logo files at all the grid is left out.
import Link from "next/link";
import type { ReactElement } from "react";

export interface BandBrand {
  readonly id: string;
  readonly name: string;
  /** The brand's page, only when it exists. */
  readonly href?: string;
  /** The logo file's address. */
  readonly logo: string;
}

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
      {brands.length === 0 ? null : (
        <div className="fb-home-logos">
          <ul className="brand-logo-grid fb-home-logo-grid" aria-label="Brands">
            {brands.map((brand) => (
              <li key={brand.id}>
                {brand.href === undefined ? (
                  <div className="fb-home-logo">
                    <LogoImage brand={brand} />
                  </div>
                ) : (
                  <Link className="fb-home-logo" href={brand.href} aria-label={brand.name}>
                    <LogoImage brand={brand} />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function LogoImage({ brand }: { readonly brand: BandBrand }): ReactElement {
  // A plain img: the logo files are SVG or PNG of unknown size, drawn contained in the cell.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={brand.logo} alt={brand.name} loading="lazy" />;
}
