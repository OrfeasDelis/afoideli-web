// The logo in the mobile navigation's head (the original tpl.mobileNav): the ink lockup of the page's language, placed
// unchanged and decorative (alt=""), since the dialog is named «Μενού» and the header behind it holds the logo link
// home. It is size-logo-min wide, the Logo README's smallest digital width, below which the lockup's light top line
// breaks up on 1× screens; the original template writes 120px, below that minimum, so here the drawer departs from it.
// Its height follows the artwork. It loads at once, as the template's image does; it is the header logo's file.
import Image from "next/image";
import { useLocale } from "next-intl";
import type { CSSProperties, ReactElement } from "react";
// The bare lockup, not Logo's link or image: the drawer sizes it to size-logo-min.
import { lockupFor } from "@/components/ui/Logo";

const STYLE: CSSProperties = { width: "var(--size-logo-min)", height: "auto" };

export function DrawerLogo(): ReactElement {
  const locale = useLocale();
  return <Image src={lockupFor(locale, "light")} alt="" loading="eager" style={STYLE} />;
}
