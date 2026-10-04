// The scaffolding of the system's previews (bundle.css section "previews": .ad-preview, .ad-demo-title, .ad-demo-row,
// .ad-state, .ad-frame), as each preview.html writes it around the templates it calls, for the preview pages of step
// 1.10. Three readings, each recorded in SITE_PLAN.md 4.7:
// - every gap a preview writes in pixels between its blocks is the spacing token of that size (56px, which has none,
//   is two tokens); the drawings inside a cell (the logo's guides, the search skeleton) keep the preview's pixels;
// - a fixed-width frame keeps its width up to the window's: where its column is narrower (342px at a 390px window), it
//   takes the preview's side margins, as much on each side; a narrow page keeps its width up to its column's
//   (max-width: 100%); so no preview scrolls sideways at 390px, and a 390px phone is 390px wide at a 390px window;
// - a grid the preview fixes at two, three or four columns (an inline --ad-cols) becomes the page's twelve columns from
//   1024px, one cell a row below (Across), since an inline column count cannot follow the container.
// Each page opens with a link back to the index, its component's name and the subtitle of the system's preview card.
import type { CSSProperties, ReactElement, ReactNode } from "react";
import { BackLink } from "@/components/ds/BackLink";
import type { Locale } from "@/i18n/routing";
import { previewHref, previewInfo, type PreviewName } from "./catalogue";

/** The previews' vertical gaps, by their pixels, as spacing tokens. */
const GAPS = {
  16: "var(--space-4)",
  24: "var(--space-6)",
  32: "var(--space-8)",
  40: "var(--space-10)",
  48: "var(--space-12)",
  56: "calc(var(--space-12) + var(--space-2))",
  64: "var(--space-16)",
  80: "var(--space-20)",
} as const;
export type PreviewGap = keyof typeof GAPS;

/** A gap of the previews as its token. */
export function gap(pixels: PreviewGap): string {
  return GAPS[pixels];
}

/** The name of the page's language, for a preview title that names the language its cells show. */
export function languageName(locale: Locale): "Greek" | "English" {
  return locale === "el" ? "Greek" : "English";
}

interface PreviewMainProps {
  readonly name: PreviewName;
  readonly locale: Locale;
  /** The preview's root has no padding (a page-width component such as the header or the footer). */
  readonly flush?: boolean;
  readonly children: ReactNode;
}

function PreviewHead({ name, locale }: Pick<PreviewMainProps, "name" | "locale">): ReactElement {
  const { title, subtitle } = previewInfo(name);
  return (
    <div className="ad-stack" style={{ marginBottom: GAPS[32] }}>
      <BackLink href={previewHref(locale)}>Previews</BackLink>
      <h1 className="ad-h1">{title}</h1>
      <p className="ad-body-sm ad-muted ad-measure">{subtitle}</p>
    </div>
  );
}

/** The page's main: the system's preview root (.ad-preview, or flush), opened by the preview's heading. */
export function PreviewMain({ name, locale, flush = false, children }: PreviewMainProps): ReactElement {
  if (flush) {
    return (
      <main id="main">
        <div className="ad-preview">
          <PreviewHead name={name} locale={locale} />
        </div>
        {children}
      </main>
    );
  }
  return (
    <main id="main" className="ad-preview">
      <PreviewHead name={name} locale={locale} />
      {children}
    </main>
  );
}

/** A preview's title over a demonstration (.ad-demo-title), with the gap above it that the preview writes. */
export function DemoTitle({ above, children }: { readonly above?: PreviewGap; readonly children: ReactNode }): ReactElement {
  return (
    <p className="ad-demo-title" style={above === undefined ? undefined : { marginTop: GAPS[above] }}>
      {children}
    </p>
  );
}

/** One documented state: its label, then the markup in that state (.ad-state). */
export function StateCell({ label, children }: { readonly label: string; readonly children: ReactNode }): ReactElement {
  return (
    <div className="ad-state">
      <span className="ad-state__label">{label}</span>
      {children}
    </div>
  );
}

/** A wrapping row of states (.ad-demo-row), aligned at the bottom where the preview aligns them so. */
export function DemoRow({ bottom = false, children }: { readonly bottom?: boolean; readonly children: ReactNode }): ReactElement {
  return (
    <div className="ad-demo-row" style={bottom ? { alignItems: "flex-end" } : undefined}>
      {children}
    </div>
  );
}

/**
 * A column of the page's twelve (.ad-cols > .ad-span-n, starting at .ad-start-n), as the preview places it. It takes
 * min-width: 0, so that a fixed-width frame or a wide table inside it narrows or scrolls inside the column instead of
 * widening the grid's one track past the window below 1024px; bundle.css leaves a column's minimum width automatic.
 */
export function Column({ span, start, style, children }: ColumnProps): ReactElement {
  return (
    <div className={start === undefined ? `ad-span-${span}` : `ad-span-${span} ad-start-${start}`} style={{ minWidth: 0, ...style }}>
      {children}
    </div>
  );
}

interface ColumnProps {
  readonly span: 3 | 4 | 5 | 6 | 7;
  readonly start?: 7;
  readonly style?: CSSProperties;
  readonly children: ReactNode;
}

const SPANS = { 2: 6, 3: 4, 4: 3 } as const;

/** Cells side by side from 1024px, `count` to a row of the page's twelve columns; one to a row below. */
export function Across({ count, cells }: { readonly count: keyof typeof SPANS; readonly cells: readonly ReactNode[] }): ReactElement {
  return (
    <div className="ad-cols">
      {cells.map((cell, index) => (
        <Column key={index} span={SPANS[count]}>
          {cell}
        </Column>
      ))}
    </div>
  );
}

/** The height of a frame's label (.ad-frame__label: 6px padding, a 16px line and its hairline), which the page below it leaves. */
const FRAME_LABEL_HEIGHT = "29px";

/** The preview's side margins (.ad-preview's padding), which a frame wider than its column takes. */
const PREVIEW_MARGIN = "var(--space-6)";

/**
 * A frame's width as the preview writes it, kept up to the window's. Where the column is narrower than the frame, the
 * frame moves into the preview's side margins, as much on each side, and spans at most the column and both margins,
 * which is the window; where the column is wide enough, it keeps its place at the column's start, as in the preview. In
 * a row of frames (the MobileNav phones) it does not shrink to its line either. The FilterBar phone's sheet needs 364px
 * in Greek (SITE_PLAN.md 4.7): in the 342px a 390px window leaves its column, its panel scrolled sideways in the frame.
 */
function frameWidth(width: number): CSSProperties {
  return {
    width: `${width}px`,
    maxWidth: `calc(100% + 2 * ${PREVIEW_MARGIN})`,
    marginLeft: `min(0px, max((100% - ${width}px) / 2, -1 * ${PREVIEW_MARGIN}))`,
    flexShrink: 0,
  };
}

interface FrameProps {
  /** The frame's width in pixels, as the preview writes it, kept up to the window's (frameWidth). */
  readonly width?: number;
  readonly height: number;
  readonly label?: string;
  /** The page inside the frame has the preview's 16px padding. */
  readonly padded?: boolean;
  readonly children: ReactNode;
}

/**
 * A device frame (.ad-frame) holding a page of its own, which the components inside respond to as their container. It
 * sits in a preview with side margins (PreviewMain, not flush), which a frame of a fixed width may take.
 */
export function Frame({ width, height, label, padded = false, children }: FrameProps): ReactElement {
  const frame: CSSProperties = { ...(width === undefined ? { maxWidth: "100%" } : frameWidth(width)), height: `${height}px` };
  const page: CSSProperties = {
    position: "relative",
    height: label === undefined ? "100%" : `calc(100% - ${FRAME_LABEL_HEIGHT})`,
    overflow: "hidden",
    padding: padded ? GAPS[16] : undefined,
  };
  return (
    <div className="ad-frame" style={frame}>
      {label !== undefined && <span className="ad-frame__label">{label}</span>}
      <div className="ad-page" style={page}>
        {children}
      </div>
    </div>
  );
}

interface NarrowPageProps {
  /** The page's width in pixels, as the preview writes it; it never exceeds the window. */
  readonly width: number;
  readonly bordered?: boolean;
  readonly padding?: string;
  readonly children: ReactNode;
}

/** A narrower page inside the preview (.ad-page at a fixed width), whose components respond to its width. */
export function NarrowPage({ width, bordered = false, padding, children }: NarrowPageProps): ReactElement {
  const style: CSSProperties = {
    width: `${width}px`,
    maxWidth: "100%",
    border: bordered ? "var(--border-hairline) solid var(--color-border-subtle)" : undefined,
    padding,
  };
  return (
    <div className="ad-page" style={style}>
      {children}
    </div>
  );
}
