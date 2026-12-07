// The supplied logo, placed unchanged, as the original Logo README and its header and footer templates place it: the
// lockup follows the page's language and the ground under it, and is never redrawn, recoloured or typeset. In a header
// it is the link home, named by the link (tpl.header.logoLabel), so its image is decorative (alt=""); where it links
// nowhere, as in a footer, it is an image named by the lockup's text (tpl.footer.logoAlt). Both forms write the display
// size the original templates write; the component that places the logo sizes it with CSS (.ad-header__logo,
// .ad-footer__brand img), or gives the image the logo's own class, .ad-logo, at the header's width, as the password page
// does. The original templates load it at once (no loading attribute), so it is eager here too.
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { lockupFor, type LogoGround } from "./lockups";

/** The display size tpl.header and tpl.footer write for both lockups: size-logo-header (168px) wide, 41px tall. */
export const LOGO_DISPLAY_SIZE = { width: 168, height: 41 } as const;

interface LogoBaseProps {
  /** The ground under the logo: light (the default) takes the ink lockup, ink takes the paper one. */
  readonly ground?: LogoGround;
}

/** The header's logo: the link home. */
export interface LogoAsLinkProps extends LogoBaseProps {
  /** The home page's final address. */
  readonly href: string;
  /** The link's class in the component that places it: ad-header__logo. */
  readonly className?: string;
}

/** A logo that links nowhere, as in the footer. */
export interface LogoAsImageProps extends LogoBaseProps {
  readonly href?: undefined;
  /** The image's class, where no placing component sizes it: ad-logo. */
  readonly className?: string;
}

export type LogoProps = LogoAsLinkProps | LogoAsImageProps;

export function Logo(props: LogoProps): ReactElement {
  const t = useTranslations("tpl");
  const locale = useLocale();
  const lockup = lockupFor(locale, props.ground ?? "light");
  if (props.href === undefined) {
    return <Image className={props.className} src={lockup} alt={t("footer.logoAlt")} {...LOGO_DISPLAY_SIZE} loading="eager" />;
  }
  return (
    <Link className={props.className} href={props.href} aria-label={t("header.logoLabel")}>
      <Image src={lockup} alt="" {...LOGO_DISPLAY_SIZE} loading="eager" />
    </Link>
  );
}
