// M-2, the statement (SITE_PLAN.md 3.5; deviation 5 in 3.8), on Home and on Product, once per page: inside .ad-wrap and
// .ad-cols, one centred block on columns 4 to 9 from 1024px and the full width below. In order: the eyebrow, which the
// lead rule needs, since it never stands alone (its word is an interface string for the page type); the statement in
// .ad-display, the page's h1 on Home and a paragraph on Product; an optional .ad-body-lg.ad-muted line; an optional
// centred row of one primary and one secondary action. On Home the block has the opener's padding, space-32 from
// 1024px, space-section from 600px and space-section-sm below, in place of the section gap above and below it
// (.site-flush on its wrap); on Product it takes the ordinary section rhythm and nothing more.
import type { ReactElement } from "react";
import { Button } from "@/components/ds/Button";
import { Eyebrow } from "@/components/ds/Eyebrow";
import { cx } from "@/components/ds/html";
import type { LinkView } from "@/components/ds/types";

export interface StatementActions {
  /** The view's one primary action. */
  readonly primary: LinkView;
  readonly secondary: LinkView;
}

export interface StatementProps {
  /** home: the page's h1, with the opener's padding; product: a paragraph in the section rhythm. */
  readonly page: "home" | "product";
  /** The page type's word, after the lead rule. */
  readonly eyebrow: string;
  readonly statement: string;
  /** One line under the statement. */
  readonly line?: string;
  readonly actions?: StatementActions;
  /**
   * The preview route's own: the statement as a paragraph on a page whose h1 is its own (/ds-preview/site), as
   * InfoPanel's heading option. Pages never set it.
   */
  readonly heading?: "h1" | "p";
}

export function Statement({ page, eyebrow, statement, line, actions, heading }: StatementProps): ReactElement {
  const home = page === "home";
  const Heading = heading ?? (home ? "h1" : "p");
  return (
    <div className={cx("ad-wrap", home && "site-flush")}>
      <div className="ad-cols">
        <div className={cx("site-statement", home && "site-statement--home")}>
          <Eyebrow>{eyebrow}</Eyebrow>
          <Heading className="ad-display">{statement}</Heading>
          {line ? <p className="ad-body-lg ad-muted">{line}</p> : null}
          {actions ? (
            <div className="ad-btnrow site-statement__actions">
              <Button variant="primary" href={actions.primary.href}>
                {actions.primary.label}
              </Button>
              <Button variant="secondary" href={actions.secondary.href}>
                {actions.secondary.label}
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
