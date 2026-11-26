// The SiteHeader preview (design-system/vendor/components/SiteHeader/preview.html): the package's header with
// «Προϊόντα» current, then with its products panel open (clicked open once the page has loaded, as the preview's script
// opens it), then with «Εταιρεία» current, then in a 768px page, where it shows the logo, search, the saved list and
// the menu. It is the package's own header (components/ui/SiteHeader); the site's pages draw theirs from
// components/shell. Every header is in the page's language and lockup; its count is the visitor's saved list (none on a
// first visit), where the preview's script writes 2. The headers' saved-list and menu buttons name drawers that the
// page does not hold, as in the package's preview, so a caption under each header names them as the header labels them
// and says that here they do nothing: the content rules want every control to work or to state its limitation next to
// it.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { siteHeaderProps } from "../demo/props/site-header";
import { DemoTitle, gap, languageName, NarrowPage, PreviewMain } from "../parts";
import { PreviewClick } from "../PreviewScripts";
import type { PreviewPageProps } from "../types";

/** The products panel's button in the header's navigation. */
const PRODUCTS_BUTTON = ".ad-header__nav button.ad-navlink";

/** Room for the open products panel below its header, as the preview gives it. */
const PANEL_ROOM = "560px";

function Title({ above, children }: { readonly above: 24 | 40; readonly children: string }): ReactElement {
  return (
    <div className="ad-wrap" style={{ paddingTop: gap(above) }}>
      <DemoTitle>{children}</DemoTitle>
    </div>
  );
}

/** What the header's saved-list and menu buttons do on this page, by the labels the header gives them. */
function HeaderNote(): ReactElement {
  const ds = useTranslations("ds");
  return (
    <div className="ad-wrap">
      <p className="ad-caption" style={{ marginTop: gap(16) }}>
        «{ds("shortlist")}» and «{ds("menu")}» open the saved list and the mobile navigation, which this page does not hold,
        so here they do nothing.
      </p>
    </div>
  );
}

export function SiteHeaderPreview({ locale: lang }: PreviewPageProps): ReactElement {
  const language = languageName(lang);
  const lockup = lang === "el" ? "Greek" : "Latin";
  return (
    <PreviewMain name="site-header" locale={lang} flush>
      <Title above={24}>{`Default · ${language} · Products is the current section (2px rule, the logo device)`}</Title>
      <SiteHeader {...siteHeaderProps([{ lang, active: "products", count: 2 }])} />
      <HeaderNote />
      <Title above={40}>Products expanded: every category one click away, no images, no counts</Title>
      <PreviewClick target={PRODUCTS_BUTTON} style={{ position: "relative", minHeight: PANEL_ROOM }}>
        <SiteHeader {...siteHeaderProps([{ lang, active: "products", expanded: true, count: 2 }])} />
      </PreviewClick>
      <HeaderNote />
      <Title above={24}>{`${language} (${lockup} lockup, same structure)`}</Title>
      <SiteHeader {...siteHeaderProps([{ lang, active: "company" }])} />
      <HeaderNote />
      <Title above={40}>Below 1024px container width: logo, search, shortlist, menu</Title>
      <div className="ad-wrap">
        <NarrowPage width={768} bordered>
          <SiteHeader {...siteHeaderProps([{ lang, count: 2 }])} />
        </NarrowPage>
      </div>
      <HeaderNote />
      <div style={{ height: gap(40) }} />
    </PreviewMain>
  );
}
