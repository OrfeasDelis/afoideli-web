// npm run agent:keygen: two new keys for the agent API, an agent key and an owner key, each 32 random bytes in base64url,
// shown once, with the SHA-256 digests the environment holds in their place (docs/agent-api.md). Nothing is written to a
// file: each key goes to whoever will hold it, the digests into .env.local, which git ignores. With --site-password it
// also makes a random site password and its digest, for SITE_ACCESS_PASSWORD_SHA256 (the site-wide password, proxy.ts).
//
// Usage: npm run agent:keygen [-- --site-password]
import { pathToFileURL } from "node:url";
import { randomSecret, sha256Hex } from "../lib/security/secrets.ts";

/** The random bytes of a site password: 18, which base64url writes as 24 characters a person can still type. */
const SITE_PASSWORD_BYTES = 18;

export interface Generated {
  readonly agentKey: string;
  readonly ownerKey: string;
  readonly sitePassword: string | null;
}

export function generate(options: { readonly sitePassword: boolean }, random: (bytes?: number) => string = randomSecret): Generated {
  return { agentKey: random(), ownerKey: random(), sitePassword: options.sitePassword ? random(SITE_PASSWORD_BYTES) : null };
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

export function main(
  argv: readonly string[] = process.argv.slice(2),
  out: (text: string) => void = (text) => process.stdout.write(`${text}\n`),
  err: (text: string) => void = (text) => process.stderr.write(`${text}\n`),
): number {
  const unknown = argv.filter((arg) => arg !== "--site-password");
  if (unknown.length > 0) {
    err(`agent:keygen: unknown argument ${unknown.join(" ")}\nusage: npm run agent:keygen [-- --site-password]`);
    return 1;
  }
  out(render(generate({ sitePassword: argv.includes("--site-password") })));
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
