// The results of the search panel (the listbox of the original tpl.searchPanel, as its bindSearch fills it). Each group
// carries the name of its kind for assistive technology and shows it as a title that is hidden from it; each result
// is an option linking to its page: the thumbnail, or the grid icon when there is none, the name with the matched part
// underlined (<mark>, which the stylesheet underlines 2px, never colours), the line under it, and an arrow. When
// nothing matches, the query is repeated with a next step: check the spelling, or ask an adviser, which links to the
// enquiry the view gives. Under an empty field there is nothing: the original's hint names demo products and waits for
// the owner's confirmation (messages/register.json, template:searchPanel:hint).
//
// The thumbnail is next/image at its display size, 48 × 48 (.ad-search__thumb), and lazy: the index gives
// an image's address without its size, and the optimizer then serves a small file rather than the full photograph. The
// result links do not prefetch: they change with every key typed.
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { ariaFlag } from "@/components/ui/html";
import { Icon } from "@/components/ui/Icon";
import type { SearchEntry, SearchGroup, SearchKind } from "./search-index";
import { matchRange } from "./search-text";

/** The thumbnail's display size in pixels: the stylesheet draws .ad-search__thumb 48 × 48. */
export const SEARCH_THUMBNAIL_SIZE = 48;

/** The title of each kind's group, a key of tpl.searchPanel: the site's products are the original models and decors. */
const GROUP_TITLES = {
  brand: "groupBrands",
  collection: "groupCollections",
  product: "groupModels",
} as const satisfies Readonly<Record<SearchKind, string>>;

/** The id of the option at a position among all the results shown, as bindSearch writes it: the field's id, -opt-, the position. */
export function optionId(fieldId: string, position: number): string {
  return `${fieldId}-opt-${position}`;
}

export interface SearchResultsProps {
  /** The search field's id, which the options' ids extend. */
  readonly fieldId: string;
  /** The query as typed, repeated when nothing matches. */
  readonly query: string;
  /** The folded tokens of the query; the first is underlined in each name. */
  readonly tokens: readonly string[];
  readonly groups: readonly SearchGroup[];
  /** The position of the active option among all the results, or -1 for none. */
  readonly active: number;
  /** The enquiry that «ρωτήστε έναν σύμβουλο» leads to. */
  readonly adviserHref: string;
}

function Highlighted({ name, token }: { readonly name: string; readonly token: string | undefined }): ReactElement {
  const range = token === undefined ? null : matchRange(name, token);
  if (range === null) return <>{name}</>;
  const [start, end] = range;
  return (
    <>
      {name.slice(0, start)}
      <mark>{name.slice(start, end)}</mark>
      {name.slice(end)}
    </>
  );
}

function Thumbnail({ image }: { readonly image: string | null }): ReactElement {
  if (!image) {
    return (
      <span className="ad-search__thumb ad-search__thumb--empty">
        <Icon name="grid" className="ad-icon--sm" />
      </span>
    );
  }
  return <Image className="ad-search__thumb" src={image} alt="" width={SEARCH_THUMBNAIL_SIZE} height={SEARCH_THUMBNAIL_SIZE} />;
}

interface SearchOptionProps {
  readonly entry: SearchEntry;
  readonly id: string;
  readonly selected: boolean;
  readonly token: string | undefined;
}

function SearchOption({ entry, id, selected, token }: SearchOptionProps): ReactElement {
  return (
    <Link className="ad-search__option" role="option" id={id} aria-selected={ariaFlag(selected)} href={entry.href} prefetch={false}>
      <Thumbnail image={entry.image} />
      <span>
        <span className="ad-search__name">
          <Highlighted name={entry.name} token={token} />
        </span>
        <br />
        <span className="ad-search__meta">{entry.meta}</span>
      </span>
      <Icon name="arrow-right" className="ad-icon--sm" />
    </Link>
  );
}

function NoResults({ query, adviserHref }: { readonly query: string; readonly adviserHref: string }): ReactElement {
  const t = useTranslations("tpl.searchPanel");
  return (
    <p className="ad-search__status">
      <strong>{t("noResults", { query })}</strong>
      <br />
      {t.rich("noResultsHelp", {
        link: (chunks) => (
          <Link className="ad-link" href={adviserHref}>
            {chunks}
          </Link>
        ),
      })}
    </p>
  );
}

export function SearchResults({ fieldId, query, tokens, groups, active, adviserHref }: SearchResultsProps): ReactElement | null {
  const t = useTranslations("tpl.searchPanel");
  if (tokens.length === 0) return null;
  if (groups.length === 0) return <NoResults query={query.trim()} adviserHref={adviserHref} />;
  return (
    <>
      {groups.map((group) => (
        <div key={group.kind} className="ad-search__group" role="group" aria-label={t(GROUP_TITLES[group.kind])}>
          <p className="ad-search__group-title" aria-hidden="true">
            {t(GROUP_TITLES[group.kind])}
          </p>
          {group.entries.map((entry, index) => {
            const position = group.start + index;
            return (
              <SearchOption
                key={position}
                entry={entry}
                id={optionId(fieldId, position)}
                selected={position === active}
                token={tokens[0]}
              />
            );
          })}
        </div>
      ))}
    </>
  );
}
