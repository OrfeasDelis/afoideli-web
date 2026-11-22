// A stand-in for `next start` in tests/scripts/verify-site.test.ts: answers 200 on localhost at the port it is given,
// until it is stopped. Run as `node verify-fake-server.ts <port>`.
import { createServer } from "node:http";

const port = Number(process.argv[2]);
createServer((_request, response) => {
  response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  response.end("<p>ok</p>");
}).listen(port, "localhost");
