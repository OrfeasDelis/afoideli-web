// The Footer preview (design-system/vendor/components/Footer/preview.html): the ink footer at the page's width, then in
// a 390px page, both in the page's language, with the system's own demo content (its footer line, categories, social
// links and showrooms; SITE_PLAN.md 1.2 decides what the site's footer keeps).
import type { ReactElement } from "react";
import { Footer } from "@/components/ds/Footer";
import { footerProps } from "../demo/props/footer";
import { DemoTitle, gap, languageName, NarrowPage, PreviewMain } from "../parts";
import type { PreviewPageProps } from "../types";

export function FooterPreview({ locale: lang }: PreviewPageProps): ReactElement {
  const props = footerProps([{ lang }]);
  const language = languageName(lang);
  return (
    <PreviewMain name="footer" locale={lang} flush>
      <div className="ad-wrap" style={{ paddingBlock: gap(24) }}>
        <DemoTitle>Desktop · {language}</DemoTitle>
      </div>
      <Footer {...props} />
      <div className="ad-wrap" style={{ paddingBlock: gap(24) }}>
        <DemoTitle>390px · {language}</DemoTitle>
        <NarrowPage width={390}>
          <Footer {...props} />
        </NarrowPage>
      </div>
    </PreviewMain>
  );
}
