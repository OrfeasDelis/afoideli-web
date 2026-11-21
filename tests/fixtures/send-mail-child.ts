// Sends one message with lib/mail/smtp.ts's real connector (NODE_CONNECTOR: Node's TCP and TLS) in a process of its own,
// so that a test can start it with the environment it needs (NODE_EXTRA_CA_CERTS, which Node reads only at start, and
// NODE_TLS_REJECT_UNAUTHORIZED), and prints one line of JSON: sent, or the SmtpError's stage and code.
// Usage: node tests/fixtures/send-mail-child.ts <host> <port> <tls|starttls|none> <user> <password>
import { sendMail, SmtpError, type SmtpServer } from "../../lib/mail/smtp.ts";

const [host = "localhost", port = "25", security = "tls", user = "", password = ""] = process.argv.slice(2);
const server: SmtpServer = { host, port: Number(port), security: security as SmtpServer["security"], user, password };
try {
  await sendMail(server, { from: "site@afoideli.test", to: ["owner@afoideli.test"] }, "Subject: test\r\n\r\nbody\r\n", { helo: "afoideli.test", replyTimeoutMs: 5000, deadlineMs: 10_000 });
  console.log(JSON.stringify({ outcome: "sent" }));
} catch (error) {
  console.log(JSON.stringify(error instanceof SmtpError ? { outcome: "failed", stage: error.stage, code: error.code, reason: error.message } : { outcome: "error", message: String(error) }));
}
