// The Floor + Bath wordmark (Wordmark in the system's _ds_nav.js, mark="image"): the supplied logo image, black on paper and
// white over a photograph or ink (`light`), placed unchanged. It is the link home, named by the link (aria-label), so its
// image is decorative (alt="").
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";

/** The logo files' intrinsic size; .logo img in floor-bath.css sets the displayed height. */
const LOGO_SIZE = { width: 1600, height: 396 } as const;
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
  return (
    <Link className={light ? "logo logo--light" : "logo"} href={href} aria-label={t("logoLabel")}>
      <Image src={light ? LOGO_WHITE : LOGO_BLACK} alt="" {...LOGO_SIZE} priority />
    </Link>
  );
}
