// The top of a brand's page (section.brand-profile-hero of the design's Brand Profile): the breadcrumb, the heading grid (the logo
// in its well when a file exists, the categories line over the name, the summary), the wide photograph, and the fact rail. Only
// what the page's data states is passed in: a missing part is left out, never filled.
import Image from "next/image";
import type { ReactElement, ReactNode } from "react";
import { Breadcrumb } from "@/components/floor-bath/Breadcrumb";
import type { Trail } from "@/components/floor-bath/PageHero";

export interface BrandFact {
  readonly label: string;
  readonly value: string;
}

export interface BrandProfileHeroProps {
  readonly trail: Trail;
  readonly name: string;
  readonly kicker?: string;
  readonly deck?: string;
  readonly logo?: string;
  readonly image?: { readonly src: string; readonly width: number; readonly height: number; readonly alt: string; readonly position?: string } | null;
  readonly facts: readonly BrandFact[];
  /** The page's call to action, after the deck. */
  readonly children?: ReactNode;
}

export function BrandProfileHero({ trail, name, kicker, deck, logo, image, facts, children }: BrandProfileHeroProps): ReactElement {
  return (
    <section className="brand-profile-hero fb-brand-hero">
      <div className="shell">
        <Breadcrumb items={trail} current={name} />
        <div className={logo === undefined ? "brand-profile-heading fb-brand-hero__heading fb-brand-hero__heading--no-mark" : "brand-profile-heading fb-brand-hero__heading"}>
          {logo === undefined ? null : (
            <div className="brand-profile-mark">
              {/* A plain img: the logo files are SVG or PNG of unknown size, drawn contained. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo} alt="" />
            </div>
          )}
          <div>
            {kicker === undefined || kicker === "" ? null : <p className="kicker">{kicker}</p>}
            <h1>{name}</h1>
          </div>
          {deck === undefined && children === undefined ? null : (
            <div className="fb-brand-hero__deck">
              {deck === undefined ? null : <p>{deck}</p>}
              {children}
            </div>
          )}
        </div>
        {image === null || image === undefined ? null : (
          <figure className="brand-profile-image fb-brand-hero__image">
            <Image src={image.src} alt={image.alt} width={image.width} height={image.height} sizes="100vw" priority style={image.position === undefined ? undefined : { objectPosition: image.position }} />
          </figure>
        )}
        {facts.length === 0 ? null : (
          <dl className="brand-fact-rail fb-brand-hero__facts">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
