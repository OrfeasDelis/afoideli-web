// The SMTP client's real TLS (lib/mail/smtp.ts, NODE_CONNECTOR), against mail servers on this machine with certificates
// made by the test (openssl): implicit TLS and STARTTLS send with a trusted certificate; a certificate for another host,
// an untrusted one, a server that does not offer STARTTLS, and NODE_TLS_REJECT_UNAUTHORIZED=0 in the environment are each
// refused before the password is sent (finding 4 of the security review, and its "Tests" section). The client runs in a
// process of its own (tests/fixtures/send-mail-child.ts), started with the certificate authority it should trust.
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer as createNetServer, type Server, type Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer as createTlsServer, createSecureContext, TLSSocket, type SecureContext } from "node:tls";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const CHILD = join(import.meta.dirname, "../fixtures/send-mail-child.ts");
let dir = "";
const certs: Record<"good" | "wrongname" | "selfsigned", { readonly key: Buffer; readonly cert: Buffer }> = {} as never;

function openssl(...args: string[]): void {
  execFileSync("openssl", args, { cwd: dir, stdio: "ignore" });
}

/** A certificate signed by the test's authority, for the names given. */
function signed(name: string, cn: string, san: string): void {
  openssl("req", "-newkey", "rsa:2048", "-nodes", "-keyout", `${name}.key`, "-subj", `/CN=${cn}`, "-out", `${name}.csr`);
  writeFileSync(join(dir, `${name}.ext`), `subjectAltName=${san}\n`);
  openssl("x509", "-req", "-in", `${name}.csr`, "-CA", "ca.pem", "-CAkey", "ca.key", "-CAcreateserial", "-days", "2", "-out", `${name}.pem`, "-extfile", `${name}.ext`);
}

const pair = (name: string): { readonly key: Buffer; readonly cert: Buffer } => ({ key: readFileSync(join(dir, `${name}.key`)), cert: readFileSync(join(dir, `${name}.pem`)) });

interface Session {
  readonly passwords: string[];
  /** Connections the server received, before any handshake: a refusal counts only once the client did reach it. */
  connections: number;
}

/** A small mail server: implicit TLS, or plain with STARTTLS offered (or not), AUTH offered in every EHLO. */
function mailServer(mode: "tls" | "starttls" | "plain", keys: { readonly key: Buffer; readonly cert: Buffer }, session: Session): Server {
  const cert: SecureContext = createSecureContext(keys);
  const speak = (socket: Socket | TLSSocket, secure: boolean): void => {
    let buffer = "";
    let data = false;
    socket.on("error", () => undefined);
    socket.on("data", (chunk: Buffer) => {
      buffer += chunk.toString("latin1");
      let end = buffer.indexOf("\r\n");
      while (end !== -1) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (data) {
          if (line === ".") {
            data = false;
            socket.write("250 queued\r\n");
          }
        } else if (/^EHLO /iu.test(line)) {
          socket.write(`250-mail.test\r\n${mode === "starttls" && !secure ? "250-STARTTLS\r\n" : ""}250 AUTH PLAIN LOGIN\r\n`);
        } else if (/^STARTTLS/iu.test(line)) {
          socket.write("220 go ahead\r\n");
          socket.removeAllListeners("data");
          const upgraded = new TLSSocket(socket, { isServer: true, secureContext: cert });
          speak(upgraded, true);
          return;
        } else if (/^AUTH PLAIN /iu.test(line)) {
          session.passwords.push(Buffer.from(line.slice(11), "base64").toString("utf8").split("\0")[2] ?? "");
          socket.write("235 ok\r\n");
        } else if (/^DATA/iu.test(line)) {
          data = true;
          socket.write("354 go\r\n");
        } else if (/^QUIT/iu.test(line)) {
          socket.end("221 bye\r\n");
        } else {
          socket.write("250 ok\r\n");
        }
        end = buffer.indexOf("\r\n");
      }
    });
  };
  if (mode === "tls") {
    const server = createTlsServer({ ...keys }, (socket) => {
      socket.write("220 mail.test\r\n");
      speak(socket, true);
    });
    server.on("connection", () => (session.connections += 1));
    server.on("tlsClientError", () => undefined);
    return server;
  }
  return createNetServer((socket) => {
    session.connections += 1;
    socket.write("220 mail.test\r\n");
    speak(socket, false);
  });
}

async function listen(server: Server): Promise<number> {
  // Every address of this machine, so that «localhost» reaches it whether it resolves to 127.0.0.1 or ::1.
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address();
  return typeof address === "object" && address !== null ? address.port : 0;
}

/** Sends through a server of the given kind, from a client process that trusts the test's authority. */
async function send(mode: "tls" | "starttls" | "plain", cert: keyof typeof certs, env: Readonly<Record<string, string>> = {}): Promise<{ readonly result: Record<string, unknown>; readonly passwords: readonly string[]; readonly connections: number }> {
  const session: Session = { passwords: [], connections: 0 };
  const server = mailServer(mode, certs[cert], session);
  const port = await listen(server);
  const security = mode === "tls" ? "tls" : "starttls";
  const output = await new Promise<string>((resolve) => {
    const child = spawn(process.execPath, [CHILD, "localhost", String(port), security, "site@afoideli.test", "secret-password"], {
      env: { ...process.env, NODE_EXTRA_CA_CERTS: join(dir, "ca.pem"), NODE_NO_WARNINGS: "1", ...env },
    });
    let out = "";
    child.stdout.on("data", (chunk: Buffer) => (out += chunk.toString()));
    child.on("close", () => resolve(out));
  });
  server.close();
  return { result: JSON.parse(output.trim().split("\n").at(-1) ?? "{}") as Record<string, unknown>, passwords: session.passwords, connections: session.connections };
}

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "smtp-tls-"));
  openssl("req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", "ca.key", "-subj", "/CN=Test CA", "-days", "2", "-out", "ca.pem");
  signed("good", "localhost", "DNS:localhost,IP:127.0.0.1");
  signed("wrongname", "mail.elsewhere.test", "DNS:mail.elsewhere.test");
  openssl("req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", "selfsigned.key", "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost", "-days", "2", "-out", "selfsigned.pem");
  certs.good = pair("good");
  certs.wrongname = pair("wrongname");
  certs.selfsigned = pair("selfsigned");
}, 30_000);

afterAll(() => {
  if (dir !== "") rmSync(dir, { recursive: true, force: true });
});

describe("the SMTP client over real TLS", () => {
  it("sends over implicit TLS and over STARTTLS to a server whose certificate it trusts, signing in after the handshake", async () => {
    for (const mode of ["tls", "starttls"] as const) {
      const { result, passwords } = await send(mode, "good");
      expect(result, mode).toEqual({ outcome: "sent" });
      expect(passwords, mode).toEqual(["secret-password"]);
    }
  }, 30_000);

  it.each([
    ["a certificate for another host, implicit TLS", "tls", "wrongname", "connect"],
    ["a certificate for another host, STARTTLS", "starttls", "wrongname", "starttls"],
    ["an untrusted certificate, implicit TLS", "tls", "selfsigned", "connect"],
    ["an untrusted certificate, STARTTLS", "starttls", "selfsigned", "starttls"],
    ["a server that does not offer STARTTLS", "plain", "good", "starttls"],
  ] as const)("refuses %s, and never sends the password", async (_label, mode, cert, stage) => {
    const { result, passwords, connections } = await send(mode, cert);
    expect(connections).toBe(1);
    expect(result).toMatchObject({ outcome: "failed", stage });
    expect(passwords).toEqual([]);
  }, 30_000);

  it.each([
    ["implicit TLS", "tls", "connect"],
    ["STARTTLS", "starttls", "starttls"],
  ] as const)("still refuses an untrusted certificate over %s with NODE_TLS_REJECT_UNAUTHORIZED=0 in the environment", async (_label, mode, stage) => {
    const { result, passwords, connections } = await send(mode, "selfsigned", { NODE_TLS_REJECT_UNAUTHORIZED: "0" });
    expect(connections).toBe(1);
    expect(result).toMatchObject({ outcome: "failed", stage });
    expect(passwords).toEqual([]);
  }, 30_000);
});
