// lib/agent-api/auth.ts: `Authorization: Bearer <key>` only, the key in the form agent:keygen prints, its digest compared
// with the agent's and the owner's. Keys are generated for the run; the API never sees them, only their digests.
import { describe, expect, it } from "vitest";
import { authenticate } from "@/lib/agent-api/auth";
import { randomSecret, sha256Hex } from "@/lib/security/secrets";

const agentKey = randomSecret();
const ownerKey = randomSecret();
const keys = { agent: sha256Hex(agentKey), owner: sha256Hex(ownerKey) };

describe("authenticate", () => {
  it("names the agent and the owner by their key", () => {
    expect(authenticate(`Bearer ${agentKey}`, keys)).toEqual({
      ok: true,
      caller: { role: "agent", digest: keys.agent, actor: { role: "agent", key: keys.agent.slice(0, 8) } },
    });
    expect(authenticate(`Bearer ${ownerKey}`, keys)).toMatchObject({ ok: true, caller: { role: "owner" } });
  });

  it("reads the scheme in any case, and white space around the header", () => {
    expect(authenticate(`bearer ${agentKey}`, keys).ok).toBe(true);
    expect(authenticate(`  BEARER ${agentKey} `, keys).ok).toBe(true);
  });

  it("tells a request with no credentials from one with wrong ones", () => {
    expect(authenticate(null, keys)).toEqual({ ok: false, presented: false });
    expect(authenticate("  ", keys)).toEqual({ ok: false, presented: false });
  });

  it.each([
    ["another key", `Bearer ${randomSecret()}`],
    ["the key with one character changed", `Bearer ${agentKey.slice(0, -1)}${agentKey.endsWith("A") ? "B" : "A"}`],
    ["the key without its scheme", agentKey],
    ["the Basic scheme", `Basic ${Buffer.from(`agent:${agentKey}`).toString("base64")}`],
    ["the key twice", `Bearer ${agentKey} ${agentKey}`],
    ["a key too short", `Bearer ${agentKey.slice(1)}`],
    ["a key too long", `Bearer ${agentKey}A`],
    ["the key's digest", `Bearer ${keys.agent}`],
    ["a key with a character outside base64url", `Bearer ${agentKey.slice(0, -1)}+`],
  ])("refuses %s", (_label, header) => {
    expect(authenticate(header, keys)).toEqual({ ok: false, presented: true });
  });

  it("refuses every key for a role whose digest is not set", () => {
    expect(authenticate(`Bearer ${agentKey}`, { agent: null, owner: keys.owner })).toEqual({ ok: false, presented: true });
    expect(authenticate(`Bearer ${ownerKey}`, { agent: keys.agent, owner: null })).toEqual({ ok: false, presented: true });
  });
});
