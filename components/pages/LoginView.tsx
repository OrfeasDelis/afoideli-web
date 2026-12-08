// The password page (app/[locale]/login/page.tsx; lib/security/password-gate.ts), drawn as the site's error page without
// its frame is (components/site/FramelessError.tsx): inside .ad-page, in the page's margin, from the site's own classes
// and components alone. No header, menu, footer or search, whose links would all lead back here, and no record of the
// catalogue. It is not free of facts about the business, though: like every page, its payload carries the showrooms'
// names and phones and the company's email, which the locale layout gives the error page (app/[locale]/layout.tsx,
// getErrorContact), as afoideli.gr shows them. In order: the supplied logo of the page's language at the header's width
// (.ad-logo), an image named by its lockup's text since it links nowhere; the page's one h1; one line of what to do; the
// form, a plain HTML post to the page's own address (the proxy reads it, so it works with scripts off), holding the
// error summary after a refused password, the password field with its visible label and the one filled button; and the
// language switch, «EL» and «EN», between the two password pages, each carrying where the visitor was going. The
// page's words are in messages (site.login).
import { useTranslations } from "next-intl";
import type { CSSProperties, ReactElement } from "react";
import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/Feedback";
import { LanguageLinks } from "@/components/ui/Footer";
import { Logo } from "@/components/ui/Logo";
import type { Translate } from "@/components/site/i18n";
import type { Locale } from "@/lib/content/constants";
import { loginAddress, type LoginProblem } from "@/lib/security/login-address";
import { LoginErrorSummary } from "./LoginErrorSummary";

const TITLE_ID = "login-title";
const FIELD_ID = "login-password";
const ERROR_ID = "login-password-error";
/** The field holds any password SITE_PASSWORD takes: 256 characters, two UTF-16 units each at most. */
const FIELD_MAX_LENGTH = 512;
/** The words of each problem, under site.login. */
const PROBLEM_WORDS: Readonly<Record<LoginProblem["kind"], string>> = { empty: "errorEmpty", password: "errorPassword", locked: "errorLocked" };
/**
 * The language switch's own class shows it from 1024px only, in the header's bar; the original mobile navigation shows it
 * in its own column by display (components/ui/MobileNav), and so does this page, at the column's edge.
 */
const LANGUAGES_STYLE: CSSProperties = { display: "inline-flex", marginInline: 0 };

export interface LoginViewProps {
  readonly locale: Locale;
  /** Where the visitor was going, as the page's address carries it once checked; null for Home in either language. */
  readonly next: string | null;
  /** What went wrong with the last submission, or null. */
  readonly problem: LoginProblem | null;
}

/**
 * What went wrong, and how to put it right, in the page's language. A lock-out names no time to wait: the right password
 * passes at once, locked out or not (lib/security/password-gate.ts).
 */
export function loginMessage(t: Translate, problem: LoginProblem): string {
  return t(PROBLEM_WORDS[problem.kind]);
}

export function LoginView({ locale, next, problem }: LoginViewProps): ReactElement {
  const t = useTranslations("site.login");
  const message = problem === null ? null : loginMessage(t, problem);
  return (
    <main id="main" className="site-main">
      <div className="ad-wrap ad-stack">
        <Logo className="ad-logo" />
        <h1 className="ad-h1" id={TITLE_ID}>
          {t("title")}
        </h1>
        <p className="ad-body-lg ad-measure">{t("lead")}</p>
        <form className="ad-form ad-measure" method="post" action={loginAddress(locale, next)} noValidate aria-labelledby={TITLE_ID}>
          {message === null ? null : <LoginErrorSummary fieldId={FIELD_ID} message={message} />}
          <div className="ad-field">
            <label className="ad-field__label" htmlFor={FIELD_ID}>
              {t("password")}
            </label>
            <input
              className="ad-input"
              id={FIELD_ID}
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={FIELD_MAX_LENGTH}
              aria-invalid={message === null ? undefined : "true"}
              aria-describedby={message === null ? undefined : ERROR_ID}
            />
            <FieldError id={ERROR_ID} message={message ?? ""} hidden={message === null} />
          </div>
          <div className="ad-btnrow">
            <Button type="submit" variant="primary" size="lg">
              {t("submit")}
            </Button>
          </div>
        </form>
        <div className="ad-lang" style={LANGUAGES_STYLE}>
          <LanguageLinks hrefs={{ el: loginAddress("el", next), en: loginAddress("en", next) }} />
        </div>
      </div>
    </main>
  );
}
