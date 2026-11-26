"use client";
// The summary of a configuration: the image of what is chosen, the model's name, the supplier's code with its finish
// code, the choices, what is included and what is sold separately, the documents, and the two actions: save the
// selection to the list with every choice, and ask about it with every choice attached to the enquiry form. A polite
// status line announces the configuration after each change. No price and no availability appear, by the content
// rules: availability is confirmed in answer to the enquiry.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Button } from "@/components/ui/Button";
import { Downloads } from "@/components/ui/Downloads";
import { prefillEnquiry } from "@/components/ui/EnquiryForm";
import { Icon } from "@/components/ui/Icon";
import { Media, SIZES_THIRD } from "@/components/ui/Media";
import { SaveToggle } from "@/components/ui/SaveButton";
import { ConfigReadout } from "@/components/templates/detail";
import { SUMMARY_ID, type SummaryView } from "./types";

export interface SummaryProps {
  readonly summary: SummaryView;
}

export interface DocumentsProps {
  readonly summary: SummaryView;
  /** The address of the enquiry form on the page. */
  readonly enquiryHref: string;
}

/** An isolated product sits in the gallery frame, 4:5; a scene takes the frame of its own orientation. */
function frameOf({ image, imageMode }: SummaryView): "4x5" | "3x2" {
  return imageMode === "context" && image !== null && image.width >= image.height ? "3x2" : "4x5";
}

export function Summary({ summary }: SummaryProps): ReactElement {
  const t = useTranslations("site.configurator");
  const { title, code } = summary;
  const ask = (): void => {
    prefillEnquiry({ type: "info", context: [summary.enquiry], focus: true });
  };
  return (
    <div className="site-config__summary" id={SUMMARY_ID}>
      <p className="ad-sr" role="status">
        {code === null ? title : `${title}, ${code}`}
      </p>
      <figure key={summary.image?.src ?? "none"} className="site-config__stage">
        <Media image={summary.image} ratio={frameOf(summary)} contain={summary.imageMode === "isolated"} eager sizes={SIZES_THIRD} />
        <figcaption className="ad-figcaption">
          <p className="ad-caption">{summary.caption}</p>
        </figcaption>
      </figure>
      <div className="site-config__id">
        <p className="type-brand-label">{summary.brand}</p>
        <h2 className="type-h2">{title}</h2>
        <p className="type-body">{summary.kind}</p>
        {code === null ? null : (
          <p className="site-config__code type-body">
            {`${t("code")} `}
            <span className="ad-tech">{code}</span>
          </p>
        )}
      </div>
      <ConfigReadout entries={summary.rows} />
      {summary.lists.map((list) => (
        <section key={list.id} aria-labelledby={`site-config-${list.id}`}>
          <h3 id={`site-config-${list.id}`} className="type-h3">
            {list.title}
          </h3>
          <ul className="site-config__list type-body">
            {list.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
      {summary.notes.map((note) => (
        <p key={note} className="site-config__note ad-caption">
          <Icon name="info" className="ad-icon--sm" />
          <span>{t("notInSource", { note })}</span>
        </p>
      ))}
      <div className="site-config__actions">
        <SaveToggle variant="secondary" block item={summary.save} />
        <Button variant="primary" size="lg" block behaviour={{ onClick: ask }}>
          {t("askAbout")}
        </Button>
      </div>
    </div>
  );
}

/**
 * The documents, a sibling of the steps and the summary in the configurator's grid, so that on a phone they follow the
 * steps and from 1024px they sit under the summary, in its column (the stylesheet's grid places them).
 */
export function Documents({ summary, enquiryHref }: DocumentsProps): ReactElement {
  const t = useTranslations("site.configurator");
  return (
    <section className="site-config__documents" aria-labelledby="site-config-documents">
      <h3 id="site-config-documents" className="type-h3">
        {t("documents")}
      </h3>
      <Downloads items={summary.downloads} enquiryHref={enquiryHref} />
    </section>
  );
}
