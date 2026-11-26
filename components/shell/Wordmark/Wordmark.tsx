// The site's wordmark (Wordmark in the original layouts, design-system/floor-bath/vendor/_ds_nav.js, mark="image"): the
// supplied logo image, black on paper and white over a photograph or ink (`light`), placed unchanged. It is the link
// home, named by the link (aria-label), so its image is decorative (alt=""). Greek pages show the layouts' own files
// (public/floor-bath/logo-*.png, the Greek lockup); English pages the supplied Latin lockup
// (design-system/vendor/assets/Logos, afoideli-logo-en-*.svg: ink on paper, paper over a photograph), never redrawn or
// typeset, as the logo rules require. The Latin files are cut to their artwork, while the layouts' files carry a margin
// of their own: the stylesheet's .logo--latin gives the same margin, so the two lockups stand at one size.
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { lockupFor } from "@/components/ui/Logo/lockups";
import { useSiteLocale } from "@/components/site/i18n";
import { maxWidth, PHONE_MAX, sizes } from "@/components/site/widths";

/** The logo files' intrinsic size; the stylesheet's .logo img sets the displayed height. */
const LOGO_SIZE = { width: 1600, height: 396 } as const;
/**
 * The slot the wordmark fills: 38px tall, 28px below 761px (the stylesheet's .logo img), so 154px and 114px wide at the
 * files' ratio. Named, it lets the browser take a file of that width (or twice it on a dense screen); without it the
 * browser would take the optimizer's widest, 1,920px.
 */
export const WORDMARK_SIZES = sizes([[maxWidth(PHONE_MAX), "114px"]], "154px");
const LOGO_BLACK = "/floor-bath/logo-black.png";
const LOGO_WHITE = "/floor-bath/logo-white.png";

export interface WordmarkProps {
  /** The home page's final address. */
  readonly href: string;
  /** The white mark, for a ground that is a photograph or ink. */
  readonly light?: boolean;
}

export function Wordmark({ href, light = false }: WordmarkProps): ReactElement {
  const t = useTranslations("site.shell");
  const locale = useSiteLocale();
  const classes = ["logo", light ? "logo--light" : "", locale === "el" ? "" : "logo--latin"].filter(Boolean).join(" ");
  return (
    <Link className={classes} href={href} aria-label={t("logoLabel")}>
      {locale === "el" ? (
        <Image src={light ? LOGO_WHITE : LOGO_BLACK} alt="" {...LOGO_SIZE} sizes={WORDMARK_SIZES} priority />
      ) : (
        <Image src={lockupFor(locale, light ? "ink" : "light")} alt="" priority />
      )}
    </Link>
  );
}
