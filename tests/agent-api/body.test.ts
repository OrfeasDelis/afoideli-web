// lib/agent-api/body.ts: a body is read with its limit enforced while it is read, and by its declared Content-Length before
// that; JSON comes as application/json in UTF-8; a file with the type its extension names; a request that takes no input
// carries none.
import { describe, expect, it } from "vitest";
import { mediaTypeOf, readBody, readJson, readMedia, readNothing } from "@/lib/agent-api/body";
import { AgentApiError } from "@/lib/agent-api/errors";

const request = (body: BodyInit | null, headers: Record<string, string> = {}): Request =>
  new Request("http://localhost/api/agent/v1/x", { method: "POST", headers, ...(body === null ? {} : { body, duplex: "half" }) } as RequestInit);

async function code(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AgentApiError) return error.code;
    throw error;
  }
  throw new Error("expected a refusal");
}

describe("mediaTypeOf", () => {
  it("reads the type and the charset, in lowercase", () => {
    expect(mediaTypeOf(new Headers({ "content-type": "Application/JSON; Charset=UTF-8" }))).toEqual({ type: "application/json", charset: "utf-8" });
    expect(mediaTypeOf(new Headers({ "content-type": 'application/json; charset="utf-8"' }))?.charset).toBe("utf-8");
    expect(mediaTypeOf(new Headers({ "content-type": "image/png" }))).toEqual({ type: "image/png", charset: null });
    expect(mediaTypeOf(new Headers())).toBeNull();
  });
});

describe("readBody", () => {
  it("reads a body within its limit", async () => {
    expect(await readBody(request("abc"), 3)).toEqual(Uint8Array.from([97, 98, 99]));
    expect(await readBody(request(null), 3)).toEqual(new Uint8Array(0));
  });

  it("refuses a body over its limit, declared or not", async () => {
    expect(await code(readBody(request("abcd"), 3))).toBe("payload_too_large");
    expect(await code(readBody(request("a", { "content-length": "4" }), 3))).toBe("payload_too_large");
  });

  it("refuses a Content-Length that is not a number of bytes", async () => {
    expect(await code(readBody(request("a", { "content-length": "1e3" }), 3))).toBe("bad_request");
  });
});

describe("readJson", () => {
  it("reads JSON sent as application/json", async () => {
    expect(await readJson(request('{"a":[1]}', { "content-type": "application/json" }))).toEqual({ a: [1] });
    expect(await readJson(request('{"a":1}', { "content-type": "application/json; charset=utf-8" }))).toEqual({ a: 1 });
  });

  it("refuses another type, another charset, or none", async () => {
    expect(await code(readJson(request("{}", { "content-type": "text/plain" })))).toBe("unsupported_media_type");
    expect(await code(readJson(request("{}", { "content-type": "application/json; charset=iso-8859-1" })))).toBe("unsupported_media_type");
    expect(await code(readJson(request("{}", { "content-type": "application/x-www-form-urlencoded" })))).toBe("unsupported_media_type");
  });

  it("refuses text that is not JSON, and bytes that are not UTF-8", async () => {
    expect(await code(readJson(request("{a:1}", { "content-type": "application/json" })))).toBe("invalid_json");
    expect(await code(readJson(request(Uint8Array.from([0x22, 0xc3, 0x22]), { "content-type": "application/json" })))).toBe("invalid_json");
  });
});

describe("readMedia", () => {
  it("takes a file sent with the type its extension names", async () => {
    expect(await readMedia(request(Uint8Array.from([1, 2]), { "content-type": "image/png" }), "png")).toEqual(Uint8Array.from([1, 2]));
    expect(await code(readMedia(request(Uint8Array.from([1, 2]), { "content-type": "image/jpeg" }), "png"))).toBe("unsupported_media_type");
    expect(await code(readMedia(request(Uint8Array.from([1, 2])), "pdf"))).toBe("unsupported_media_type");
  });
});

describe("readNothing", () => {
  it("takes no body, or an empty JSON object", async () => {
    await expect(readNothing(request(null))).resolves.toBeUndefined();
    await expect(readNothing(request("{ }", { "content-type": "application/json" }))).resolves.toBeUndefined();
  });

  it("refuses anything else", async () => {
    expect(await code(readNothing(request('{"a":1}', { "content-type": "application/json" })))).toBe("unexpected_body");
    expect(await code(readNothing(request("[]", { "content-type": "application/json" })))).toBe("unexpected_body");
    expect(await code(readNothing(request("{}", { "content-type": "text/plain" })))).toBe("unexpected_body");
    expect(await code(readNothing(request("x".repeat(100), { "content-type": "application/json" })))).toBe("unexpected_body");
  });
});
