// The search's site differences, step 1.9 (site-markup.ts lists them all). Each change first checks that it finds what
// it changes:
// - the field's placeholder, «π.χ. Pierre Vive, νιπτήρας, Kronos», names demo products and a supplier; it stays out of
//   messages until the client confirms it, so the site's field has none (DECISIONS.md 1.6; register searchPh);
// - the hint the system's behaviour writes under an empty field names them too, and is left out for the same reason
//   (register template:searchPanel:hint): the empty field has no results and no hint;
// - a thumbnail is next/image at its display size, 48 × 48 (bundle.css .ad-search__thumb), lazy (chrome.ts);
// - one result is announced in the singular, «1 αποτέλεσμα», where the system writes «1 αποτελέσματα» (register
//   template:searchPanel:statusCount, the plural messages hold in its place).
import { createTranslator } from "next-intl";
import { SEARCH_THUMBNAIL_SIZE } from "@/components/ui/Search";
import type { Lang } from "../harness.ts";
import { editMarkup } from "../markup.ts";
import { registeredText } from "@/components/ds-preview/demo/words";
import { systemWord } from "../register.ts";
import { MESSAGES } from "../render-react.tsx";
import { withSizedThumbnails } from "./chrome.ts";

/** The system's hint under an empty field, which the site leaves out until the client confirms it. */
function systemHint(lang: Lang): string {
  return registeredText("template:searchPanel:hint", lang);
}

/** The system's search field without its placeholder. Throws unless there is one field, with the system's placeholder. */
export function withoutPlaceholder(html: string, lang: Lang): string {
  return editMarkup(html, (fragment) => {
    const fields = [...fragment.querySelectorAll(".ad-search__input")];
    const placeholder = systemWord(lang, "searchPh");
    if (fields.length !== 1 || fields[0]?.getAttribute("placeholder") !== placeholder) {
      throw new Error(`Expected one search field with the placeholder «${placeholder}»: ${html.slice(0, 160)}`);
    }
    fields[0].removeAttribute("placeholder");
  });
}

/** The system's results without the hint under an empty field. Throws unless the results hold exactly that hint. */
export function withoutHint(html: string, lang: Lang): string {
  return editMarkup(html, (fragment) => {
    const results = [...fragment.querySelectorAll(".ad-search__results")];
    const hint = results[0]?.firstElementChild;
    if (results.length !== 1 || results[0]?.childElementCount !== 1 || !hint?.matches(".ad-search__status")) {
      throw new Error(`Expected the results to hold only the system's hint: ${html.slice(0, 160)}`);
    }
    if (hint.textContent !== systemHint(lang)) throw new Error(`Expected the hint «${systemHint(lang)}», found «${hint.textContent ?? ""}»`);
    hint.remove();
  });
}

/**
 * The system's search with one result announced in the singular, as messages word it; any other count, and «Κανένα
 * αποτέλεσμα», read as the system writes them. Throws unless the panel has one status line.
 */
export function withSingularCount(html: string, lang: Lang): string {
  return editMarkup(html, (fragment) => {
    const statuses = [...fragment.querySelectorAll('.ad-search > [role="status"]')];
    const [status] = statuses;
    if (statuses.length !== 1 || status === undefined) throw new Error(`Expected one search status line: ${html.slice(0, 160)}`);
    if (status.textContent !== registeredText("template:searchPanel:statusCount", lang, { count: "1" })) return;
    const t = createTranslator({ locale: lang, messages: MESSAGES[lang], namespace: "tpl.searchPanel" });
    status.textContent = t("statusCount", { count: 1 });
  });
}

/** The system's search markup with every site difference above made; `hint` when the system shows its hint. */
export function siteSearchMarkup(html: string, lang: Lang, { hint }: { readonly hint: boolean }): string {
  const site = withSingularCount(withSizedThumbnails(withoutPlaceholder(html, lang), "img.ad-search__thumb", SEARCH_THUMBNAIL_SIZE), lang);
  return hint ? withoutHint(site, lang) : site;
}
