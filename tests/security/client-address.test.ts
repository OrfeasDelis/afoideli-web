// lib/security/client-address.ts: the address the per-address limits count by. Next.js gives a proxy and a route handler
// no socket, only X-Forwarded-For, which it fills with the connection's address when the request carries none. The last
// entry is the one the nearest proxy wrote; anything that is not an address is "unknown".
import { describe, expect, it } from "vitest";
import { clientAddress, UNKNOWN_ADDRESS } from "@/lib/security/client-address";

const from = (value: string | null): string => clientAddress(new Headers(value === null ? {} : { "x-forwarded-for": value }));

describe("clientAddress", () => {
  it("reads an IPv4 or IPv6 address", () => {
    expect(from("203.0.113.7")).toBe("203.0.113.7");
    expect(from("2001:db8::1")).toBe("2001:db8::1");
    expect(from("2001:DB8::A")).toBe("2001:db8::a");
  });

  it("takes the last entry, the one the nearest proxy wrote", () => {
    expect(from("198.51.100.1, 203.0.113.7")).toBe("203.0.113.7");
    expect(from("forged, 203.0.113.7")).toBe("203.0.113.7");
  });

  it("reads an IPv4 address in IPv6 form as the IPv4 address, so that one visitor has one key", () => {
    expect(from("::ffff:127.0.0.1")).toBe("127.0.0.1");
    expect(from("::FFFF:203.0.113.7")).toBe("203.0.113.7");
  });

  it.each([
    ["no header", null],
    ["an empty header", ""],
    ["a name", "localhost"],
    ["an octet over 255", "203.0.113.256"],
    ["three octets", "203.0.113"],
    ["a port", "203.0.113.7:8080"],
    ["a zone", "fe80::1%eth0"],
    ["a bracketed address", "[2001:db8::1]"],
    ["an address too long to be one", `${"1:".repeat(30)}1`],
    ["a trailing comma", "203.0.113.7,"],
  ])("is unknown for %s", (_label, value) => {
    expect(from(value)).toBe(UNKNOWN_ADDRESS);
  });
});
