// The system's information panel, tpl.infoPanel in bundle.js (InfoPanel README; bundle.css .ad-info): beside the
// gallery on the system's model page, the model's identity (brand, name as the page's h1, programme and function, a
// summary of at most two sentences), what tells it apart as a check list, its documented options as swatch groups, the
// contextual actions (one primary «Ζητήστε πληροφορίες για Highline», the text save button, the visit link) and the
// availability note in the brand book's words. SITE_PLAN.md 3.4: the site does not use it as a panel; the product
// page's title row takes its heading and the finishes section its parts. It is a server component: the option groups
// and the save button are the client SwatchGroup and SaveToggle (step 1.9).
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import type { SavedItem } from "@/components/ui/behaviour";
import { ArrowLink, EnquiryAction } from "@/components/ui/Button";
import { AvailabilityNotice } from "@/components/ui/Feedback";
import { Icon } from "@/components/ui/Icon";
import { SaveToggle } from "@/components/ui/SaveButton";
import { SwatchGroup, type SwatchGroupFields } from "@/components/ui/Swatch";

export interface InfoPanelProps {
  /** The manufacturer's name, as it writes it. */
  readonly brand: string;
  /** The model's name, exactly as the manufacturer writes it. */
  readonly name: string;
  /** The name the primary action uses, when shorter: the system's «Highline» for «Dave Cabinet Highline». */
  readonly actionName?: string;
  /** The programme the model belongs to («Kover Bathroom»); it comes before the function line. */
  readonly programme?: string;
  /** The function line, what the model is and how it is installed, in the page's language. */
  readonly type: string;
  /** At most two sentences, in the page's language. */
  readonly summary: string;
  /** What tells the model apart, as the source states it, in the page's language. */
  readonly features: readonly string[];
  /** The documented options, each group with its legend from content («Επένδυση»); the template has one. */
  readonly optionGroups: readonly SwatchGroupFields[];
  /** What the save button saves: the model, its image and its selection, plus its page (SITE_PLAN.md 3.9). */
  readonly item: SavedItem;
  /** The enquiry form's address: the primary action is then a link to it (SITE_PLAN.md 3.9), else the system's button. */
  readonly enquiryHref?: string;
  /** The visit link's address: the enquiry form with the showroom request preset. */
  readonly visitHref: string;
  /**
   * The element that carries the name: the page's h1, as on the system's model page (the default); or, on a preview
   * page whose h1 is its own, a paragraph styled as one, so that the page keeps one h1 (SITE_PLAN.md 4.7). A preview's
   * option, as SaveButton's `state`; pages never set it.
   */
  readonly heading?: "h1" | "p";
}

/** The space the template writes above the summary (the value of space-2). */
const SUMMARY_STYLE = { marginTop: "8px" } as const;

type InfoHeadProps = Pick<InfoPanelProps, "brand" | "name" | "programme" | "type" | "summary" | "heading">;

/** The model's identity: the brand, the name, the programme and function line, and the summary. */
function InfoHead({ brand, name, programme, type, summary, heading: Heading = "h1" }: InfoHeadProps): ReactElement {
  return (
    <div className="ad-info__head">
      <p className="ad-brand-label">{brand}</p>
      <Heading className="ad-h1">{name}</Heading>
      <p className="ad-info__programme">{programme ? `${programme} · ${type}` : type}</p>
      <p className="ad-body-lg" style={SUMMARY_STYLE}>
        {summary}
      </p>
    </div>
  );
}

export function InfoPanel({
  brand,
  name,
  actionName,
  programme,
  type,
  summary,
  features,
  optionGroups,
  item,
  enquiryHref,
  visitHref,
  heading,
}: InfoPanelProps): ReactElement {
  const ds = useTranslations("ds");
  const t = useTranslations("tpl.infoPanel");
  return (
    <div className="ad-info">
      <InfoHead brand={brand} name={name} programme={programme} type={type} summary={summary} heading={heading} />
      <ul className="ad-features">
        {features.map((feature, index) => (
          <li key={index}>
            <Icon name="check" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
      {optionGroups.map((group, index) => (
        <SwatchGroup key={index} {...group} />
      ))}
      <div className="ad-actions">
        <EnquiryAction variant="primary" size="lg" block enquiryHref={enquiryHref}>
          {t("askAbout", { name: actionName ?? name })}
        </EnquiryAction>
        <SaveToggle variant="secondary" block item={item} />
        <ArrowLink href={visitHref}>{ds("visit")}</ArrowLink>
      </div>
      <AvailabilityNotice />
    </div>
  );
}
