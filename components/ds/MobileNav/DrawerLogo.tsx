// The logo in the mobile navigation's head (tpl.mobileNav; Logo README): the ink lockup of the page's language, placed
// unchanged and decorative (alt=""), since the dialog is named «Μενού» and the header behind it holds the logo link
// home. It is size-logo-min wide, the Logo README's smallest digital width, below which the lockup's light top line
// breaks up on 1× screens; tpl.mobileNav writes 120px, below it (DECISIONS.md 1.7, open points). Its height follows the
// artwork. It loads at once, as the template's image does; it is the header logo's file.
import Image from "next/image";
import { useLocale } from "next-intl";
import type { CSSProperties, ReactElement } from "react";
// The bare lockup, not the Logo port's link or image: the drawer sizes it to size-logo-min.
import { lockupFor } from "@/components/ds/Logo";

const STYLE: CSSProperties = { width: "var(--size-logo-min)", height: "auto" };

export function DrawerLogo(): ReactElement {
  const locale = useLocale();
  return <Image src={lockupFor(locale, "light")} alt="" loading="eager" style={STYLE} />;
}
