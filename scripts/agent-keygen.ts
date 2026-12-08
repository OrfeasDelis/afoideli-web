// npm run agent:keygen: two new keys for the agent API, an agent key and an owner key, each 32 random bytes in base64url,
// shown once, with the SHA-256 digests the environment holds in their place (docs/agent-api.md). Nothing is written to a
// file: each key goes to whoever will hold it, the digests into .env.local, which git ignores. With --site-password it
// also makes a random site password and its digest, for SITE_ACCESS_PASSWORD_SHA256 (the browser's own prompt,
// proxy.ts). With --password-page it makes only a random password for the site's own password page, which SITE_PASSWORD
// holds as it is, typed into the host's settings (on Vercel, where the agent API stays off): no key and no digest. Either
// site password is 18 random bytes: what protects the site is that nobody can guess it, and nothing slows guessing.
//
// Usage: npm run agent:keygen [-- --site-password | -- --password-page]
import { pathToFileURL } from "node:url";
import { randomSecret, sha256Hex } from "../lib/security/secrets.ts";

/** The random bytes of a site password: 18, which base64url writes as 24 characters a person can still type. */
const SITE_PASSWORD_BYTES = 18;
const SITE_PASSWORD_FLAG = "--site-password";
const PASSWORD_PAGE_FLAG = "--password-page";
const USAGE = `usage: npm run agent:keygen [-- ${SITE_PASSWORD_FLAG} | -- ${PASSWORD_PAGE_FLAG}]`;

export interface Generated {
  readonly agentKey: string;
  readonly ownerKey: string;
  readonly sitePassword: string | null;
}

export function generate(options: { readonly sitePassword: boolean }, random: (bytes?: number) => string = randomSecret): Generated {
  return { agentKey: random(), ownerKey: random(), sitePassword: options.sitePassword ? random(SITE_PASSWORD_BYTES) : null };
}

/** A password for the site's password page (SITE_PASSWORD): 18 random bytes in base64url, 24 characters. */
export function passwordPagePassword(random: (bytes?: number) => string = randomSecret): string {
  return random(SITE_PASSWORD_BYTES);
}

export function render(generated: Generated): string {
  const site =
    generated.sitePassword === null
      ? []
      : ["Site password (for the people who may see a hosted copy):", `  ${generated.sitePassword}`, ""];
  return [
    "Agent key (give it to the agent; it is shown once and never stored):",
    `  ${generated.agentKey}`,
    "Owner key (keep it yourself: it publishes, rejects and reverts):",
    `  ${generated.ownerKey}`,
    "",
    ...site,
    "Put these lines in .env.local (they hold digests, not the keys), then restart the server:",
    `  AGENT_API_KEY_SHA256=${sha256Hex(generated.agentKey)}`,
    `  OWNER_API_KEY_SHA256=${sha256Hex(generated.ownerKey)}`,
    ...(generated.sitePassword === null ? [] : [`  SITE_ACCESS_PASSWORD_SHA256=${sha256Hex(generated.sitePassword)}`]),
  ].join("\n");
}

/** The password page's password, shown once, with where it goes. */
export function renderPasswordPage(password: string): string {
  return [
    "Password for the site's password page (shown once and never stored; give it to the people who may see the site):",
    `  ${password}`,
    "",
    "Type it as the value of SITE_PASSWORD into the host's environment settings, never into a file of the repository:",
    "on Vercel, the project's Settings, Environment Variables, for Production and Preview, then redeploy.",
  ].join("\n");
}

export function main(
  argv: readonly string[] = process.argv.slice(2),
  out: (text: string) => void = (text) => process.stdout.write(`${text}\n`),
  err: (text: string) => void = (text) => process.stderr.write(`${text}\n`),
): number {
  const unknown = argv.filter((arg) => arg !== SITE_PASSWORD_FLAG && arg !== PASSWORD_PAGE_FLAG);
  if (unknown.length > 0) {
    err(`agent:keygen: unknown argument ${unknown.join(" ")}\n${USAGE}`);
    return 1;
  }
  if (argv.includes(PASSWORD_PAGE_FLAG)) {
    if (argv.includes(SITE_PASSWORD_FLAG)) {
      err(`agent:keygen: ${SITE_PASSWORD_FLAG} and ${PASSWORD_PAGE_FLAG} make the site's two passwords, which it takes one at a time\n${USAGE}`);
      return 1;
    }
    out(renderPasswordPage(passwordPagePassword()));
    return 0;
  }
  out(render(generate({ sitePassword: argv.includes(SITE_PASSWORD_FLAG) })));
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
