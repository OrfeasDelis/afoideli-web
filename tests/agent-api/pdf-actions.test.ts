// lib/agent-api/pdf-actions.ts: the name tokens of actions a PDF reader may run or follow, counted in the file's bytes as
// written uncompressed; a token is a whole name, ended by whitespace, a delimiter or the end.
import { describe, expect, it } from "vitest";
import { blockingActions, countPdfActions } from "@/lib/agent-api/pdf-actions";

const pdf = (body: string): Uint8Array => new TextEncoder().encode(`%PDF-1.7\n${body}\n%%EOF\n`);

describe("countPdfActions", () => {
  it("counts each action token, as a whole name only", () => {
    const bytes = pdf("1 0 obj << /OpenAction 2 0 R /AA << /O 3 0 R >> >> endobj 2 0 obj << /S /JavaScript /JS (app.alert(1)) >> endobj /URI(x)/URI /AAA /JSX /Launch[");
    expect(countPdfActions(bytes)).toEqual({ OpenAction: 1, AA: 1, JavaScript: 1, JS: 1, URI: 2, Launch: 1 });
  });

  it("finds nothing in a PDF without such tokens, which proves nothing about compressed streams", () => {
    expect(countPdfActions(pdf("1 0 obj << /Type /Catalog >> endobj"))).toEqual({});
  });

  it("counts a token the bytes end with, and none that the end cuts off", () => {
    expect(countPdfActions(new TextEncoder().encode("<< /Launch /JS"))).toEqual({ Launch: 1, JS: 1 });
    expect(countPdfActions(new TextEncoder().encode("<< /S /JavaScr"))).toEqual({});
  });
});

describe("blockingActions", () => {
  it("names the tokens that need the owner's acknowledgement, and not the others", () => {
    expect(blockingActions({ OpenAction: 1, URI: 3, AA: 1, GoToR: 1 })).toEqual([]);
    expect(blockingActions({ JavaScript: 1, URI: 1, EmbeddedFile: 2, SubmitForm: 1, RichMedia: 1, Launch: 1, JS: 1 })).toEqual(["JS", "JavaScript", "Launch", "EmbeddedFile", "SubmitForm", "RichMedia"]);
    expect(blockingActions(undefined)).toEqual([]);
  });
});
