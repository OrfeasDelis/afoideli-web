// The Search preview (design-system/vendor/components/Search/preview.html): four panels with a query typed in (an
// unaccented «πετρα», a brand, the remote-search loading state, no result), then the empty field. The panels search the
// demo's index on the site's groups (brands, collections, products). On the English page the first query is «stone», as
// the English index has no Greek words to find. The loading state is the preview's own markup, since the site's search
// is local and has none; the empty field shows no hint, since the package's hint names demo products and a supplier and
// waits for the owner's wording.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Icon } from "@/components/ui/Icon";
import { SearchPanel } from "@/components/ui/Search";
import { searchPanelProps } from "../demo/props/search";
import { Across, DemoTitle, PreviewMain, StateCell } from "../parts";
import type { PreviewPageProps } from "../types";

/** The loading skeleton's rows, as the preview draws three. */
const SKELETON_ROWS = ["first", "second", "third"] as const;

/** The preview's loading state for a remote search: the field holding «Kron», three skeleton rows, «Αναζήτηση…». */
function LoadingPanel(): ReactElement {
  const ds = useTranslations("ds");
  return (
    <div className="ad-search">
      <div className="ad-search__field">
        <Icon name="search" />
        <input className="ad-search__input" type="search" value="Kron" aria-label={ds("search")} readOnly />
      </div>
      <div className="ad-search__results" aria-busy="true">
        <p className="ad-search__status">Αναζήτηση…</p>
        {SKELETON_ROWS.map((row) => (
          <div key={row} className="ad-search__option" style={{ cursor: "default" }}>
            <span className="ad-search__thumb" />
            <span style={{ display: "grid", gap: "6px" }}>
              <span className="ad-skeleton" style={{ width: "70%" }} />
              <span className="ad-skeleton" style={{ width: "45%", height: "10px" }} />
            </span>
            <span />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SearchPreview({ locale: lang }: PreviewPageProps): ReactElement {
  const first = lang === "el" ? { query: "πετρα", label: "Typing «πετρα» (no accent) finds «πέτρα»" } : { query: "stone", label: "Typing «stone» finds the stone looks" };
  return (
    <PreviewMain name="search" locale={lang}>
      <Across
        count={4}
        cells={[
          <StateCell key="accent" label={first.label}>
            <SearchPanel {...searchPanelProps([{ lang, query: first.query }])} />
          </StateCell>,
          <StateCell key="brand" label="Brand query: collections, models, brand">
            <SearchPanel {...searchPanelProps([{ lang, query: "kronos" }])} />
          </StateCell>,
          <StateCell key="loading" label="Loading (remote search only)">
            <LoadingPanel />
          </StateCell>,
          <StateCell key="none" label="No results: say so, suggest a next step">
            <SearchPanel {...searchPanelProps([{ lang, query: "Calacatta" }])} />
          </StateCell>,
        ]}
      />
      <DemoTitle above={40}>Empty query: a hint, not a wall of “popular” items we cannot rank</DemoTitle>
      <div style={{ maxWidth: "420px" }}>
        <SearchPanel {...searchPanelProps([{ lang }])} />
      </div>
    </PreviewMain>
  );
}
