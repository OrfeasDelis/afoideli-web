// Home's showrooms (section.home-showrooms of the design's Home page): a compact heading and two cards, one for each showroom,
// each linking to the showroom's page. The card's small paragraph is the showroom's real address (the design's descriptive
// sentences are not facts the site holds). A showroom whose photograph has not been supplied shows the system's pending frame.
// Copy: the design's, in Greek, a draft for the client. The kicker and the link's words are messages (site.showrooms), which
// the collection pages' foot reads too (round 15).
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Plus } from "@/components/floor-bath/Plus";

export interface ShowroomCard {
  readonly id: string;
  readonly name: string;
  readonly address: readonly string[];
  readonly href: string;
  readonly photo: { readonly src: string; readonly width: number; readonly height: number } | null;
}

export function ShowroomsSection({ showrooms }: { readonly showrooms: readonly ShowroomCard[] }): ReactElement {
  const t = useTranslations("site.showrooms");
  return (
    <section className="home-showrooms rule fb-home-showrooms" aria-labelledby="home-showrooms-title">
      <div className="shell">
        <div className="compact-heading">
          <div>
            <p className="kicker">{t("destinations")}</p>
            <h2 id="home-showrooms-title">Δείτε το υλικό σε πραγματική κλίμακα.</h2>
          </div>
          <p>Και τα δύο showrooms προσφέρουν συμβουλευτική, δείγματα και άμεση πρόσβαση σε ολόκληρη τη βιβλιοθήκη προϊόντων.</p>
        </div>
        <div className="home-showroom-grid">
          {showrooms.map((room, index) => (
            <Link key={room.id} href={room.href}>
              <div className="image">
                {room.photo === null ? (
                  <div className="fb-home-pending" role="img" aria-label="Εικόνα σε αναμονή">
                    Εικόνα σε αναμονή
                  </div>
                ) : (
                  <Image src={room.photo.src} alt={`Το showroom στο ${room.name}`} width={room.photo.width} height={room.photo.height} sizes="(max-width: 760px) 100vw, 50vw" loading="lazy" />
                )}
              </div>
              <div>
                <span>{`Showroom ${String(index + 1).padStart(2, "0")}`}</span>
                <h3>{room.name}</h3>
                <p className="fb-home-showroom__address">{room.address.join(", ")}</p>
                <b>
                  {`${t("planVisit")} `}
                  <Plus />
                </b>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
