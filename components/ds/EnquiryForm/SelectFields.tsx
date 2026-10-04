// The enquiry form's two selects, side by side (tpl.enquiryForm; EnquiryForm README, Anatomy): the showroom, from the
// showroom records then «Όποιο εξυπηρετεί», and who is asking. The showroom select is the form's to change, since an
// enquiry action may choose a showroom; the role select keeps the template's options, whose value is their words.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Icon } from "@/components/ds/Icon";
import { ANY_SHOWROOM } from "./form-state";
import type { EnquiryShowroom } from "./types";

/** The template's roles, in its order, as tpl.enquiryForm.<key> in messages. */
const ROLES = ["roleHomeowner", "roleDesigner", "roleEngineer", "roleHotel", "roleOther"] as const;

export interface SelectFieldsProps {
  /** The two selects' ids, which their labels name. */
  readonly roomId: string;
  readonly roleId: string;
  readonly showrooms: readonly EnquiryShowroom[];
  /** The chosen showroom's id, or ANY_SHOWROOM. */
  readonly showroom: string;
  readonly onShowroomChange: (showroom: string) => void;
}

export function SelectFields({ roomId, roleId, showrooms, showroom, onShowroomChange }: SelectFieldsProps): ReactElement {
  const t = useTranslations("tpl.enquiryForm");
  return (
    <div className="ad-form__row ad-form__row--2">
      <div className="ad-field">
        <label className="ad-field__label" htmlFor={roomId}>
          {t("showroom")}
        </label>
        <div className="ad-select ad-select--block">
          <select id={roomId} name="showroom" value={showroom} onChange={(event) => onShowroomChange(event.currentTarget.value)}>
            {showrooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name}
              </option>
            ))}
            <option value={ANY_SHOWROOM}>{t("showroomAny")}</option>
          </select>
          <Icon name="chevron-down" />
        </div>
      </div>
      <div className="ad-field">
        <label className="ad-field__label" htmlFor={roleId}>
          {t("role")}
        </label>
        <div className="ad-select ad-select--block">
          <select id={roleId} name="role">
            {ROLES.map((role) => (
              <option key={role}>{t(role)}</option>
            ))}
          </select>
          <Icon name="chevron-down" />
        </div>
      </div>
    </div>
  );
}
