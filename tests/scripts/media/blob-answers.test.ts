// How @vercel/blob 2.4.0 itself throws Vercel's answers that hold for a whole store, and how media:upload reads them:
// the library runs for real, and its requests go to undici's mock in place of the network (no request leaves).
import { MockAgent, getGlobalDispatcher, setGlobalDispatcher, type Dispatcher } from "undici";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { STORE_REFUSES, storeErrorOf } from "../../../scripts/media-upload.ts";

const TOKEN = "vercel_blob_rw_abc123_notarealsecret";
let previous: Dispatcher;
let agent: MockAgent;
let retries: string | undefined;

beforeEach(() => {
  retries = process.env.VERCEL_BLOB_RETRIES;
  process.env.VERCEL_BLOB_RETRIES = "0";
  previous = getGlobalDispatcher();
  agent = new MockAgent();
  agent.disableNetConnect();
  setGlobalDispatcher(agent);
});

afterEach(async () => {
  setGlobalDispatcher(previous);
  await agent.close();
  if (retries === undefined) delete process.env.VERCEL_BLOB_RETRIES;
  else process.env.VERCEL_BLOB_RETRIES = retries;
});

/** What the library throws for a put that Vercel answers with this status and error. */
async function putAnswered(status: number, code: string, message: string): Promise<{ error: unknown; classes: Readonly<Record<string, unknown>> }> {
  agent.get("https://vercel.com").intercept({ path: /.*/u, method: "PUT" }).reply(status, { error: { code, message } });
  const blob = await import("@vercel/blob");
  try {
    await blob.put("media/a.webp", Buffer.from("x"), { access: "public", token: TOKEN, addRandomSuffix: false });
  } catch (error) {
    return { error, classes: blob as unknown as Readonly<Record<string, unknown>> };
  }
  throw new Error("the put was not refused");
}

describe("Vercel's answers for a whole store, through the real library", () => {
  it("a public upload to a private store arrives as a plain BlobError in Vercel's words, and ends the run", async () => {
    const { error, classes } = await putAnswered(400, "bad_request", "Cannot use public access on a private store. The store is configured with private access.");
    expect((error as Error).constructor.name).toBe("BlobError");
    expect((error as Error).message).toBe("Vercel Blob: Cannot use public access on a private store. The store is configured with private access.");
    const read = storeErrorOf(error, classes);
    expect(read.kind).toBe("fatal");
    expect(read.message.startsWith(`${STORE_REFUSES}: it is a private store`)).toBe(true);
  });

  it.each([
    [403, "forbidden", "BlobAccessError", "the token was refused"],
    [404, "store_not_found", "BlobStoreNotFoundError", "the store the token names does not exist"],
    [403, "store_suspended", "BlobStoreSuspendedError", "the store is suspended"],
  ])("%i %s arrives as %s and ends the run", async (status, code, name, meaning) => {
    const { error, classes } = await putAnswered(status, code, "refused");
    expect((error as Error).constructor.name).toBe(name);
    const read = storeErrorOf(error, classes);
    expect(read.kind).toBe("fatal");
    expect(read.message.startsWith(`${STORE_REFUSES}: ${meaning}`)).toBe(true);
  });

  it("another bad request is the one file's", async () => {
    const { error, classes } = await putAnswered(400, "bad_request", "Some field is wrong.");
    expect(storeErrorOf(error, classes).kind).toBe("item");
  });
});
