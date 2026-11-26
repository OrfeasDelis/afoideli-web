// The enquiry form's request types, after the original template (tpl.enquiryForm): four choice cards in a fieldset
// whose legend asks «Τι χρειάζεστε;». Each card is a native radio inside its label, so the four are one radio group:
// Tab enters at the chosen one and arrow keys move and choose, as the browser gives every radio group. The stylesheet
// draws the chosen card from its checked radio (.ad-choice:has(input:checked)). The compact band of a record's page
// starts with none chosen; the site's form gives the first radio an id, which its error summary links to.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { ENQUIRY_TYPE_MESSAGES, ENQUIRY_TYPES, type EnquiryType } from "./types";

export interface RequestTypesProps {
  /** The chosen type, or null for none yet. */
  readonly chosen: EnquiryType | null;
  readonly onChoose: (type: EnquiryType) => void;
  /** The first radio's id, for a link to the group; the demonstration form writes none. */
  readonly firstId?: string;
}

export function RequestTypes({ chosen, onChoose, firstId }: RequestTypesProps): ReactElement {
  const t = useTranslations("tpl.enquiryForm");
  return (
    <fieldset className="ad-fieldset">
      <legend>{t("typeLegend")}</legend>
      <div className="ad-choices">
        {ENQUIRY_TYPES.map((type, index) => (
          <label key={type} className="ad-choice">
            <input type="radio" name="type" value={type} checked={type === chosen} onChange={() => onChoose(type)} id={index === 0 ? firstId : undefined} />
            <span className="ad-choice__title">{t(ENQUIRY_TYPE_MESSAGES[type].title)}</span>
            <span className="ad-choice__desc">{t(ENQUIRY_TYPE_MESSAGES[type].description)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
