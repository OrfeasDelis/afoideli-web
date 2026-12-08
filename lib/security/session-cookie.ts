// The password page's session cookie (lib/security/password-gate.ts), which holds a session token
// (lib/security/session-token.ts), and how a request's Cookie header is read. Pure: the caller says how the visitor came.
//
// How the site knows HTTPS: the address Next.js hands the proxy is https when the connection is TLS or when the request's
// X-Forwarded-Proto names https (next/dist/server/lib/router-utils/resolve-routes.js), which is what the proxy in front
// sets: Vercel's edge, which ends TLS, a reverse proxy on the owner's server (nginx: proxy_set_header X-Forwarded-Proto
// $scheme; Caddy sets it by default) through npm run serve -- --tunnel, which passes it on from this machine alone
// (scripts/lib/serve/front-proxy.ts). Plain http otherwise: npm run serve reached directly, next start on localhost
// (review-site.bat). The cookie follows: over HTTPS __Host-site-session, Secure, which a browser keeps only for this host
// and path / and never sends over http; over http site-session, without Secure, which a browser would not keep there. A
// client that names another scheme than its own only spoils its own cookie. Either way HttpOnly (no script reads it),
// SameSite=Lax (a cross-site subrequest or post does not carry it) and thirty days, the token's own life.
import { SESSION_SECONDS } from "./session-token.ts";

const SECURE_NAME = "__Host-site-session";
const PLAIN_NAME = "site-session";

/** Whether the visitor reached the site over HTTPS, read from the address Next.js gives the proxy (request.nextUrl). */
export function isHttpsRequest(url: { readonly protocol: string }): boolean {
  return url.protocol === "https:";
}

/** The cookie's name for the way the visitor came: the __Host- prefix needs Secure, which needs HTTPS. */
export function sessionCookieName(https: boolean): string {
  return https ? SECURE_NAME : PLAIN_NAME;
}

/** A Set-Cookie value that keeps the token for its thirty days. */
export function sessionCookie(token: string, https: boolean): string {
  return `${sessionCookieName(https)}=${token}; Path=/; Max-Age=${SESSION_SECONDS}; HttpOnly; SameSite=Lax${https ? "; Secure" : ""}`;
}

/** The value of the first cookie of this name in a Cookie header, or null. */
export function cookieValue(header: string | null, name: string): string | null {
  for (const pair of (header ?? "").split(";")) {
    const separator = pair.indexOf("=");
    if (separator !== -1 && pair.slice(0, separator).trim() === name) return pair.slice(separator + 1).trim();
  }
  return null;
}
