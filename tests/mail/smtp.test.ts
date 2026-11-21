// lib/mail/smtp.ts against the fake mail server (tests/fixtures/fake-smtp.ts): one message from greeting to QUIT, AUTH
// PLAIN and LOGIN, STARTTLS required and its injection refused, every refusal named by its stage and code, a silent
// server, a line break in a command, and no plain connection or credentials to another machine. The TLS handshake
// itself is Node's (lib/mail/smtp.ts, NODE_CONNECTOR); here a connector of the test's pretends it, over plain TCP.
import { connect, type Socket } from "node:net";
import type { Duplex } from "node:stream";
import { afterEach, describe, expect, it } from "vitest";
import { dataOf, QUIT_TIMEOUT_MS, sendMail, SmtpError, type SmtpConnector, type SmtpServer } from "@/lib/mail/smtp";
import { startFakeSmtp, type FakeSmtpOptions, type FakeSmtpServer } from "../fixtures/fake-smtp.ts";

let fake: FakeSmtpServer | null = null;

afterEach(async () => {
  await fake?.close();
  fake = null;
});

/** Plain TCP to the fake server whatever the setting says; STARTTLS's upgrade keeps the same socket and notes the host. */
function pretendConnector(upgraded: string[] = []): SmtpConnector {
  return {
    open: async (server) => {
      const socket: Socket = connect({ host: "127.0.0.1", port: server.port });
      await new Promise<void>((resolve, reject) => {
        socket.once("connect", resolve);
        socket.once("error", reject);
      });
      return socket;
    },
    upgrade: async (socket: Duplex, host: string) => {
      upgraded.push(host);
      return socket;
    },
  };
}

async function serve(options: FakeSmtpOptions = {}): Promise<FakeSmtpServer> {
  fake = await startFakeSmtp(options);
  return fake;
}

const MESSAGE = "Subject: test\r\n\r\nline one\r\n.hidden line that starts with a dot\r\n.\r\nlast\r\n";
const ENVELOPE = { from: "site@afoideli.test", to: ["owner@afoideli.test", "second@afoideli.test"] };

function server(port: number, overrides: Partial<SmtpServer> = {}): SmtpServer {
  return { host: "mail.afoideli.test", port, security: "tls", user: null, password: null, ...overrides };
}

async function failure(promise: Promise<unknown>): Promise<SmtpError> {
  const error = await promise.then(
    () => null,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(SmtpError);
  return error as SmtpError;
}

describe("sendMail", () => {
  it("sends one message from greeting to QUIT, with its dots and lines as given", async () => {
    const mail = await serve();
    await sendMail(server(mail.port), ENVELOPE, MESSAGE, { helo: "afoideli.test", connector: pretendConnector() });

    expect(mail.received).toHaveLength(1);
    const [received] = mail.received;
    expect(received?.from).toBe("site@afoideli.test");
    expect(received?.to).toEqual(["owner@afoideli.test", "second@afoideli.test"]);
    expect(received?.data).toBe(MESSAGE);
    expect(received?.commands).toEqual(["EHLO afoideli.test", "MAIL FROM:<site@afoideli.test>", "RCPT TO:<owner@afoideli.test>", "RCPT TO:<second@afoideli.test>", "DATA"]);
    expect(received?.auth).toBeNull();
  });

  it("doubles every leading dot and ends the data with one terminator", () => {
    expect(dataOf("a\r\n.b\r\n..c\r\n")).toBe("a\r\n..b\r\n...c\r\n.\r\n");
    expect(dataOf("no break at the end")).toBe("no break at the end\r\n.\r\n");
  });

  it("authenticates with AUTH PLAIN when it is offered", async () => {
    const mail = await serve({ auth: ["LOGIN", "PLAIN"], credentials: { user: "site@afoideli.test", password: "pä ss:word" } });
    await sendMail(server(mail.port, { user: "site@afoideli.test", password: "pä ss:word" }), ENVELOPE, MESSAGE, { helo: "afoideli.test", connector: pretendConnector() });

    expect(mail.received[0]?.auth).toEqual({ user: "site@afoideli.test", password: "pä ss:word" });
    expect(mail.received[0]?.commands).toContain("AUTH PLAIN");
  });

  it("authenticates with AUTH LOGIN when PLAIN is not offered", async () => {
    const mail = await serve({ auth: ["LOGIN"], credentials: { user: "site", password: "secret" } });
    await sendMail(server(mail.port, { user: "site", password: "secret" }), ENVELOPE, MESSAGE, { helo: "afoideli.test", connector: pretendConnector() });

    expect(mail.received[0]?.auth).toEqual({ user: "site", password: "secret" });
    expect(mail.received[0]?.commands).toContain("AUTH LOGIN");
  });

  it("names a refused login by its stage and code, and sends nothing", async () => {
    const mail = await serve({ auth: ["PLAIN"], credentials: { user: "site", password: "right" } });
    const error = await failure(sendMail(server(mail.port, { user: "site", password: "wrong" }), ENVELOPE, MESSAGE, { helo: "afoideli.test", connector: pretendConnector() }));

    expect([error.stage, error.code]).toEqual(["auth", 535]);
    expect(mail.received).toHaveLength(0);
  });

  it("refuses to log in where the server offers no mechanism it knows", async () => {
    const mail = await serve();
    const error = await failure(sendMail(server(mail.port, { user: "site", password: "secret" }), ENVELOPE, MESSAGE, { helo: "afoideli.test", connector: pretendConnector() }));
    expect([error.stage, error.code]).toEqual(["auth", null]);
  });

  it("asks for STARTTLS, hands the connection to the TLS handshake with the host's name, and says EHLO again", async () => {
    const mail = await serve({ starttls: true, auth: ["PLAIN"] });
    const upgraded: string[] = [];
    await sendMail(server(mail.port, { security: "starttls", user: "u", password: "p" }), ENVELOPE, MESSAGE, { helo: "afoideli.test", connector: pretendConnector(upgraded) });

    expect(upgraded).toEqual(["mail.afoideli.test"]);
    expect(mail.received[0]?.commands.slice(0, 4)).toEqual(["EHLO afoideli.test", "STARTTLS", "EHLO afoideli.test", "AUTH PLAIN"]);
  });

  it("never goes on without STARTTLS when the setting asks for it and the server does not offer it", async () => {
    const mail = await serve({ auth: ["PLAIN"] });
    const error = await failure(sendMail(server(mail.port, { security: "starttls", user: "u", password: "p" }), ENVELOPE, MESSAGE, { helo: "afoideli.test", connector: pretendConnector() }));

    expect(error.stage).toBe("starttls");
    expect(mail.received).toHaveLength(0);
  });

  it("refuses bytes the server sends after its answer to STARTTLS, before any handshake", async () => {
    const mail = await serve({ starttls: true });
    mail.injectAfterStartTls();
    const upgraded: string[] = [];
    const error = await failure(sendMail(server(mail.port, { security: "starttls" }), ENVELOPE, MESSAGE, { helo: "afoideli.test", connector: pretendConnector(upgraded) }));

    expect(error.stage).toBe("starttls");
    expect(error.message).toContain("before the TLS handshake");
    expect(upgraded).toEqual([]);
    expect(mail.received).toHaveLength(0);
  });

  it.each([
    ["greeting", 554, "greeting"],
    ["ehlo", 550, "hello"],
    ["mail", 550, "sender"],
    ["rcpt", 550, "recipient"],
    ["data", 554, "data"],
    ["message", 554, "message"],
  ] as const)("names a refusal at %s by its stage and code", async (stage, code, named) => {
    const mail = await serve();
    mail.refuseNext(stage, code);
    const error = await failure(sendMail(server(mail.port), ENVELOPE, MESSAGE, { helo: "afoideli.test", connector: pretendConnector() }));

    expect([error.stage, error.code]).toEqual([named, code]);
    expect(mail.received).toHaveLength(0);
  });

  it("gives up on a server that does not answer, within the reply's time limit", async () => {
    const mail = await serve();
    mail.silenceNext("message");
    const started = Date.now();
    const error = await failure(sendMail(server(mail.port), ENVELOPE, MESSAGE, { helo: "afoideli.test", connector: pretendConnector(), replyTimeoutMs: 200 }));

    expect([error.stage, error.code]).toEqual(["message", null]);
    expect(Date.now() - started).toBeLessThan(5000);
  });

  it("gives up when the whole exchange passes its deadline", async () => {
    const mail = await serve();
    mail.silenceNext("greeting");
    const error = await failure(sendMail(server(mail.port), ENVELOPE, MESSAGE, { helo: "afoideli.test", connector: pretendConnector(), deadlineMs: 150 }));
    expect([error.stage, error.code]).toEqual(["greeting", null]);
  });

  it("refuses a command that holds a line break before writing it, so no second command can ride on it", async () => {
    const mail = await serve();
    const error = await failure(
      sendMail(server(mail.port), { from: "site@afoideli.test>\r\nRCPT TO:<stranger@elsewhere.test", to: ["owner@afoideli.test"] }, MESSAGE, {
        helo: "afoideli.test",
        connector: pretendConnector(),
      }),
    );

    expect(error.stage).toBe("sender");
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(mail.received).toHaveLength(0);
  });

  it("never opens a connection without TLS to another machine, nor sends credentials over one", async () => {
    let opened = false;
    const connector: SmtpConnector = {
      open: async () => {
        opened = true;
        throw new Error("not reached");
      },
      upgrade: async (socket) => socket,
    };
    const error = await failure(sendMail(server(25, { security: "none", user: "u", password: "p" }), ENVELOPE, MESSAGE, { helo: "afoideli.test", connector }));

    expect(error.stage).toBe("connect");
    expect(opened).toBe(false);
  });

  it("sends through a relay on this machine without TLS, credentials included", async () => {
    const mail = await serve({ auth: ["PLAIN"] });
    await sendMail({ host: "127.0.0.1", port: mail.port, security: "none", user: "relay", password: "local" }, ENVELOPE, MESSAGE, { helo: "afoideli.test" });

    expect(mail.received[0]?.auth).toEqual({ user: "relay", password: "local" });
  });

  it("names a connection that cannot be made, with no code", async () => {
    const mail = await serve();
    const port = mail.port;
    await mail.close();
    fake = null;
    const error = await failure(sendMail({ host: "127.0.0.1", port, security: "none", user: null, password: null }, ENVELOPE, MESSAGE, { helo: "afoideli.test" }));
    expect([error.stage, error.code]).toEqual(["connect", null]);
  });

  it("names a reply that is not SMTP and one too long to be a reply", async () => {
    const { createServer } = await import("node:net");
    for (const greeting of ["HTTP/1.1 400 Bad Request\r\n", `220 ${"x".repeat(5000)}\r\n`]) {
      const raw = createServer((socket) => socket.end(greeting));
      await new Promise<void>((resolve) => raw.listen(0, "127.0.0.1", resolve));
      const { port } = raw.address() as { port: number };
      const error = await failure(sendMail({ host: "127.0.0.1", port, security: "none", user: null, password: null }, ENVELOPE, MESSAGE, { helo: "afoideli.test" }));
      expect([error.stage, error.code]).toEqual(["greeting", null]);
      await new Promise<void>((resolve) => raw.close(() => resolve()));
    }
  });

  it("counts a message as sent when the server accepts it, without waiting more than QUIT_TIMEOUT_MS on QUIT (note 9 of the review)", async () => {
    const mail = await serve();
    mail.silenceNext("quit");
    const started = Date.now();
    await sendMail(server(mail.port), ENVELOPE, MESSAGE, { helo: "afoideli.test", connector: pretendConnector(), replyTimeoutMs: 10_000 });
    expect(Date.now() - started).toBeLessThan(QUIT_TIMEOUT_MS + 1000);
    expect(mail.received).toHaveLength(1);
  });

  it("names a message whose answer never came by its stage and no code, so that the action can say it may have been sent", async () => {
    const mail = await serve();
    mail.silenceNext("message");
    const error = await failure(sendMail(server(mail.port), ENVELOPE, MESSAGE, { helo: "afoideli.test", connector: pretendConnector(), replyTimeoutMs: 200 }));
    expect([error.stage, error.code]).toEqual(["message", null]);
  });
});
