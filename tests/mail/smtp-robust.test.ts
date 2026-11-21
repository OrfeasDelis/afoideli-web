// The SMTP client against servers that misbehave, over Node's own TCP (NODE_CONNECTOR, to a server on this machine, as
// security «none» allows): an endless reply line, endless reply lines at the greeting and after EHLO, a reply of mixed
// codes, a server that closes mid-command. Each send fails by its stage within a moment, and the client's socket is
// closed every time, so that no failure leaves a connection open (the security review's "Tests" section).
import { createServer, type Server, type Socket } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { sendMail, SmtpError } from "@/lib/mail/smtp";

let server: Server | null = null;

afterEach(async () => {
  await new Promise<void>((resolve) => (server === null ? resolve() : server.close(() => resolve())));
  server = null;
});

/** A server that runs `behave` on each connection, and tells when the client's side of it closed. */
async function misbehaving(behave: (socket: Socket) => void): Promise<{ readonly port: number; readonly closed: Promise<void> }> {
  let closedResolve: () => void = () => undefined;
  const closed = new Promise<void>((resolve) => (closedResolve = resolve));
  server = createServer((socket) => {
    socket.on("error", () => undefined);
    socket.on("close", () => closedResolve());
    behave(socket);
  });
  await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  return { port: typeof address === "object" && address !== null ? address.port : 0, closed };
}

async function attempt(port: number): Promise<SmtpError> {
  try {
    await sendMail({ host: "127.0.0.1", port, security: "none", user: null, password: null }, { from: "a@afoideli.test", to: ["b@afoideli.test"] }, "Subject: x\r\n\r\ny\r\n", {
      helo: "afoideli.test",
      replyTimeoutMs: 2000,
      deadlineMs: 5000,
    });
  } catch (error) {
    if (error instanceof SmtpError) return error;
    throw error;
  }
  throw new Error("sent");
}

const greet = (socket: Socket): void => {
  socket.write("220 hi\r\n");
};

describe("the SMTP client against a misbehaving server", () => {
  it.each([
    ["an endless reply line", (socket: Socket) => socket.write(`220 ${"x".repeat(10_000)}`), "greeting"],
    ["endless reply lines at the greeting", (socket: Socket) => socket.write("220-x\r\n".repeat(150)), "greeting"],
    [
      "endless reply lines after EHLO",
      (socket: Socket) => {
        greet(socket);
        socket.once("data", () => socket.write("250-x\r\n".repeat(150)));
      },
      "hello",
    ],
    [
      "a reply of mixed codes",
      (socket: Socket) => {
        greet(socket);
        socket.once("data", () => socket.write("250-x\r\n354 y\r\n"));
      },
      "hello",
    ],
    [
      "a close in the middle of a command",
      (socket: Socket) => {
        greet(socket);
        socket.once("data", () => socket.destroy());
      },
      "hello",
    ],
  ] as const)("fails on %s by its stage, quickly, and closes its socket", async (_label, behave, stage) => {
    const { port, closed } = await misbehaving(behave);
    const started = Date.now();
    const error = await attempt(port);
    expect(error.stage).toBe(stage);
    expect(Date.now() - started).toBeLessThan(1500);
    await expect(Promise.race([closed.then(() => "closed"), new Promise((resolve) => setTimeout(() => resolve("open"), 1000))])).resolves.toBe("closed");
  });

  it("closes its socket after a server that never answers, at the reply's time limit", async () => {
    const { port, closed } = await misbehaving(() => undefined);
    const error = await attempt(port);
    expect([error.stage, error.code]).toEqual(["greeting", null]);
    await expect(Promise.race([closed.then(() => "closed"), new Promise((resolve) => setTimeout(() => resolve("open"), 1000))])).resolves.toBe("closed");
  });
});
