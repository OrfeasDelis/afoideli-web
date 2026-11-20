// The brand directory of the Brands page (section.brand-directory of the design's Brands page): one cell for each brand, three
// across, with the logo in the contained well, the number, the categories the business carries it in, and the name. A brand
// without a logo file has no well (A-10): its name is stated once, as the cell's heading, never typed again in an empty well.
// A cell is a link only where the brand has a page; the others are plain cells.
import { getImageProps } from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Plus } from "@/components/floor-bath/Plus";

export interface DirectoryBrand {
  readonly id: string;
  readonly name: string;
  /** The categories line in the page's language, «Πλακάκια · Terrazzo», or "". */
  readonly line: string;
  /** The logo file's address, when one is supplied. */
  readonly logo?: string;
  /** The brand's page, only when it exists. */
  readonly href?: string;
}

const pad2 = (n: number): string => String(n).padStart(2, "0");

/** A well is at most 300px wide: a raster logo is served at that width and twice it, never at its file's 2,048px. */
const LOGO_WIDTH = 300;

function logoSource(src: string): { readonly src: string; readonly srcSet?: string } {
  if (src.toLowerCase().endsWith(".svg")) return { src };
  const { props } = getImageProps({ src, alt: "", width: LOGO_WIDTH, height: LOGO_WIDTH });
  return props.srcSet === undefined ? { src: props.src } : { src: props.src, srcSet: props.srcSet };
}

function Cell({ brand, index, total }: { readonly brand: DirectoryBrand; readonly index: number; readonly total: number }): ReactElement {
  const t = useTranslations("site.common");
  return (
    <>
      {brand.logo === undefined ? null : (
        <div className="brand-card-logo fb-brand-logo" aria-hidden="true">
          {/* A plain img: the logo files are SVG or PNG of unknown size, drawn contained in the well; a raster file goes
              through the image optimizer at the well's width (A-28), an SVG as it is (the optimizer serves none). */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" loading="lazy" {...logoSource(brand.logo)} />
        </div>
      )}
      <div className="brand-card-copy">
        <div className="brand-card-meta">
          <span>{`${pad2(index + 1)} / ${pad2(total)}`}</span>
          <span>{brand.line}</span>
        </div>
        <h2>{brand.name}</h2>
        {brand.href === undefined ? null : (
          <span className="brand-card-link">
            {t("viewPage")}{" "}
            <b>
              <Plus />
            </b>
          </span>
        )}
      </div>
    </>
  );
}

export function BrandDirectory({ brands }: { readonly brands: readonly DirectoryBrand[] }): ReactElement {
  const t = useTranslations("site.common");
  return (
    <section className="shell brand-directory fb-brand-directory" aria-label={t("brands")}>
      {brands.map((brand, index) =>
        brand.href === undefined ? (
          <div key={brand.id} className="brand-card fb-brand-card fb-brand-card--static">
            <Cell brand={brand} index={index} total={brands.length} />
          </div>
        ) : (
          <Link key={brand.id} className="brand-card fb-brand-card" href={brand.href}>
            <Cell brand={brand} index={index} total={brands.length} />
          </Link>
        ),
      )}
    </section>
  );
}
