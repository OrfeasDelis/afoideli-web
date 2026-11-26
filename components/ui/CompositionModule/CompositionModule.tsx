// Composition module: a programme sold as compositions, not as a grid of codes, after the original template
// (tpl.composition in design-system/vendor/components/bundle.js). The photograph (wide from 1024px, 4:5 below) with
// «Στη φωτογραφία» (Shown) under it; the programme's brand, name and summary; its key facts (SpecTable's compact
// KeyFacts); what it can integrate (not what is included); the schematic front view drawn from the manufacturer's
// dimensions, with its caption; the manufacturer's drawing, never cropped; and the actions: «Συζητήστε το έργο σας»,
// then save. Only the component gallery draws it, and its save button is markup that nothing wires: the site's kitchen
// collections have their own layout (components/templates/collection/kitchen).
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Button, EnquiryAction } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Media, SIZES_FULL } from "@/components/ui/Media";
import { Shown, type ShownItem } from "@/components/ui/Shown";
import { KeyFacts, type KeyFact } from "@/components/ui/SpecTable";
import type { ImageView } from "@/components/ui/types";
import { ModulesDrawing, type ModulesDrawingProps } from "./ModulesDrawing";

/** The manufacturer's drawing of the composition and its credit line (content, as every caption is). */
export interface CompositionDrawing {
  readonly image: NonNullable<ImageView>;
  readonly caption: string;
}

/**
 * A programme as a view gives it, under the original package's names (design-system/vendor/components/index.d.ts,
 * Programme), in one language.
 */
export interface CompositionModuleProps extends ModulesDrawingProps {
  /** The programme's id; the module is named by its heading, whose id is `${id}-t`. */
  readonly id: string;
  readonly brand: string;
  readonly name: string;
  /** One paragraph. */
  readonly summary: string;
  /** The key facts: unit widths, height and depth, structure, cladding, as the source states them. */
  readonly facts: readonly KeyFact[];
  /** What the programme can integrate («Ψησταριά», «Νεροχύτης»…), shown as chips. */
  readonly integrates: readonly string[];
  /** What the photograph shows, by role («Στη φωτογραφία»), in its caption; none leaves the caption empty. */
  readonly shown?: readonly ShownItem[];
  readonly media: {
    /** The photograph of the composition, with its chosen position; null shows the placeholder. */
    readonly hero: ImageView;
    /** The manufacturer's drawing; left out when the programme has none. */
    readonly drawing?: CompositionDrawing;
  };
  /** The caption under the front view: what it is drawn from and which totals are calculated (content). */
  readonly note: string;
  /**
   * Where «Συζητήστε το έργο σας» leads: the enquiry form with the project request preset. Without it the action is a
   * plain button, which does nothing until a behaviour wires it.
   */
  readonly enquiryHref?: string;
  /** The name's heading level: h2 as the original has it, h1 where the module is the page's own subject. */
  readonly headingLevel?: "h1" | "h2";
}

type ProgrammeProps = Pick<CompositionModuleProps, "brand" | "name" | "summary" | "facts" | "integrates" | "enquiryHref" | "headingLevel"> & {
  /** The heading's id, which names the section. */
  readonly headingId: string;
};
type FrontViewProps = ModulesDrawingProps & Pick<CompositionModuleProps, "note"> & {
  readonly drawing?: CompositionDrawing;
};

/** The drawing's frame, as the template styles it: the column's width, its own height, a hairline round it. */
const DRAWING_STYLE = { width: "100%", height: "auto", border: "1px solid var(--color-border-subtle)" } as const;

function Programme({ headingId, brand, name, summary, facts, integrates, enquiryHref, headingLevel = "h2" }: ProgrammeProps): ReactElement {
  const ds = useTranslations("ds");
  const Heading = headingLevel;
  const t = useTranslations("tpl.composition");
  return (
    <div className="ad-stack" style={{ "--ad-stack": "16px" }}>
      <Eyebrow>{t("eyebrow")}</Eyebrow>
      <p className="ad-brand-label">{brand}</p>
      <Heading className={headingLevel === "h1" ? "ad-h1" : "ad-h2"} id={headingId}>
        {name}
      </Heading>
      <p className="ad-body-lg">{summary}</p>
      <KeyFacts rows={facts} compact />
      <div>
        <p className="ad-label" style={{ marginBottom: "8px" }}>
          {t("integrates")}
        </p>
        <ul className="ad-pills">
          {integrates.map((item) => (
            <li key={item} className="ad-chip ad-chip--static">
              {item}
            </li>
          ))}
        </ul>
      </div>
      <div className="ad-actions" style={{ marginTop: "24px" }}>
        <EnquiryAction variant="primary" size="lg" enquiryHref={enquiryHref}>
          {ds("discussProject")}
        </EnquiryAction>
        <Button variant="secondary" icon="save" pressed={false}>
          {ds("save")}
        </Button>
      </div>
    </div>
  );
}

function FrontView({ composition, dims, note, drawing }: FrontViewProps): ReactElement {
  const t = useTranslations("tpl.composition");
  return (
    <div className="ad-stack" style={{ "--ad-stack": "16px" }}>
      <p className="ad-label">{t("inPhotograph")}</p>
      <div className="ad-modules-wrap" tabIndex={0} role="region" aria-label={t("frontView")}>
        <ModulesDrawing composition={composition} dims={dims} />
      </div>
      <p className="ad-caption">{note}</p>
      {drawing && (
        <figure style={{ marginTop: "16px" }}>
          <Image
            src={drawing.image.src}
            alt={drawing.image.alt}
            width={drawing.image.width}
            height={drawing.image.height}
            loading="lazy"
            style={DRAWING_STYLE}
          />
          <figcaption className="ad-caption" style={{ marginTop: "6px" }}>
            {drawing.caption}
          </figcaption>
        </figure>
      )}
    </div>
  );
}

export function CompositionModule(props: CompositionModuleProps): ReactElement {
  const { id, shown = [], media, composition, dims, note, ...programme } = props;
  const headingId = `${id}-t`;
  return (
    <section className="ad-composition" aria-labelledby={headingId}>
      <figure>
        <Media image={media.hero} ratio="wide" sizes={SIZES_FULL} />
        <figcaption className="ad-figcaption">
          <Shown items={shown} />
        </figcaption>
      </figure>
      <div className="ad-composition__grid">
        <Programme headingId={headingId} {...programme} />
        <FrontView composition={composition} dims={dims} note={note} drawing={media.drawing} />
      </div>
    </section>
  );
}
