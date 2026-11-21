// A fake mail server for the tests of lib/mail and for the end-to-end run: a plain TCP SMTP server on 127.0.0.1 that
// accepts what a real submission server accepts (EHLO, STARTTLS as a pretence, AUTH PLAIN and LOGIN, MAIL, RCPT, DATA,
// QUIT) and records every message it was given, un-dot-stuffed, with its envelope and the credentials it was shown. A
// test can make it refuse at any stage with a reply code, stay silent, or say more than it should after STARTTLS. It
// holds nothing on disk and is closed by the test that opened it.
import { createServer, type AddressInfo, type Server, type Socket } from "node:net";

export interface ReceivedMail {
  readonly from: string;
  readonly to: readonly string[];
  /** The message as sent, without the final dot, its dot-stuffing removed. */
  readonly data: string;
  /** What AUTH presented, or null when the client did not authenticate. */
  readonly auth: { readonly user: string; readonly password: string } | null;
  /** The commands in the order the client sent them, AUTH payloads left out. */
  readonly commands: readonly string[];
}

export type FakeStage = "greeting" | "ehlo" | "starttls" | "auth" | "mail" | "rcpt" | "data" | "message" | "quit";

export interface FakeSmtpOptions {
  /** Offer STARTTLS (answered 220, then the conversation goes on in plain text: the test's connector pretends). */
  readonly starttls?: boolean;
  /** The AUTH mechanisms offered; none by default. */
  readonly auth?: readonly ("PLAIN" | "LOGIN")[];
  /** The credentials AUTH accepts; any when not given. */
  readonly credentials?: { readonly user: string; readonly password: string };
}

export interface FakeSmtpServer {
  readonly port: number;
  readonly received: ReceivedMail[];
  /** The next session refuses at this stage with this code; once. */
  refuseNext(stage: FakeStage, code: number): void;
  /** The next session says nothing at this stage, so the client waits for a reply that never comes; once. */
  silenceNext(stage: FakeStage): void;
  /** The next answer to STARTTLS carries a second reply in the same packet, as an injection would; once. */
  injectAfterStartTls(): void;
  close(): Promise<void>;
}

interface Session {
  from: string;
  to: string[];
  auth: { user: string; password: string } | null;
  commands: string[];
  mode: "command" | "data" | "login-user" | "login-password";
  loginUser: string;
  data: string;
}

const decode = (text: string): string => Buffer.from(text, "base64").toString("utf8");

export async function startFakeSmtp(options: FakeSmtpOptions = {}): Promise<FakeSmtpServer> {
  const received: ReceivedMail[] = [];
  let refusal: { stage: FakeStage; code: number } | null = null;
  let silence: FakeStage | null = null;
  let inject = false;
  const sockets = new Set<Socket>();

  const handle = (socket: Socket): void => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
    socket.on("error", () => undefined);
    const session: Session = { from: "", to: [], auth: null, commands: [], mode: "command", loginUser: "", data: "" };
    const once = { refusal, silence };
    refusal = null;
    silence = null;
    const say = (stage: FakeStage, line: string): void => {
      if (once.silence === stage) return;
      if (once.refusal?.stage === stage) {
        socket.write(`${once.refusal.code} refused by the fake server\r\n`);
        return;
      }
      socket.write(line);
    };
    const accepts = (user: string, password: string): boolean =>
      options.credentials === undefined || (user === options.credentials.user && password === options.credentials.password);

    say("greeting", "220 fake.test ESMTP\r\n");
    let buffer = "";
    socket.on("data", (chunk: Buffer) => {
      buffer += chunk.toString("latin1");
      for (;;) {
        if (session.mode === "data") {
          const end = buffer.indexOf("\r\n.\r\n");
          const start = session.data === "" && buffer.startsWith(".\r\n") ? 0 : -1;
          if (end === -1 && start === -1) return;
          const cut = start === 0 ? 0 : end + 2;
          session.data += buffer.slice(0, cut);
          buffer = buffer.slice(cut + 3);
          session.mode = "command";
          const data = Buffer.from(session.data.replace(/^\.\./gmu, "."), "latin1").toString("utf8");
          if (once.refusal?.stage !== "message" && once.silence !== "message") {
            received.push({ from: session.from, to: [...session.to], data, auth: session.auth, commands: [...session.commands] });
          }
          say("message", "250 queued as FAKE\r\n");
          continue;
        }
        const end = buffer.indexOf("\r\n");
        if (end === -1) return;
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (session.mode === "login-user") {
          session.loginUser = decode(line);
          session.mode = "login-password";
          socket.write("334 UGFzc3dvcmQ6\r\n");
          continue;
        }
        if (session.mode === "login-password") {
          session.mode = "command";
          const password = decode(line);
          if (!accepts(session.loginUser, password)) {
            socket.write("535 5.7.8 authentication failed\r\n");
            continue;
          }
          session.auth = { user: session.loginUser, password };
          say("auth", "235 2.7.0 accepted\r\n");
          continue;
        }
        const verb = line.split(" ")[0]?.toUpperCase() ?? "";
        session.commands.push(verb === "AUTH" ? line.split(" ").slice(0, 2).join(" ") : line);
        if (verb === "EHLO") {
          const lines = ["250-fake.test", ...(options.starttls ? ["250-STARTTLS"] : []), ...(options.auth?.length ? [`250-AUTH ${options.auth.join(" ")}`] : []), "250 8BITMIME"];
          say("ehlo", `${lines.join("\r\n")}\r\n`);
        } else if (verb === "STARTTLS") {
          say("starttls", inject ? "220 go ahead\r\n250-injected before the handshake\r\n" : "220 go ahead\r\n");
          inject = false;
        } else if (verb === "AUTH") {
          const [, mechanism = "", payload = ""] = line.split(" ");
          if (mechanism.toUpperCase() === "PLAIN") {
            const [, user = "", password = ""] = decode(payload).split("\0");
            if (!accepts(user, password)) {
              socket.write("535 5.7.8 authentication failed\r\n");
              continue;
            }
            session.auth = { user, password };
            say("auth", "235 2.7.0 accepted\r\n");
          } else if (mechanism.toUpperCase() === "LOGIN") {
            session.mode = "login-user";
            socket.write("334 VXNlcm5hbWU6\r\n");
          } else socket.write("504 unknown mechanism\r\n");
        } else if (verb === "MAIL") {
          session.from = /<([^>]*)>/u.exec(line)?.[1] ?? "";
          session.to = [];
          say("mail", "250 2.1.0 sender ok\r\n");
        } else if (verb === "RCPT") {
          session.to.push(/<([^>]*)>/u.exec(line)?.[1] ?? "");
          say("rcpt", "250 2.1.5 recipient ok\r\n");
        } else if (verb === "DATA") {
          if (once.refusal?.stage === "data" || once.silence === "data") {
            say("data", "354 unused\r\n");
            continue;
          }
          session.mode = "data";
          session.data = "";
          socket.write("354 end with <CRLF>.<CRLF>\r\n");
        } else if (verb === "QUIT") {
          if (once.silence !== "quit") socket.end("221 bye\r\n");
        } else if (verb === "RSET" || verb === "NOOP") {
          socket.write("250 ok\r\n");
        } else socket.write("500 unknown command\r\n");
      }
    });
  };

  const server: Server = createServer(handle);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return {
    port,
    received,
    refuseNext: (stage, code) => {
      refusal = { stage, code };
    },
    silenceNext: (stage) => {
      silence = stage;
    },
    injectAfterStartTls: () => {
      inject = true;
    },
    close: () =>
      new Promise<void>((resolve) => {
        for (const socket of sockets) socket.destroy();
        server.close(() => resolve());
      }),
  };
}
