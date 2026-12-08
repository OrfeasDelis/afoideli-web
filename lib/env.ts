// The environment, validated with Zod at the boundary. SITE_URL is the site's origin, required in production for
// absolute canonical, hreflang and sitemap addresses; SITE_STAGE is review by default; CONTENT_SOURCE names the adapter
// (json is the only one); DS_PREVIEW turns the preview route on, by default in the review stage only, and never in
// production, where the route would show review-only supplier imagery.
//
// The agent API (lib/agent-api, docs/agent-api.md) and the site password of the browser's own prompt (proxy.ts) are set
// by SHA-256 digests only, never by a key or a password: AGENT_API_KEY_SHA256 and OWNER_API_KEY_SHA256 (with neither,
// the API answers 404), SITE_ACCESS_PASSWORD_SHA256 (unset, the site is open) and SITE_ACCESS_SUPERVISOR_SHA256, which npm
// run serve sets for its own checks of a new server process and nobody else should. AGENT_DATA_DIR moves the API's data
// folder (by default <project>/.agent-data). An invalid digest is reported without the value it was given: the usual
// mistake is to paste the key or the password itself, which must not reach a log.
//
// SITE_PASSWORD is the other way to close the site: the password of its own password page (lib/security/password-gate.ts),
// which the owner makes with npm run agent:keygen -- --password-page and types into the host's settings (Vercel's), so
// the server holds it as it is. It is one line of 12 to 256 characters (sitePasswordProblem), never repeated in an
// error, and never set beside SITE_ACCESS_PASSWORD_SHA256: the site takes one password at a time. Nothing slows guessing
// it, so what protects the site is that it is generated: the 12 characters are a floor only.
//
// The mail account that sends enquiries (lib/mail): SMTP_HOST turns sending on, and then ENQUIRY_FROM (the address
// the account sends from) and ENQUIRY_TO (one to five addresses that receive every enquiry) are required; SMTP_PORT and
// SMTP_SECURITY default to 465 with TLS, or 587 with STARTTLS; SMTP_USER and SMTP_PASSWORD go together. A connection
// without TLS (SMTP_SECURITY=none) is accepted only to a relay on this machine. No error repeats a mail setting's value:
// the password is a secret, and the addresses are the owner's.
//
// MEDIA_BASE_URL (lib/media-base.ts) is the picture store's origin, from which every picture address under /media/ is
// written; unset, the site serves its pictures from public/media. It must be an https origin written as one (no path, no
// trailing slash, no user or password, no query); any other value fails closed, and no error repeats it, since a wrong
// one may hold a password. The build writes its own value into itself, and lib/stage-guard.ts refuses a server whose
// value is another.
//
// NEXT_SERVER_ACTIONS_ENCRYPTION_KEY is Next.js's own: next build derives every Server Action's id from it and
// the server encrypts an action's bound values with it. Unset, each build makes a key of its own, so the enquiry form's
// action changes its id with every release in a new folder and a form opened before the release cannot be sent after it.
// Set once in the environment file that every build and every server reads, the ids stay the same. It is checked here
// for the form Next.js needs (32 bytes in base64, an AES-256 key, as Next.js makes its own) and never repeated in an
// error. It is not part of Env, so that no Env the site passes around holds it: the site's own code reads it only
// through serverActionsKey, to derive from it the key that signs the enquiry forms' tokens (lib/mail/form-token.ts),
// never to use it as it is.
import { isIP } from "node:net";
import { z } from "zod";
import { STAGES } from "./content/constants.ts";
import type { Stage } from "./content/constants.ts";
import { isEmailAddress } from "./mail/rules.ts";
import { mediaBaseProblem } from "./media-base.ts";
import { SHA256_HEX_PATTERN } from "./security/secrets.ts";

/** How the connection to the mail server is protected: TLS from the start, STARTTLS, or none (a relay on this machine). */
export const SMTP_SECURITIES = ["tls", "starttls", "none"] as const;
export type SmtpSecurity = (typeof SMTP_SECURITIES)[number];

export interface Env {
  readonly SITE_URL: string | null;
  readonly SITE_STAGE: Stage;
  readonly CONTENT_SOURCE: "json";
  readonly DS_PREVIEW: boolean;
  readonly AGENT_API_KEY_SHA256: string | null;
  readonly OWNER_API_KEY_SHA256: string | null;
  readonly SITE_ACCESS_PASSWORD_SHA256: string | null;
  readonly SITE_ACCESS_SUPERVISOR_SHA256: string | null;
  /** The password page's password, as the owner typed it (lib/security/password-gate.ts), or null: no password page. */
  readonly SITE_PASSWORD: string | null;
  readonly AGENT_DATA_DIR: string | null;
  /** The picture store's origin (lib/media-base.ts), or null: the site serves its pictures from public/media. */
  readonly MEDIA_BASE_URL: string | null;
  /** The enquiries' mail account, or null when SMTP_HOST is not set: the forms then say that nothing is sent. */
  readonly MAIL: MailEnv | null;
}

export interface MailEnv {
  readonly SMTP_HOST: string;
  readonly SMTP_PORT: number;
  readonly SMTP_SECURITY: SmtpSecurity;
  readonly SMTP_USER: string | null;
  readonly SMTP_PASSWORD: string | null;
  readonly ENQUIRY_FROM: string;
  readonly ENQUIRY_TO: readonly string[];
}

/** The variables that hold a digest; an error never repeats their value. */
const DIGESTS = ["AGENT_API_KEY_SHA256", "OWNER_API_KEY_SHA256", "SITE_ACCESS_PASSWORD_SHA256", "SITE_ACCESS_SUPERVISOR_SHA256"] as const;
const MAIL_SETTINGS = ["SMTP_HOST", "SMTP_PORT", "SMTP_SECURITY", "SMTP_USER", "SMTP_PASSWORD", "ENQUIRY_FROM", "ENQUIRY_TO"] as const;
/** Next.js's key for Server Actions: a secret, never repeated. */
const ACTIONS_KEY = "NEXT_SERVER_ACTIONS_ENCRYPTION_KEY";
/** The picture store's origin: an error never repeats it, since a wrong value may hold a user and a password. */
const MEDIA_BASE = "MEDIA_BASE_URL";
/** The password page's password: a secret, never repeated. */
const SITE_PASSWORD = "SITE_PASSWORD";
const UNECHOED: ReadonlySet<string> = new Set([...DIGESTS, ...MAIL_SETTINGS, ACTIONS_KEY, MEDIA_BASE, SITE_PASSWORD]);
/** 32 bytes in base64 with its padding: 43 characters of the standard alphabet and "=", which atob reads as 32 bytes. */
const ACTIONS_KEY_PATTERN = /^[A-Za-z0-9+/]{43}=$/u;
const ACTIONS_KEY_HOWTO = `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`;
const ACTIONS_KEY_PROBLEM = `must be 32 random bytes in base64 (44 characters, the last one =), the same for every build: make it once with ${ACTIONS_KEY_HOWTO}`;

/** The most addresses ENQUIRY_TO names: every enquiry goes to each of them. */
export const MAX_ENQUIRY_RECIPIENTS = 5;
const DEFAULT_PORTS: Readonly<Record<SmtpSecurity, number>> = { tls: 465, starttls: 587, none: 25 };
/** A host name of letters, digits, hyphens and dots, or an IP address. */
const HOST_NAME = /^(?=.{1,253}$)[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*$/u;

/** Whether the host is this machine: localhost, 127.0.0.0/8 or ::1. */
export function isLoopbackHost(host: string): boolean {
  const lower = host.toLowerCase();
  return lower === "localhost" || lower === "::1" || (isIP(lower) === 4 && lower.startsWith("127."));
}

const trimmed = (value: unknown): unknown => (typeof value === "string" && value.trim() !== "" ? value.trim() : undefined);
const recipients = (value: unknown): unknown => (typeof trimmed(value) === "string" ? String(value).split(",").map((part) => part.trim()) : undefined);

const mailShape = {
  SMTP_HOST: z.preprocess(trimmed, z.string().refine((host) => HOST_NAME.test(host) || isIP(host) !== 0, { error: "must be a host name or an IP address" }).optional()),
  SMTP_PORT: z.preprocess(trimmed, z.coerce.number().int().min(1, { error: "must be a port number" }).max(65_535, { error: "must be a port number" }).optional()),
  SMTP_SECURITY: z.preprocess((value) => (typeof trimmed(value) === "string" ? String(value).trim().toLowerCase() : undefined), z.enum(SMTP_SECURITIES, { error: `must be one of ${SMTP_SECURITIES.join(", ")}` }).optional()),
  // The user and the password reach the server base64-encoded inside AUTH, where a NUL separates them: none may hold one.
  SMTP_USER: z.preprocess(trimmed, z.string().max(256).regex(/^[^\0\r\n]+$/u, { error: "must be one line" }).optional()),
  SMTP_PASSWORD: z.preprocess((value) => (typeof value === "string" && value !== "" ? value : undefined), z.string().max(1024).regex(/^[^\0\r\n]+$/u, { error: "must be one line" }).optional()),
  ENQUIRY_FROM: z.preprocess(trimmed, z.string().refine(isEmailAddress, { error: "must be an email address, name@example.com, with no display name" }).optional()),
  ENQUIRY_TO: z.preprocess(
    recipients,
    z
      .array(z.string().refine(isEmailAddress, { error: "must hold email addresses, separated by commas" }))
      .max(MAX_ENQUIRY_RECIPIENTS, { error: `must hold at most ${MAX_ENQUIRY_RECIPIENTS} addresses` })
      .refine((list) => new Set(list.map((address) => address.toLowerCase())).size === list.length, { error: "must name each address once" })
      .optional(),
  ),
};

type MailInput = { readonly [K in keyof typeof mailShape]?: z.output<(typeof mailShape)[K]> };

/** The mail settings' rules across variables: all or nothing, the two addresses with the host, no plain connection afar. */
function checkMail(env: MailInput, ctx: z.core.$RefinementCtx<MailInput>): void {
  const issue = (path: keyof MailInput, message: string): void => ctx.addIssue({ code: "custom", path: [path], message });
  if (env.SMTP_HOST === undefined) {
    for (const name of MAIL_SETTINGS) if (name !== "SMTP_HOST" && env[name] !== undefined) issue(name, "is set while SMTP_HOST is not: set SMTP_HOST to send enquiries, or remove it");
    return;
  }
  if (env.ENQUIRY_FROM === undefined) issue("ENQUIRY_FROM", "is required with SMTP_HOST: the address the mail account sends from");
  if (env.ENQUIRY_TO === undefined) issue("ENQUIRY_TO", "is required with SMTP_HOST: the address that receives the enquiries");
  if ((env.SMTP_USER === undefined) !== (env.SMTP_PASSWORD === undefined)) issue(env.SMTP_USER === undefined ? "SMTP_USER" : "SMTP_PASSWORD", "must be set together with the other of SMTP_USER and SMTP_PASSWORD");
  if (env.SMTP_SECURITY === "none" && !isLoopbackHost(env.SMTP_HOST)) issue("SMTP_SECURITY", "may be none only for a mail relay on this machine (localhost): elsewhere the password and the enquiries would cross the network unencrypted");
}

/** The mail settings once valid, with the port and the protection their defaults give. */
function mailEnv(env: MailInput): MailEnv | null {
  if (env.SMTP_HOST === undefined || env.ENQUIRY_FROM === undefined || env.ENQUIRY_TO === undefined) return null;
  const security = env.SMTP_SECURITY ?? (env.SMTP_PORT === DEFAULT_PORTS.tls || env.SMTP_PORT === undefined ? "tls" : "starttls");
  return {
    SMTP_HOST: env.SMTP_HOST,
    SMTP_PORT: env.SMTP_PORT ?? DEFAULT_PORTS[security],
    SMTP_SECURITY: security,
    SMTP_USER: env.SMTP_USER ?? null,
    SMTP_PASSWORD: env.SMTP_PASSWORD ?? null,
    ENQUIRY_FROM: env.ENQUIRY_FROM,
    ENQUIRY_TO: env.ENQUIRY_TO,
  };
}

const digest = () =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() !== "" ? value.trim().toLowerCase() : undefined),
    z.string().regex(SHA256_HEX_PATTERN, { error: "must be a SHA-256 digest: 64 hexadecimal digits, as npm run agent:keygen prints them" }).optional(),
  );

/**
 * The password page's bounds, in characters: 12 at least, a floor, and 256 at most, which the page's field and the size
 * of its form are made to hold. Neither protects the site: nothing slows guessing (lib/security/password-gate.ts), so
 * only a password nobody can guess does, as npm run agent:keygen -- --password-page makes one.
 */
export const SITE_PASSWORD_MIN = 12;
export const SITE_PASSWORD_MAX = 256;
/** A control character, or a line or paragraph separator: none can be typed into the page's one-line field. */
const NOT_ONE_LINE = /[\p{Cc}\u2028\u2029]/u;

/** What is wrong with a password page's password, in words that never repeat it, or null when nothing is. */
export function sitePasswordProblem(value: string): string | null {
  if (NOT_ONE_LINE.test(value)) return "must be one line, with no line break, tab or other control character inside it";
  const length = [...value].length;
  if (length < SITE_PASSWORD_MIN) {
    return `must be at least ${SITE_PASSWORD_MIN} characters: make it with npm run agent:keygen -- --password-page, since nothing slows guessing and only a password nobody can guess protects the site`;
  }
  return length > SITE_PASSWORD_MAX ? `must be at most ${SITE_PASSWORD_MAX} characters` : null;
}

/** SITE_PASSWORD: blank is unset; the spaces and line breaks around it are dropped, as around every setting. */
const sitePassword = () =>
  z.preprocess(
    trimmed,
    z
      .string()
      .check((ctx) => {
        const problem = sitePasswordProblem(ctx.value);
        if (problem !== null) ctx.issues.push({ code: "custom", message: problem, input: ctx.value });
      })
      .optional(),
  );

type PasswordSettings = { readonly SITE_PASSWORD?: string | undefined; readonly SITE_ACCESS_PASSWORD_SHA256?: string | undefined };

/** One password at a time: the page's (SITE_PASSWORD) or the browser's own prompt's (SITE_ACCESS_PASSWORD_SHA256). */
function onePassword(env: PasswordSettings, ctx: z.core.$RefinementCtx<PasswordSettings>): void {
  if (env.SITE_PASSWORD === undefined || env.SITE_ACCESS_PASSWORD_SHA256 === undefined) return;
  ctx.addIssue({
    code: "custom",
    path: [SITE_PASSWORD],
    message: "is set together with SITE_ACCESS_PASSWORD_SHA256: the site takes one password at a time, so remove one of the two (SITE_PASSWORD for the password page, SITE_ACCESS_PASSWORD_SHA256 for the browser's own prompt)",
  });
}

const FLAGS: Readonly<Record<string, boolean>> = { on: true, true: true, "1": true, off: false, false: false, "0": false };

const blankToUndefined = (value: unknown): unknown => (typeof value === "string" && value.trim() === "" ? undefined : value);

function isOrigin(value: string): boolean {
  // Zod runs this refinement even after the address check failed; an unparseable value is reported once, by that check.
  if (!URL.canParse(value)) return true;
  const url = new URL(value);
  return url.pathname === "/" && url.search === "" && url.hash === "";
}

const EnvSchema = z
  .object({
    SITE_URL: z.preprocess(
      blankToUndefined,
      z
        .url({ protocol: /^https?$/, error: "must be an http or https address" })
        .refine(isOrigin, { error: "must be the site's origin, without a path, query or hash, e.g. https://www.example.gr" })
        .optional(),
    ),
    SITE_STAGE: z.preprocess(blankToUndefined, z.enum(STAGES, { error: `must be one of ${STAGES.join(", ")}` }).default("review")),
    CONTENT_SOURCE: z.preprocess(
      blankToUndefined,
      z.enum(["json"], { error: "must be json, the only content adapter in this iteration" }).default("json"),
    ),
    DS_PREVIEW: z.preprocess(
      (value) => (typeof blankToUndefined(value) === "string" ? String(value).trim().toLowerCase() : undefined),
      z.string().refine((value) => value in FLAGS, { error: "must be on or off (true/false and 1/0 are read too)" }).optional(),
    ),
    AGENT_API_KEY_SHA256: digest(),
    OWNER_API_KEY_SHA256: digest(),
    SITE_ACCESS_PASSWORD_SHA256: digest(),
    SITE_ACCESS_SUPERVISOR_SHA256: digest(),
    [SITE_PASSWORD]: sitePassword(),
    AGENT_DATA_DIR: z.preprocess((value) => (typeof value === "string" && value.trim() !== "" ? value.trim() : undefined), z.string().optional()),
    [MEDIA_BASE]: z.preprocess(
      trimmed,
      z
        .string()
        .check((ctx) => {
          const problem = mediaBaseProblem(ctx.value);
          if (problem !== null) ctx.issues.push({ code: "custom", message: problem, input: ctx.value });
        })
        .optional(),
    ),
    ...mailShape,
    [ACTIONS_KEY]: z.preprocess(
      trimmed,
      z
        .string()
        .regex(ACTIONS_KEY_PATTERN, { error: ACTIONS_KEY_PROBLEM })
        .optional(),
    ),
  })
  .superRefine(checkMail)
  .superRefine(onePassword)
  .superRefine((env, ctx) => {
    if (env.AGENT_API_KEY_SHA256 !== undefined && env.AGENT_API_KEY_SHA256 === env.OWNER_API_KEY_SHA256) {
      ctx.addIssue({ code: "custom", path: ["OWNER_API_KEY_SHA256"], message: "must differ from AGENT_API_KEY_SHA256: one key cannot hold both roles" });
    }
  })
  .superRefine((env, ctx) => {
    if (env.SITE_STAGE !== "production") return;
    if (env.SITE_URL === undefined) {
      ctx.addIssue({ code: "custom", path: ["SITE_URL"], message: "is required in the production stage: canonical, hreflang and sitemap addresses are absolute" });
    }
    if (env.DS_PREVIEW !== undefined && FLAGS[env.DS_PREVIEW] === true) {
      ctx.addIssue({ code: "custom", path: ["DS_PREVIEW"], message: "must be off in the production stage: the preview route shows review-only supplier imagery" });
    }
  });

/** Every setting parseEnv validates, by name (.env.example lists each one but npm run serve's own). */
export const ENV_NAMES: readonly string[] = Object.freeze(Object.keys(EnvSchema.shape));

/** Thrown when the environment is invalid; the message lists every invalid variable and what it must be. */
export class EnvError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(`Invalid environment:\n${issues.map((issue) => `  - ${issue}`).join("\n")}`);
    this.name = "EnvError";
    this.issues = issues;
  }
}

export function parseEnv(source: Readonly<Record<string, string | undefined>>): Env {
  const result = EnvSchema.safeParse(source);
  if (!result.success) {
    throw new EnvError(
      result.error.issues.map((issue) => {
        const name = String(issue.path[0] ?? "environment");
        const given = source[name];
        const echo = given === undefined || given.trim() === "" || UNECHOED.has(name) ? "" : ` (got "${given}")`;
        return `${name}: ${issue.message}${echo}`;
      }),
    );
  }
  const { SITE_URL, SITE_STAGE, CONTENT_SOURCE, DS_PREVIEW, AGENT_DATA_DIR, MEDIA_BASE_URL } = result.data;
  return {
    SITE_URL: SITE_URL === undefined ? null : new URL(SITE_URL).origin,
    SITE_STAGE,
    CONTENT_SOURCE,
    DS_PREVIEW: DS_PREVIEW === undefined ? SITE_STAGE === "review" : FLAGS[DS_PREVIEW] === true,
    AGENT_API_KEY_SHA256: result.data.AGENT_API_KEY_SHA256 ?? null,
    OWNER_API_KEY_SHA256: result.data.OWNER_API_KEY_SHA256 ?? null,
    SITE_ACCESS_PASSWORD_SHA256: result.data.SITE_ACCESS_PASSWORD_SHA256 ?? null,
    SITE_ACCESS_SUPERVISOR_SHA256: result.data.SITE_ACCESS_SUPERVISOR_SHA256 ?? null,
    SITE_PASSWORD: result.data.SITE_PASSWORD ?? null,
    AGENT_DATA_DIR: AGENT_DATA_DIR ?? null,
    MEDIA_BASE_URL: MEDIA_BASE_URL ?? null,
    MAIL: mailEnv(result.data),
  };
}

/** The environment of this process, read and validated on every call. */
export function getEnv(): Env {
  return parseEnv(process.env);
}

/**
 * Next.js's Server Actions key (NEXT_SERVER_ACTIONS_ENCRYPTION_KEY) as its 32 bytes, or null while it is not set: what
 * the enquiry forms derive the key of their tokens from (lib/mail/form-token.ts), read alone from `source`, the
 * process's environment by default. A value of another form fails closed (EnvError), naming the setting, never the value.
 */
export function serverActionsKey(source: Readonly<Record<string, string | undefined>> = process.env): Buffer | null {
  const value = source[ACTIONS_KEY]?.trim() ?? "";
  if (value === "") return null;
  if (!ACTIONS_KEY_PATTERN.test(value)) throw new EnvError([`${ACTIONS_KEY}: ${ACTIONS_KEY_PROBLEM}`]);
  return Buffer.from(value, "base64");
}

export type SiteAccessEnv = Pick<Env, "SITE_ACCESS_PASSWORD_SHA256" | "SITE_ACCESS_SUPERVISOR_SHA256" | "SITE_PASSWORD">;

const SiteAccessSchema = z
  .object({ SITE_ACCESS_PASSWORD_SHA256: digest(), SITE_ACCESS_SUPERVISOR_SHA256: digest(), [SITE_PASSWORD]: sitePassword() })
  .superRefine(onePassword);

/**
 * The site passwords' settings alone, for proxy.ts, which runs for every request, and for the password page: a setting of
 * them that is invalid fails closed (EnvError, every request answers 500), but a wrong setting the passwords do not use
 * (SITE_URL in the production stage, say) does not take every page down with it, as it would through parseEnv. No error
 * repeats a value.
 */
export function parseSiteAccessEnv(source: Readonly<Record<string, string | undefined>>): SiteAccessEnv {
  const result = SiteAccessSchema.safeParse(source);
  if (!result.success) throw new EnvError(result.error.issues.map((issue) => `${String(issue.path[0] ?? "environment")}: ${issue.message}`));
  return {
    SITE_ACCESS_PASSWORD_SHA256: result.data.SITE_ACCESS_PASSWORD_SHA256 ?? null,
    SITE_ACCESS_SUPERVISOR_SHA256: result.data.SITE_ACCESS_SUPERVISOR_SHA256 ?? null,
    SITE_PASSWORD: result.data.SITE_PASSWORD ?? null,
  };
}

/**
 * Whether the site's own password page is on: SITE_PASSWORD set in `source`, the process's environment by default, read
 * as the proxy reads it (parseSiteAccessEnv), so an invalid value fails closed here too.
 */
export function passwordPageOn(source: Readonly<Record<string, string | undefined>> = process.env): boolean {
  return parseSiteAccessEnv(source).SITE_PASSWORD !== null;
}
