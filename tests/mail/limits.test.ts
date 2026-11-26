// lib/mail/limits.ts on a clock the test moves: the per-address window counts every request, refused or not; the
// per-network window counts only what costs the owner something, a message handed to the mail server, so that refused
// requests from one visitor cannot close the form to everyone who shares the network (a mobile carrier's NAT, say);
// the site's window counts messages too. The numbers of what one sender can do are measured here, window by window.
import { describe, expect, it } from "vitest";
import { createEnquiryLimits, ENQUIRY_LIMITS, networkKeyOf } from "@/lib/mail/limits";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

function clock(start = Date.UTC(2026, 10, 21, 10)): { now: () => number; advance: (ms: number) => void } {
  let time = start;
  return { now: () => time, advance: (ms) => (time += ms) };
}

/** A message from the address, as the action hands it on once every check has passed: true when it may go. */
function send(limits: ReturnType<typeof createEnquiryLimits>, address: string): boolean {
  if (!limits.fromAddress(address) || limits.full(address) !== null) return false;
  limits.sending(address);
  return true;
}

describe("the per-network window counts only messages sent (follow-up 4)", () => {
  it("leaves the neighbours of an address free however many refused requests it makes", () => {
    const limits = createEnquiryLimits({ now: clock().now });
    const own = Array.from({ length: 30 }, () => limits.fromAddress("203.0.113.50"));
    expect(own.filter(Boolean)).toHaveLength(ENQUIRY_LIMITS.address[0]?.limit ?? 0);
    expect(limits.fromAddress("203.0.113.51")).toBe(true);
    expect(limits.full("203.0.113.51")).toBeNull();
    // Refused requests from eleven addresses of one /24 close nothing either.
    for (let index = 1; index <= 11; index += 1) limits.fromAddress(`203.0.114.${index}`);
    expect(limits.fromAddress("203.0.114.200")).toBe(true);
  });

  it("closes a network to everyone in it for the rest of the hour once it has sent ten messages, at the door and at the send", () => {
    const time = clock();
    const limits = createEnquiryLimits({ now: time.now });
    const sent = Array.from({ length: 10 }, (_, index) => send(limits, `198.51.100.${index + 1}`));
    expect(sent).toEqual(Array.from({ length: 10 }, () => true));
    expect(limits.full("198.51.100.200")).toBe("network");
    expect(limits.fromAddress("198.51.100.200")).toBe(false);
    // Another network is not held back; the same network opens again when its hour is over.
    expect(send(limits, "198.51.101.1")).toBe(true);
    time.advance(HOUR);
    expect(send(limits, "198.51.100.201")).toBe(true);
  });

  it("looks without counting: asking whether there is room changes nothing", () => {
    const limits = createEnquiryLimits({ now: clock().now });
    for (let index = 0; index < 100; index += 1) expect(limits.full("198.51.102.1")).toBeNull();
    expect(Array.from({ length: 10 }, (_, index) => send(limits, `198.51.102.${index + 2}`)).every(Boolean)).toBe(true);
  });

  it("groups addresses into networks as before: an IPv4 /24, its IPv4-mapped forms, an IPv6 /48 however written", () => {
    expect(networkKeyOf("198.18.5.7")).toBe("198.18.5.0/24");
    const limits = createEnquiryLimits({ now: clock().now });
    for (let index = 1; index <= 10; index += 1) expect(send(limits, `2001:db8:77:${index.toString(16)}::1`)).toBe(true);
    expect(limits.full("2001:0DB8:0077:ffff::9")).toBe("network");
  });

  it("keeps the site's window over every network: thirty messages an hour from thirty networks, then none", () => {
    const limits = createEnquiryLimits({ now: clock().now });
    const sent = Array.from({ length: 30 }, (_, index) => send(limits, `100.${64 + index}.0.1`));
    expect(sent.every(Boolean)).toBe(true);
    expect(limits.full("100.200.0.1")).toBe("site");
  });
});

describe("what one sender can do now, in numbers (follow-up 4)", () => {
  it("one address alone: five messages, then its own window; ten minutes later five more, and its network is closed until the hour is over", () => {
    const time = clock();
    const limits = createEnquiryLimits({ now: time.now });
    const first = Array.from({ length: 6 }, () => send(limits, "198.19.2.1"));
    expect(first).toEqual([true, true, true, true, true, false]);
    expect(send(limits, "198.19.2.2")).toBe(true);
    // 5 sent by the address, 1 by its neighbour: the network has room for 4 more.
    time.advance(10 * MINUTE);
    expect(Array.from({ length: 5 }, () => send(limits, "198.19.2.1"))).toEqual([true, true, true, true, false]);
    expect(send(limits, "198.19.2.3")).toBe(false);
    expect(limits.full("198.19.2.3")).toBe("network");
    time.advance(50 * MINUTE);
    expect(send(limits, "198.19.2.3")).toBe(true);
  });

  it("one address alone closes its network for fifty minutes of two hours, then its own day is spent; the network's day is not", () => {
    const time = clock();
    const limits = createEnquiryLimits({ now: time.now });
    const burst = (): number => Array.from({ length: 5 }, () => send(limits, "198.19.4.1")).filter(Boolean).length;
    const sent = [burst()];
    time.advance(10 * MINUTE);
    sent.push(burst());
    expect(limits.full("198.19.4.2")).toBe("network");
    time.advance(50 * MINUTE);
    sent.push(burst());
    time.advance(10 * MINUTE);
    sent.push(burst());
    time.advance(10 * MINUTE);
    sent.push(burst());
    // Twenty messages, the address's day; the network's hour is full again until its second hour is over.
    expect(sent).toEqual([5, 5, 5, 5, 0]);
    expect(limits.full("198.19.4.2")).toBe("network");
    time.advance(40 * MINUTE);
    expect(limits.full("198.19.4.2")).toBeNull();
    expect(send(limits, "198.19.4.2")).toBe(true);
  });

  it("two addresses of one network close it for the rest of its day with thirty messages over two hours", () => {
    const time = clock();
    const limits = createEnquiryLimits({ now: time.now });
    const both = (): number => ["198.19.5.1", "198.19.5.2"].flatMap((address) => Array.from({ length: 5 }, () => send(limits, address))).filter(Boolean).length;
    const sent = [both()];
    time.advance(HOUR);
    sent.push(both());
    time.advance(HOUR);
    sent.push(both());
    expect(sent).toEqual([10, 10, 10]);
    time.advance(HOUR);
    expect(limits.full("198.19.5.3")).toBe("network");
    time.advance(21 * HOUR);
    expect(limits.full("198.19.5.3")).toBeNull();
  });
});
