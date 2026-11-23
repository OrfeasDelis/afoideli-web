// Home's showrooms (section.home-showrooms of the design's Home page): a compact heading and two cards, one for each showroom,
// each linking to the showroom's page. The card's small paragraph is the showroom's real address (the design's descriptive
// sentences are not facts the site holds). A showroom whose photograph has not been supplied shows the system's pending frame.
// Copy: the design's, in the page's language, a draft for the client (messages, site.home). The kicker and the link's words are
// messages (site.showrooms), which the collection pages' foot reads too (round 15).
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { showroomNumber } from "@/components/prototype/ShowroomEntry";
import { Go } from "@/components/floor-bath/Mark";
import { maxWidth, PHONE_MAX, sizes } from "@/components/site/widths";

/** A showroom's photograph slot: the page's width on a phone, half of it from 761px. */
const SHOWROOM_SIZES = sizes([[maxWidth(PHONE_MAX), "100vw"]], "50vw");

export interface ShowroomCard {
  readonly id: string;
  readonly name: string;
  readonly address: readonly string[];
  readonly href: string;
  readonly photo: { readonly src: string; readonly width: number; readonly height: number } | null;
}

export function ShowroomsSection({ showrooms }: { readonly showrooms: readonly ShowroomCard[] }): ReactElement {
  const t = useTranslations("site.showrooms");
  const home = useTranslations("site.home");
  const common = useTranslations("site.common");
  const ds = useTranslations("ds");
  return (
    <section className="home-showrooms rule fb-home-showrooms" aria-labelledby="home-showrooms-title">
      <div className="shell">
        <div className="compact-heading">
          <div>
            <p className="kicker">{t("destinations")}</p>
            <h2 id="home-showrooms-title">{home("showroomsTitle")}</h2>
          </div>
          <p>{home("showroomsText")}</p>
        </div>
        <div className="home-showroom-grid">
          {showrooms.map((room, index) => (
            <Link key={room.id} href={room.href}>
              <div className="image">
                {room.photo === null ? (
                  <div className="fb-home-pending" role="img" aria-label={ds("imagePending")}>
                    {ds("imagePending")}
                  </div>
                ) : (
                  <Image
                    src={room.photo.src}
                    alt={common("showroomAlt", { name: room.name })}
                    width={room.photo.width}
                    height={room.photo.height}
                    sizes={SHOWROOM_SIZES}
                    loading="lazy"
                  />
                )}
              </div>
              <div>
                <span>{common("showroomNumber", { number: showroomNumber(index) })}</span>
                <h3>{room.name}</h3>
                <p className="fb-home-showroom__address">{room.address.join(", ")}</p>
                <b>
                  {t("planVisit")} <Go />
                </b>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
