// The enquiry form's request types (tpl.enquiryForm; EnquiryForm README, Anatomy): four choice cards in a fieldset
// whose legend asks «Τι χρειάζεστε;». Each card is a native radio inside its label, so the four are one radio group:
// Tab enters at the chosen one and arrow keys move and choose, as the browser gives every radio group. bundle.css
// draws the chosen card from its checked radio (.ad-choice:has(input:checked)).
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { ENQUIRY_TYPE_MESSAGES, ENQUIRY_TYPES, type EnquiryType } from "./types";

export interface RequestTypesProps {
  readonly chosen: EnquiryType;
  readonly onChoose: (type: EnquiryType) => void;
}

export function RequestTypes({ chosen, onChoose }: RequestTypesProps): ReactElement {
  const t = useTranslations("tpl.enquiryForm");
  return (
    <fieldset className="ad-fieldset">
      <legend>{t("typeLegend")}</legend>
      <div className="ad-choices">
        {ENQUIRY_TYPES.map((type) => (
          <label key={type} className="ad-choice">
            <input type="radio" name="type" value={type} checked={type === chosen} onChange={() => onChoose(type)} />
            <span className="ad-choice__title">{t(ENQUIRY_TYPE_MESSAGES[type].title)}</span>
            <span className="ad-choice__desc">{t(ENQUIRY_TYPE_MESSAGES[type].description)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
