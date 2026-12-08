// A stand-in for `next start` in the tests of scripts/serve.ts (tests/scripts/serve-main.test.ts): it listens on the port
// it is given, on "localhost" as a server process of npm run serve does, says it is ready as Next.js does, and answers as
// the site would for what npm run serve asks: a file of public/ (directly, or through the image optimizer's address) is
// there or not as it is on disk, read from the folder it runs in; an address naming "broken" answers 500; any other
// answers 200 with the port and the X-Forwarded-For it was given. With SITE_ACCESS_SUPERVISOR_SHA256 set, as npm run
// serve sets it when either site password is on, it answers nothing but 401 without npm run serve's own credentials.
import { createHash } from "node:crypto";
import { existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { join, normalize } from "node:path";

const port = Number(process.argv[2]);
const supervisor = process.env.SITE_ACCESS_SUPERVISOR_SHA256 ?? "";
const publicDir = join(process.cwd(), "public");

function authorized(header) {
  if (supervisor === "") return true;
  const match = /^Basic (.+)$/u.exec(header ?? "");
  if (!match) return false;
  const [, secret = ""] = Buffer.from(match[1], "base64").toString("utf8").split(":");
  return createHash("sha256").update(secret).digest("hex") === supervisor;
}

function served(path) {
  const file = normalize(join(publicDir, decodeURIComponent(path)));
  return file.startsWith(`${publicDir}/`) && existsSync(file) && statSync(file).isFile();
}

createServer((request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  const answer = (status, text) => {
    response.writeHead(status, { "content-type": "text/plain", "x-port": String(port), "x-seen-for": String(request.headers["x-forwarded-for"] ?? "") });
    response.end(text);
  };
  if (!authorized(request.headers.authorization)) return answer(401, "password");
  if (url.pathname === "/_next/image") return answer(served(url.searchParams.get("url") ?? "") ? 200 : 404, "image");
  if (url.pathname.startsWith("/media/")) return answer(served(url.pathname) ? 200 : 404, "file");
  if (url.pathname.includes("broken")) return answer(500, "error");
  return answer(200, `port ${port}`);
}).listen(port, "localhost", () => console.log("✓ Ready in 1ms"));
