// The search's results page (BR-02, wave 8; the owner's answer: «a results page with every match»), /search?q=… and
// /en/search?q=…, built from what the site's pages already are: the page hero with the breadcrumb, the count and the query
// as its kicker and the page's one h1; a search form of the system's field and button in the hero's deck, which works
// without scripts (GET, the query in q); then a section for each kind that has matches, in the document's order (brands,
// collections, products), headed as the brand pages head theirs (the count over the h2), its cards those the listings draw:
// the brand directory's cells, the collection cards, the model cards. A group shows its first eight, then the rest behind
// the listings' «Εμφάνιση όλων (n)», a native disclosure that opens without scripts. A query that finds nothing says so in
// the system's own words for its search (tpl.searchPanel), with its link to a visit. The page is never indexed.
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement, ReactNode } from "react";
import { Button } from "@/components/ds/Button";
import { firstOf, ShowAllRest } from "@/components/floor-bath/collection/shared/ShowAllRest";
import { BrandDirectory } from "@/components/floor-bath/pages/BrandDirectory";
import { SectionHeading } from "@/components/floor-bath/pages/SectionHeading";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SiteMain } from "@/components/site/Rhythm";
import { unitOf } from "@/components/site/i18n";
import { countLabel } from "@/components/site/count-label";
import { pageHref } from "./nav";
import type { SearchResults } from "./search-results";
import { homeTrail } from "./trails";

const QUERY_FIELD_ID = "search-page-query";

/** A group's cards: the first eight in a grid, the rest in a second grid behind «Εμφάνιση όλων (n)». */
function Grid({ cards, grid }: { readonly cards: readonly ReactElement[]; readonly grid: "collections" | "models" }): ReactElement {
  const { first, rest } = firstOf(cards);
  return (
    <>
      <div className={`ad-grid ad-grid--${grid}`}>{first}</div>
      {rest.length === 0 ? null : (
        <ShowAllRest count={cards.length}>
          <div className={`ad-grid ad-grid--${grid}`}>{rest}</div>
        </ShowAllRest>
      )}
    </>
  );
}

function Group({ id, kicker, title, children }: { readonly id: string; readonly kicker: string; readonly title: string; readonly children: ReactNode }): ReactElement {
  return (
    <section className="shell fb-brand-section" aria-labelledby={id}>
      <SectionHeading id={id} kicker={kicker} title={title} />
      {children}
    </section>
  );
}

export function SearchResultsView({ results }: { readonly results: SearchResults }): ReactElement {
  const { locale, query, total } = results;
  const ds = useTranslations("ds");
  const shell = useTranslations("site.shell");
  const common = useTranslations("site.common");
  const units = useTranslations("site.units");
  const page = useTranslations("site.searchPage");
  const panel = useTranslations("tpl.searchPanel");
  const asked = query !== "";
  const resultsHref = pageHref("search", locale);
  return (
    <SiteMain>
      <PageHero variant="split" trail={homeTrail(locale, common)} kicker={asked ? page("kicker", { count: total, query }) : undefined} title={ds("search")}>
        <form className="ad-form" role="search" action={resultsHref} method="get">
          <div className="ad-field">
            <label className="ad-field__label" htmlFor={QUERY_FIELD_ID}>
              {ds("searchLabel")}
            </label>
            <input className="ad-input" id={QUERY_FIELD_ID} type="search" name="q" defaultValue={query} placeholder={shell("searchPlaceholder")} autoComplete="off" />
          </div>
          <Button type="submit" variant="primary">
            {ds("search")}
          </Button>
        </form>
      </PageHero>
      {asked && total === 0 ? (
        <section className="shell fb-brand-section">
          <p>{panel("noResults", { query })}</p>
          <p>
            {panel.rich("noResultsHelp", {
              link: (chunks) => (
                <Link className="ad-link" href={pageHref("contact", locale)}>
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </section>
      ) : null}
      {results.brands.length === 0 ? null : (
        <>
          {/* The brand directory is its own region, named «Brands»: its heading stands before it, not in a second region of that name. */}
          <div className="shell fb-brand-section">
            <SectionHeading id="search-brands" kicker={countLabel(results.brands.length, unitOf(units, "brands"))} title={common("brands")} />
          </div>
          <BrandDirectory brands={results.brands} />
        </>
      )}
      {results.collections.length === 0 ? null : (
        <Group id="search-collections" kicker={countLabel(results.collections.length, unitOf(units, "collections"))} title={common("collections")}>
          <Grid cards={results.collections.map((card, index) => card(index < 3))} grid="collections" />
        </Group>
      )}
      {results.products.length === 0 ? null : (
        <Group id="search-products" kicker={countLabel(results.products.length, unitOf(units, "products"))} title={common("products")}>
          <Grid cards={results.products} grid="models" />
        </Group>
      )}
    </SiteMain>
  );
}
