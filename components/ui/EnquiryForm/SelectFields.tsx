// The enquiry form's two selects, side by side, after the original template (tpl.enquiryForm): the showroom, from the
// showroom records then «Όποιο εξυπηρετεί», and who is asking. The showroom select is the form's to change, since an
// enquiry action may choose a showroom. In the demonstration form the role select keeps the template's options, whose
// value is their words; the site's form gives each role its id as its value, which the server checks against the
// list, and keeps the role a visitor chose on a page rendered after a submit made without scripts; there each select
// names its error line.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Icon } from "@/components/ui/Icon";
import { ENQUIRY_ROLES, type EnquiryRole } from "@/lib/mail/rules";
import { ANY_SHOWROOM, describedBy, type FieldState } from "./form-state";
import { FieldMessage } from "./TextField";
import type { EnquiryShowroom } from "./types";

/** The template's roles, in its order, as tpl.enquiryForm.<key> in messages. */
const ROLES = ["roleHomeowner", "roleDesigner", "roleEngineer", "roleHotel", "roleOther"] as const;

const ROLE_KEYS: Readonly<Record<EnquiryRole, (typeof ROLES)[number]>> = {
  homeowner: "roleHomeowner",
  designer: "roleDesigner",
  engineer: "roleEngineer",
  hotel: "roleHotel",
  other: "roleOther",
};

/** The site's form's selects: role ids as values, the role chosen before, and each select's check. */
export interface LiveSelects {
  readonly role: string;
  readonly showroomState: FieldState;
  readonly roleState: FieldState;
}

export interface SelectFieldsProps {
  /** The two selects' ids, which their labels name. */
  readonly roomId: string;
  readonly roleId: string;
  readonly showrooms: readonly EnquiryShowroom[];
  /** The chosen showroom's id, or ANY_SHOWROOM. */
  readonly showroom: string;
  readonly onShowroomChange: (showroom: string) => void;
  /** The site's form; the demonstration form when not given. */
  readonly live?: LiveSelects;
}

/** A select's error line and its aria attributes, in the site's form. */
function selectCheck(id: string, state: FieldState | undefined): { readonly error: string; readonly aria: Readonly<Record<string, string | undefined>> } {
  const error = `${id}-error`;
  return { error, aria: { "aria-describedby": describedBy([], error, state), "aria-invalid": state?.invalid ? "true" : undefined } };
}

export function SelectFields({ roomId, roleId, showrooms, showroom, onShowroomChange, live }: SelectFieldsProps): ReactElement {
  const t = useTranslations("tpl.enquiryForm");
  const room = selectCheck(roomId, live?.showroomState);
  const role = selectCheck(roleId, live?.roleState);
  return (
    <div className="ad-form__row ad-form__row--2">
      <div className="ad-field">
        <label className="ad-field__label" htmlFor={roomId}>
          {t("showroom")}
        </label>
        <div className="ad-select ad-select--block">
          <select id={roomId} name="showroom" value={showroom} onChange={(event) => onShowroomChange(event.currentTarget.value)} {...(live ? room.aria : {})}>
            {showrooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name}
              </option>
            ))}
            <option value={ANY_SHOWROOM}>{t("showroomAny")}</option>
          </select>
          <Icon name="chevron-down" />
        </div>
        {live ? <FieldMessage id={room.error} state={live.showroomState} /> : null}
      </div>
      <div className="ad-field">
        <label className="ad-field__label" htmlFor={roleId}>
          {t("role")}
        </label>
        <div className="ad-select ad-select--block">
          {live ? (
            <select id={roleId} name="role" defaultValue={live.role === "" ? undefined : live.role} {...role.aria}>
              {ENQUIRY_ROLES.map((id) => (
                <option key={id} value={id}>
                  {t(ROLE_KEYS[id])}
                </option>
              ))}
            </select>
          ) : (
            <select id={roleId} name="role">
              {ROLES.map((key) => (
                <option key={key}>{t(key)}</option>
              ))}
            </select>
          )}
          <Icon name="chevron-down" />
        </div>
        {live ? <FieldMessage id={role.error} state={live.roleState} /> : null}
      </div>
    </div>
  );
}
