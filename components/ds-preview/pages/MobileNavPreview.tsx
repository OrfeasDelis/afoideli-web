// The MobileNav preview (design-system/vendor/components/MobileNav/preview.html): three 390px phones. The closed page,
// with the header's menu button; the navigation open, «Προϊόντα» expanded; and a live page whose menu button opens the
// navigation, in its preview form (inline, so it stays inside its frame). The header's count is the visitor's saved
// list (none on a first visit), where the preview writes 1. The page title inside the phones is a paragraph styled as
// the h1 style (.ad-h1), so that the preview page keeps one h1, its own. As in the package's preview, only the live
// phone's menu button has a drawer to open: the closed phone's names one the page does not hold, the open phone's none,
// and no phone holds a saved list. The caption under the phones names those buttons as the header labels them and says
// that here they do nothing: the content rules want every control to work or to state its limitation next to it.
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { BackLink } from "@/components/ui/BackLink";
import { MobileNav } from "@/components/ui/MobileNav";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { demoImage } from "../demo/assets";
import { categoryLabel, required, type Lang } from "../demo/data";
import { backLinkProps } from "../demo/props/back-link";
import { mobileNavProps } from "../demo/props/mobile-nav";
import { siteHeaderProps } from "../demo/props/site-header";
import { pierreVive } from "../demo/records";
import { Frame, gap, PreviewMain } from "../parts";
import type { PreviewPageProps } from "../types";

/** A collection page on a phone, as the preview draws it: the header, the back link, the title and the hero. */
function PhonePage({ lang, drawerId }: { readonly lang: Lang; readonly drawerId: string }): ReactElement {
  const hero = required(demoImage(required(pierreVive.media.hero, "pierre-vive media.hero").src, ""), "pierre-vive hero image");
  return (
    <>
      <SiteHeader {...siteHeaderProps([{ lang, active: "products", count: 1, drawerId }])} />
      <div className="ad-wrap" style={{ paddingTop: gap(16) }}>
        <BackLink {...backLinkProps([categoryLabel("tiles", lang)])} />
        <p className="ad-h1" style={{ marginTop: "var(--space-2)" }}>
          Pierre Vive
        </p>
        <p className="ad-body-sm ad-muted">Kronos · Όψη φυσικής πέτρας</p>
      </div>
      <Image
        src={hero.src}
        width={hero.width}
        height={hero.height}
        alt=""
        style={{ width: "100%", height: "auto", marginTop: gap(16), aspectRatio: "var(--aspect-gallery)", objectFit: "cover" }}
      />
    </>
  );
}

export function MobileNavPreview({ locale: lang }: PreviewPageProps): ReactElement {
  const ds = useTranslations("ds");
  return (
    <PreviewMain name="mobile-nav" locale={lang}>
      <div style={{ display: "flex", gap: gap(32), flexWrap: "wrap", alignItems: "flex-start" }}>
        <Frame width={390} height={780} label="Closed: menu button top right, 44px targets">
          <PhonePage lang={lang} drawerId="nav-live" />
        </Frame>
        <Frame width={390} height={780} label="Open: Products expanded, focus moves into the panel">
          <SiteHeader {...siteHeaderProps([{ lang, count: 1 }])} />
          <MobileNav {...mobileNavProps([{ lang, inline: true, open: true, productsOpen: true, id: "nav-open" }])} />
        </Frame>
        <Frame width={390} height={780} label="Live: press the menu button (Esc or scrim closes)">
          <PhonePage lang={lang} drawerId="nav-live2" />
          <MobileNav {...mobileNavProps([{ lang, inline: true, id: "nav-live2" }])} />
        </Frame>
      </div>
      <p className="ad-caption" style={{ marginTop: gap(16) }}>
        The live phone&apos;s «{ds("menu")}» opens its navigation. «{ds("menu")}» in the closed and the open phone, and «{ds("shortlist")}»
        in all three, have no drawer to open on this page, so here they do nothing.
      </p>
    </PreviewMain>
  );
}
