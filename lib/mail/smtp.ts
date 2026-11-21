// A small SMTP client (RFC 5321) for one message at a time: the site sends one enquiry to the owner's own mail account
// and nothing else. Connect (TLS from the start, or plain then STARTTLS, or plain to a relay on this machine), EHLO,
// AUTH PLAIN or LOGIN, MAIL FROM, one RCPT TO per recipient, DATA, the message, QUIT. Each command waits for its reply;
// nothing is pipelined. Hardened where hand-written clients have failed:
//   - TLS is verified (the certificate chain and the host name, whatever the environment says), at TLS 1.2 or later; STARTTLS is
//     required when asked for, never skipped when the server does not offer it;
//   - bytes the server sends after its answer to STARTTLS and before the handshake are refused, not read as a reply
//     inside TLS (the plaintext command injection of CVE-2011-0411);
//   - credentials are never sent over a connection without TLS, but to this machine;
//   - every command is one line: a CR or LF in one is refused before anything is written;
//   - the message is dot-stuffed and ends with the one terminator, so no line of it can end the data early;
//   - replies are bounded in line length and count, every reply has a time limit and the whole exchange a deadline.
// An error names the stage and the server's reply code, never the server's words, which may repeat an address.
import { isIP, connect as connectNet, type Socket } from "node:net";
import { connect as connectTls } from "node:tls";
import type { Duplex } from "node:stream";
import type { SmtpSecurity } from "../env.ts";
import { isLoopbackHost } from "../env.ts";

export interface SmtpServer {
  readonly host: string;
  readonly port: number;
  readonly security: SmtpSecurity;
  readonly user: string | null;
  readonly password: string | null;
}

export interface SmtpEnvelope {
  /** The envelope sender, MAIL FROM: the sending account's address. */
  readonly from: string;
  /** One RCPT TO each. */
  readonly to: readonly string[];
}

export type SmtpStage = "connect" | "greeting" | "hello" | "starttls" | "auth" | "sender" | "recipient" | "data" | "message";

export class SmtpError extends Error {
  readonly stage: SmtpStage;
  /** The server's reply code, or null when there was no reply (a closed connection, a time limit, a refused handshake). */
  readonly code: number | null;

  constructor(stage: SmtpStage, code: number | null, message: string) {
    super(`smtp ${stage}${code === null ? "" : ` ${code}`}: ${message}`);
    this.name = "SmtpError";
    this.stage = stage;
    this.code = code;
  }
}

/** How the client reaches the server; tests give their own, over a socket pair with no TLS. */
export interface SmtpConnector {
  /** The connection itself: plain, or TLS from the start, open and ready. */
  open(server: SmtpServer, signal: AbortSignal): Promise<Duplex>;
  /** TLS over the open plain connection, after STARTTLS: handshake done and the certificate verified. */
  upgrade(socket: Duplex, host: string, signal: AbortSignal): Promise<Duplex>;
}

export interface SmtpOptions {
  /** The name the client gives itself in EHLO: the sending address's domain. */
  readonly helo: string;
  /** How long one reply may take. */
  readonly replyTimeoutMs?: number;
  /** How long the whole exchange may take. */
  readonly deadlineMs?: number;
  readonly connector?: SmtpConnector;
}

interface Reply {
  readonly code: number;
  /** The words after each line's code, the first line's first. */
  readonly lines: readonly string[];
}

const REPLY_TIMEOUT_MS = 20_000;
const DEADLINE_MS = 45_000;
/** How long a sent message waits for the answer to QUIT. */
export const QUIT_TIMEOUT_MS = 2000;
/** RFC 5321 keeps a reply line within 512 octets; this allows four times that, and no more. */
const MAX_LINE = 2048;
const MAX_REPLY_LINES = 100;
const REPLY_LINE = /^(\d{3})(?:([ -])(.*))?$/su;

interface Waiter {
  readonly resolve: (reply: Reply) => void;
  readonly reject: (error: Error) => void;
}

/** A reply to a command, read line by line from the connection; one waits at a time, as nothing is pipelined. */
class ReplyReader {
  #partial = "";
  readonly #lines: string[] = [];
  #waiter: Waiter | null = null;
  #failure: Error | null = null;
  readonly #socket: Duplex;
  readonly #onData = (chunk: Buffer): void => this.#take(chunk);
  readonly #onEnd = (): void => this.#fail(new Error("the server closed the connection"));
  readonly #onError = (): void => this.#fail(new Error("the connection failed"));

  constructor(socket: Duplex) {
    this.#socket = socket;
    socket.on("data", this.#onData);
    socket.on("end", this.#onEnd);
    socket.on("close", this.#onEnd);
    socket.on("error", this.#onError);
  }

  /** Whether anything was received that no reply has used: before a TLS handshake, nothing may be. */
  get idle(): boolean {
    return this.#partial === "" && this.#lines.length === 0;
  }

  /** Stops reading this connection: before STARTTLS's handshake takes it over, or at the end. */
  detach(): void {
    this.#socket.off("data", this.#onData);
    this.#socket.off("end", this.#onEnd);
    this.#socket.off("close", this.#onEnd);
    this.#socket.off("error", this.#onError);
  }

  next(timeoutMs: number): Promise<Reply> {
    if (this.#waiter !== null) return Promise.reject(new Error("a reply is already awaited"));
    return new Promise<Reply>((resolve, reject) => {
      const timer = setTimeout(() => this.#fail(new Error("the server did not answer in time")), timeoutMs);
      this.#waiter = {
        resolve: (reply) => {
          clearTimeout(timer);
          resolve(reply);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      };
      this.#pump();
    });
  }

  #take(chunk: Buffer): void {
    // latin1 keeps one character per byte, so a reply's length is counted in bytes; replies are ASCII.
    const parts = (this.#partial + chunk.toString("latin1")).split("\n");
    this.#partial = parts.pop() ?? "";
    for (const line of parts) this.#lines.push(line.endsWith("\r") ? line.slice(0, -1) : line);
    if (this.#partial.length > MAX_LINE || this.#lines.some((line) => line.length > MAX_LINE)) {
      this.#refuse("the server sent a line too long for a reply");
      return;
    }
    if (this.#lines.length > MAX_REPLY_LINES) {
      this.#refuse("the server sent more lines than a reply holds");
      return;
    }
    this.#pump();
  }

  /** A breach of the protocol: what was received is dropped unread, and every reply from now on fails. */
  #refuse(reason: string): void {
    this.#lines.length = 0;
    this.#partial = "";
    this.#fail(new Error(reason));
  }

  /** Hands the waiting command its reply once the reply's last line has come, or the failure once nothing else can. */
  #pump(): void {
    if (this.#waiter === null) return;
    const end = this.#lines.findIndex((line) => REPLY_LINE.exec(line)?.[2] !== "-");
    if (end === -1) {
      if (this.#failure !== null) this.#settle((waiter) => waiter.reject(this.#failure ?? new Error("the connection failed")));
      return;
    }
    const parsed = this.#lines.splice(0, end + 1).map((line) => REPLY_LINE.exec(line));
    const code = parsed[0]?.[1];
    if (code === undefined || parsed.some((match) => match === null || match[1] !== code)) {
      this.#refuse("the server sent a reply that is not SMTP");
      return;
    }
    this.#settle((waiter) => waiter.resolve({ code: Number(code), lines: parsed.map((match) => match?.[3] ?? "") }));
  }

  #fail(error: Error): void {
    this.#failure ??= error;
    this.#pump();
  }

  #settle(act: (waiter: Waiter) => void): void {
    const waiter = this.#waiter;
    if (waiter === null) return;
    this.#waiter = null;
    act(waiter);
  }
}

/** Waits for an event of the socket, or fails on its error or the signal. */
function once(socket: Duplex, event: string, signal: AbortSignal): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const cleanup = (): void => {
      socket.off(event, onEvent);
      socket.off("error", onError);
      signal.removeEventListener("abort", onAbort);
    };
    const onEvent = (): void => {
      cleanup();
      resolve();
    };
    const onError = (): void => {
      cleanup();
      reject(new Error("the connection failed"));
    };
    const onAbort = (): void => {
      cleanup();
      reject(new Error("the exchange ran out of time"));
    };
    socket.once(event, onEvent);
    socket.once("error", onError);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

/** The TLS name of a host: none for an IP address, which SNI cannot carry (RFC 6066, 3). */
function serverName(host: string): string | undefined {
  return isIP(host) === 0 ? host : undefined;
}

/** The socket once the event has come; destroyed when it fails or the deadline passes first. */
async function ready<T extends Duplex>(socket: T, event: string, signal: AbortSignal): Promise<T> {
  try {
    await once(socket, event, signal);
    return socket;
  } catch (error) {
    socket.destroy();
    throw error;
  }
}

/**
 * Node's own sockets: TCP, and TLS verified against the host at 1.2 or later. rejectUnauthorized is written out: left
 * out, Node takes it from NODE_TLS_REJECT_UNAUTHORIZED, and «=0» in the service's environment (a common copy-paste fix
 * for a certificate error) would send the mailbox's password to any server (finding 4 of the security review).
 */
export const NODE_CONNECTOR: SmtpConnector = {
  open(server, signal) {
    if (server.security === "tls") {
      return ready(connectTls({ host: server.host, port: server.port, servername: serverName(server.host), minVersion: "TLSv1.2", rejectUnauthorized: true }), "secureConnect", signal);
    }
    return ready(connectNet({ host: server.host, port: server.port }), "connect", signal);
  },
  upgrade(socket, host, signal) {
    return ready(connectTls({ socket: socket as Socket, host, servername: serverName(host), minVersion: "TLSv1.2", rejectUnauthorized: true }), "secureConnect", signal);
  },
};

/** The AUTH mechanisms an EHLO reply offers, upper case: «AUTH PLAIN LOGIN» and the old «AUTH=PLAIN». */
function mechanisms(hello: Reply): ReadonlySet<string> {
  const line = hello.lines.slice(1).find((entry) => /^AUTH[ =]/iu.test(entry));
  return new Set((line ?? "").slice(5).toUpperCase().split(/\s+/u).filter((name) => name !== ""));
}

function offers(hello: Reply, extension: string): boolean {
  return hello.lines.slice(1).some((entry) => entry.toUpperCase().split(/\s+/u)[0] === extension);
}

/** The message with every line that starts with a dot doubled (RFC 5321, 4.5.2), and the terminator after it. */
export function dataOf(message: string): string {
  const body = message.endsWith("\r\n") ? message : `${message}\r\n`;
  return `${body.replace(/^\./gmu, "..")}.\r\n`;
}

const base64 = (text: string): string => Buffer.from(text, "utf8").toString("base64");

/** One exchange with the server, from the open connection to the accepted message. */
class Exchange {
  #socket: Duplex;
  #reader: ReplyReader;
  readonly #replyTimeoutMs: number;

  constructor(socket: Duplex, replyTimeoutMs: number) {
    this.#socket = socket;
    this.#reader = new ReplyReader(socket);
    this.#replyTimeoutMs = replyTimeoutMs;
  }

  async expect(stage: SmtpStage, accepted: readonly number[], timeoutMs = this.#replyTimeoutMs): Promise<Reply> {
    let reply: Reply;
    try {
      reply = await this.#reader.next(timeoutMs);
    } catch (error) {
      throw new SmtpError(stage, null, error instanceof Error ? error.message : "the connection failed");
    }
    if (!accepted.includes(reply.code)) throw new SmtpError(stage, reply.code, "the server refused");
    return reply;
  }

  async command(stage: SmtpStage, line: string, accepted: readonly number[], timeoutMs?: number): Promise<Reply> {
    if (/[\r\n]/u.test(line)) throw new SmtpError(stage, null, "a command holds a line break");
    this.#socket.write(`${line}\r\n`);
    return this.expect(stage, accepted, timeoutMs);
  }

  async write(stage: SmtpStage, data: string, accepted: readonly number[]): Promise<Reply> {
    this.#socket.write(data);
    return this.expect(stage, accepted);
  }

  /** STARTTLS: nothing may wait unread when the handshake begins; then the reader follows the TLS connection. */
  async secure(upgrade: (socket: Duplex) => Promise<Duplex>): Promise<void> {
    await this.command("starttls", "STARTTLS", [220]);
    if (!this.#reader.idle) throw new SmtpError("starttls", null, "the server sent data before the TLS handshake");
    this.#reader.detach();
    try {
      this.#socket = await upgrade(this.#socket);
    } catch (error) {
      throw new SmtpError("starttls", null, error instanceof Error ? error.message : "the TLS handshake failed");
    }
    this.#reader = new ReplyReader(this.#socket);
  }

  close(): void {
    this.#reader.detach();
    this.#socket.destroy();
  }

  get socket(): Duplex {
    return this.#socket;
  }
}

async function authenticate(exchange: Exchange, hello: Reply, user: string, password: string): Promise<void> {
  const offered = mechanisms(hello);
  if (offered.has("PLAIN")) {
    await exchange.command("auth", `AUTH PLAIN ${base64(`\0${user}\0${password}`)}`, [235]);
    return;
  }
  if (offered.has("LOGIN")) {
    await exchange.command("auth", "AUTH LOGIN", [334]);
    await exchange.command("auth", base64(user), [334]);
    await exchange.command("auth", base64(password), [235]);
    return;
  }
  throw new SmtpError("auth", null, "the server offers neither AUTH PLAIN nor AUTH LOGIN");
}

/**
 * Sends one message: resolves once the server has accepted it (250 after the data), rejects with an SmtpError otherwise.
 * The connection is closed either way.
 */
export async function sendMail(server: SmtpServer, envelope: SmtpEnvelope, message: string, options: SmtpOptions): Promise<void> {
  if (envelope.to.length === 0) throw new SmtpError("recipient", null, "no recipient");
  if (server.security === "none" && !isLoopbackHost(server.host)) throw new SmtpError("connect", null, "a connection without TLS is only for this machine");
  const connector = options.connector ?? NODE_CONNECTOR;
  const replyTimeoutMs = options.replyTimeoutMs ?? REPLY_TIMEOUT_MS;
  const deadline = new AbortController();
  const timer = setTimeout(() => deadline.abort(), options.deadlineMs ?? DEADLINE_MS);
  let exchange: Exchange | null = null;
  try {
    let socket: Duplex;
    try {
      socket = await connector.open(server, deadline.signal);
    } catch (error) {
      throw new SmtpError("connect", null, error instanceof Error ? error.message : "the connection failed");
    }
    const current = new Exchange(socket, replyTimeoutMs);
    exchange = current;
    // The deadline ends the exchange wherever it stands: the reply being awaited fails as the connection closes.
    deadline.signal.addEventListener("abort", () => current.socket.destroy(), { once: true });
    await current.expect("greeting", [220]);
    let hello = await current.command("hello", `EHLO ${options.helo}`, [250]);
    if (server.security === "starttls") {
      if (!offers(hello, "STARTTLS")) throw new SmtpError("starttls", null, "the server does not offer STARTTLS");
      await current.secure((plain) => connector.upgrade(plain, server.host, deadline.signal));
      hello = await current.command("hello", `EHLO ${options.helo}`, [250]);
    }
    if (server.user !== null && server.password !== null) {
      if (server.security === "none" && !isLoopbackHost(server.host)) throw new SmtpError("auth", null, "no credentials without TLS");
      await authenticate(current, hello, server.user, server.password);
    }
    await current.command("sender", `MAIL FROM:<${envelope.from}>`, [250]);
    for (const recipient of envelope.to) await current.command("recipient", `RCPT TO:<${recipient}>`, [250, 251]);
    await current.command("data", "DATA", [354]);
    await current.write("message", dataOf(message), [250]);
    // The message is accepted: QUIT is a courtesy, its failure changes nothing, and the visitor does not wait on it for
    // more than QUIT_TIMEOUT_MS (note 9 of the security review: a server that never answered QUIT held "sent" 20 s).
    await current.command("message", "QUIT", [221], QUIT_TIMEOUT_MS).catch(() => undefined);
  } finally {
    clearTimeout(timer);
    exchange?.close();
  }
}
