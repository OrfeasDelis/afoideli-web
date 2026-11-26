// The Logo preview (design-system/vendor/components/Logo/preview.html): the supplied lockups on paper and on ink, the
// clear space, the minimum sizes and two grounds. LogoZone shows the page's own lockup (Greek on Greek pages, Latin on
// English pages, components/ui/Logo/lockups.ts), so each page shows two of the preview's four lockup cells, and the
// clear space is measured on that lockup's own proportions. The guide lines take the error role's red, the base red the
// preview names directly. The preview's two misuse cells that stretch and recolour the logo are left out: the brand
// rules forbid stretching or recolouring it, even to show what not to do.
import type { StaticImageData } from "next/image";
import Image from "next/image";
import type { ReactElement } from "react";
import { Icon } from "@/components/ui/Icon";
import { LogoZone, lockupFor, type LogoGround } from "@/components/ui/Logo";
import type { Locale } from "@/i18n/routing";
import { demoImage } from "../demo/assets";
import { required } from "../demo/data";
import { pierreVive } from "../demo/records";
import { Across, Column, DemoRow, DemoTitle, gap, PreviewMain, StateCell } from "../parts";
import type { PreviewPageProps } from "../types";

/** The preview's lockup cells, by the page's language: the label it gives each, and the width it draws it at. */
const LOCKUP_CELLS: Readonly<Record<Locale, readonly { readonly label: string; readonly ground: LogoGround; readonly width: number }[]>> = {
  el: [
    { label: "Greek, ink on paper (default on GR pages)", ground: "light", width: 280 },
    { label: "Greek, paper on ink", ground: "ink", width: 280 },
  ],
  en: [
    { label: "Latin, ink on paper (EN pages)", ground: "light", width: 266 },
    { label: "Latin, paper on ink", ground: "ink", width: 266 },
  ],
};

/** The clear-space drawing's logo width, and the share of the logo's height that X is (Logo README: 0.35). */
const CLEAR_SPACE_WIDTH = 360;
const X_SHARE = 0.354;
/** Where the preview's horizontal guide sits, as a share of the logo's height below X. */
const GUIDE_SHARE = 0.53;

const GUIDE = "var(--color-feedback-error)";

function ClearSpace({ lockup }: { readonly lockup: StaticImageData }): ReactElement {
  const height = (CLEAR_SPACE_WIDTH * lockup.height) / lockup.width;
  const x = Math.round(height * X_SHARE);
  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <LogoZone width={CLEAR_SPACE_WIDTH} clearSpace={x} guide />
      <span className="ad-caption" style={{ position: "absolute", left: "4px", top: "4px" }}>
        X
      </span>
      <span className="ad-caption" style={{ position: "absolute", right: "6px", bottom: "4px" }}>
        X
      </span>
      <span style={{ position: "absolute", left: `${x}px`, top: 0, width: "1px", height: `${x}px`, background: GUIDE }} />
      <span style={{ position: "absolute", right: 0, top: `${x + height * GUIDE_SHARE}px`, width: `${x}px`, height: "1px", background: GUIDE }} />
    </div>
  );
}

interface GroundProps {
  readonly tag: string;
  readonly good: boolean;
  readonly photo: string;
  readonly position: string;
  readonly logo: StaticImageData;
  readonly place: { readonly left: string; readonly top: string };
}

/** A ground cell: a photograph covering a 4:3 frame, with the logo placed on it, under a do or don't tag. */
function Ground({ tag, good, photo, position, logo, place }: GroundProps): ReactElement {
  const image = required(demoImage(photo, ""), `the photograph ${photo}`);
  return (
    <div className="ad-dodont">
      <span className={good ? "ad-dodont__tag" : "ad-dodont__tag ad-dodont__tag--dont"}>
        <Icon name={good ? "check" : "close"} className="ad-icon--sm" />
        {tag}
      </span>
      <div style={{ position: "relative", aspectRatio: "4 / 3", overflow: "hidden" }}>
        <Image
          src={image.src}
          width={image.width}
          height={image.height}
          alt=""
          style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: position }}
        />
        <Image src={logo} alt="" style={{ position: "absolute", ...place, width: "150px", height: "auto" }} />
      </div>
    </div>
  );
}

/** The preview's sizes: the desktop header's, the mobile header's, and the digital minimum. */
const SIZES = [
  { label: "168px · desktop header", width: 168 },
  { label: "136px · mobile header", width: 136 },
  { label: "128px · digital minimum", width: 128 },
] as const;

function ClearSpaceAndSizes({ locale }: { readonly locale: Locale }): ReactElement {
  return (
    <div className="ad-cols" style={{ marginTop: gap(48) }}>
      <Column span={6}>
        <DemoTitle>Clear space: X = height of the “o” in floor (0.35 × logo height)</DemoTitle>
        <ClearSpace lockup={lockupFor(locale, "light")} />
        <p className="ad-body-sm ad-measure" style={{ marginTop: "var(--space-3)" }}>
          At the 168px header width X is 14px. Nothing (text, icons, image edges) enters the zone. The rule is part of the letter f:
          never separate, recolour or shorten it.
        </p>
      </Column>
      <Column span={6}>
        <DemoTitle>Minimum size (proposed)</DemoTitle>
        <DemoRow bottom>
          {SIZES.map(({ label, width }) => (
            <StateCell key={label} label={label}>
              <LogoZone width={width} />
            </StateCell>
          ))}
        </DemoRow>
        <p className="ad-body-sm ad-measure" style={{ marginTop: "var(--space-3)" }}>
          Below 128px the light top line loses its strokes on 1× screens. Print minimum 30&nbsp;mm wide (the business card uses 40&nbsp;mm).
          There is no compact mark or favicon in the supplied files: it is listed as a missing asset, not drawn here.
        </p>
      </Column>
    </div>
  );
}

function Grounds({ locale }: { readonly locale: Locale }): ReactElement {
  const media = pierreVive.media;
  return (
    <Across
      count={4}
      cells={[
        <Ground
          key="calm"
          tag="Paper logo on a calm, dark area"
          good
          photo={required(media.bath, "pierre-vive media.bath").src}
          position="50% 30%"
          logo={lockupFor(locale, "ink")}
          place={{ left: "20px", top: "20px" }}
        />,
        <Ground
          key="busy"
          tag="Ink logo over a busy photograph"
          good={false}
          photo={required(media.hero, "pierre-vive media.hero").src}
          position="50% 40%"
          logo={lockupFor(locale, "light")}
          place={{ left: "30%", top: "42%" }}
        />,
      ]}
    />
  );
}

export function LogoPreview({ locale }: PreviewPageProps): ReactElement {
  return (
    <PreviewMain name="logo" locale={locale}>
      <DemoTitle>Lockups (retained: supplied artwork, never redrawn)</DemoTitle>
      <DemoRow>
        {LOCKUP_CELLS[locale].map(({ label, ground, width }) => (
          <StateCell key={label} label={label}>
            <LogoZone ground={ground} width={width} />
          </StateCell>
        ))}
      </DemoRow>
      <ClearSpaceAndSizes locale={locale} />
      <DemoTitle above={48}>Backgrounds and misuse</DemoTitle>
      <Grounds locale={locale} />
    </PreviewMain>
  );
}
