// A stand-in for `npm run verify` in tests/scripts/verify-site.test.ts: starts a server through startSite, as verify starts
// the production build, prints that server's process id, then waits to be stopped from outside.
import { join } from "node:path";
import { startSite } from "../../scripts/lib/verify/site.ts";

const server = join(import.meta.dirname, "verify-fake-server.ts");
const site = await startSite(process.cwd(), { server: (port) => [server, String(port)] });
process.stdout.write(`${site.pid ?? ""}\n`);
setInterval(() => undefined, 60_000);
