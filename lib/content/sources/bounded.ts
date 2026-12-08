// A bound on the files the content layer opens at once. A Vercel function has about 1,024 file descriptors, shared by
// every request its instance serves; reading the 1,252 files of content/ all at once ran out of them (EMFILE) on the
// site's first deployment. Pure: no import.

/** Files read at once: enough to keep the disk busy, a small share of any host's descriptors. */
export const READ_CONCURRENCY = 32;

/**
 * `run` over every item, at most `limit` at a time, answering in the items' order. The first failure rejects the whole,
 * and no item is started after it.
 */
export async function mapBounded<T, R>(items: readonly T[], limit: number, run: (item: T, index: number) => Promise<R>): Promise<R[]> {
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError("mapBounded: the limit is a whole number of at least 1");
  const results = new Array<R>(items.length);
  let next = 0;
  let failed = false;
  const worker = async (): Promise<void> => {
    while (!failed && next < items.length) {
      const index = next;
      next += 1;
      try {
        results[index] = await run(items[index] as T, index);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
