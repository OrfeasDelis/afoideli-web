// The search panel's markup, after the original template (tpl.searchPanel): a visually hidden label, the field with its
// search icon and its clear button, the results (SearchResults), and a visually hidden polite status that announces the
// count (SearchStatus). The field is a combobox controlling the listbox: aria-expanded while there are results,
// aria-activedescendant naming the active option. SearchPanel gives it its state and its handlers.
//
// The field has no placeholder: the original's names demo products and a supplier, so it stays out of messages until
// the owner confirms it (messages/register.json, searchPh). Without one, the stylesheet never hides the clear button,
// whose rule waits for the placeholder to show.
import { useTranslations } from "next-intl";
import type { KeyboardEvent, ReactElement, Ref } from "react";
import { IconButton } from "@/components/ui/Button";
import { ariaFlag } from "@/components/ui/html";
import { Icon } from "@/components/ui/Icon";
import { optionId, SearchResults, type SearchResultsProps } from "./SearchResults";

export interface SearchPanelViewProps extends SearchResultsProps {
  readonly boxRef: Ref<HTMLDivElement>;
  readonly fieldRef: Ref<HTMLInputElement>;
  /** How many results are shown. */
  readonly count: number;
  readonly onQuery: (query: string) => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  readonly onClear: () => void;
}

/** The polite status, always rendered: nothing for an empty query, else the count, or that nothing matched. */
function SearchStatus({ tokens, count }: { readonly tokens: readonly string[]; readonly count: number }): ReactElement {
  const t = useTranslations("tpl.searchPanel");
  const status = (): string => {
    if (tokens.length === 0) return "";
    return count > 0 ? t("statusCount", { count }) : t("statusNone");
  };
  return (
    <p className="ad-sr" role="status" aria-live="polite">
      {status()}
    </p>
  );
}

export function SearchPanelView({
  boxRef,
  fieldRef,
  count,
  onQuery,
  onKeyDown,
  onClear,
  ...results
}: SearchPanelViewProps): ReactElement {
  const ds = useTranslations("ds");
  const t = useTranslations("tpl.searchPanel");
  const { fieldId, query, tokens, active } = results;
  const listId = `${fieldId}-list`;
  return (
    <div className="ad-search" ref={boxRef}>
      <label className="ad-sr" htmlFor={fieldId}>
        {ds("searchLabel")}
      </label>
      <div className="ad-search__field">
        <Icon name="search" />
        <input
          ref={fieldRef}
          className="ad-search__input"
          id={fieldId}
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={ariaFlag(count > 0)}
          aria-controls={listId}
          aria-activedescendant={active >= 0 ? optionId(fieldId, active) : undefined}
          autoComplete="off"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <IconButton icon="close" label={t("clear")} className="ad-search__clear" behaviour={{ onClick: onClear }} />
      </div>
      <div className="ad-search__results" id={listId} role="listbox" aria-label={ds("search")}>
        <SearchResults {...results} />
      </div>
      <SearchStatus tokens={tokens} count={count} />
    </div>
  );
}
