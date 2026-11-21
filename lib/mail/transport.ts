// How a message leaves the site: one interface, two kinds. The site's is SMTP to the owner's mail account (lib/mail/smtp.ts),
// from the settings lib/env.ts validated; the tests' records what it was given. Both take the envelope and the message as
// the server would receive it, so a test sees exactly what the mail server would.
import type { MailEnv } from "../env.ts";
import { sendMail, type SmtpEnvelope } from "./smtp.ts";

export interface MailTransport {
  /** Resolves once the mail server has accepted the message; rejects otherwise. */
  send(envelope: SmtpEnvelope, message: string): Promise<void>;
}

/** The domain of the sending address, which the client names in EHLO. */
function domainOf(address: string): string {
  return address.slice(address.lastIndexOf("@") + 1);
}

export function smtpTransport(mail: MailEnv): MailTransport {
  const server = { host: mail.SMTP_HOST, port: mail.SMTP_PORT, security: mail.SMTP_SECURITY, user: mail.SMTP_USER, password: mail.SMTP_PASSWORD };
  return { send: (envelope, message) => sendMail(server, envelope, message, { helo: domainOf(mail.ENQUIRY_FROM) }) };
}
