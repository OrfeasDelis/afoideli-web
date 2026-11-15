// The photograph under a lab head (.lab-hero-media): it covers its frame from a chosen position, or sits contained on stone
// for an isolated product. The credit capsule is drawn only where the source records a credit; without an image the
// system's placeholder shows.
import Image from "next/image";
import type { ReactElement } from "react";
import { Media } from "@/components/ds/Media";
import type { ImageView } from "@/components/ds/types";

export interface HeroMediaProps {
  readonly image: ImageView;
  /** What the capsule says, when the source records a credit. */
  readonly credit?: string;
  readonly contain?: boolean;
}

export function HeroMedia({ image, credit, contain = false }: HeroMediaProps): ReactElement {
  if (image === null) return <Media image={null} ratio="wide" />;
  return (
    <figure className={`lab-hero-media${contain ? " contain" : ""}`}>
      <Image
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        sizes="(min-width: 1560px) 1460px, 100vw"
        loading="eager"
        style={image.position ? { objectPosition: image.position } : undefined}
      />
      {credit === undefined || credit === "" ? null : <figcaption className="lab-credit">{credit}</figcaption>}
    </figure>
  );
}
