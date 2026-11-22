// The records of one kind in the data folder, listed without reading the whole history on every request (CD-09): the
// folder's own entries are read and each record's file is stamped, in one pass (FileArea.stamps: its size, time and file
// identity, which every write changes, a write being a new file renamed into place; the files beside each record are
// never walked), and only a record whose stamp changed, or that is new, is read and parsed again. What is
// kept per record is its summary, small and of a fixed shape, never the whole record. The summaries are kept per process
// and checked against the disk on every call, so another process's write (the owner's command line, npm run serve) is
// seen at the next call. A record that does not parse throws, as reading it alone does: damage is reported, never hidden.
import type { FileArea } from "./store/types.ts";

export interface RecordIndex<S> {
  /** The summary of every record in the folder, in the order of the folder's names. */
  all(): Promise<readonly S[]>;
}

export interface RecordIndexOptions<S> {
  /** The folder of the records: changesets/, backups/. */
  readonly folder: string;
  /** The record's file in its own folder: changeset.json, publish.json. */
  readonly file: string;
  /** Whether a name in the folder is a record's id; any other name is passed over. */
  readonly isId: (name: string) => boolean;
  /** The summary of a record read from its file; throws when the file is not one. */
  readonly summarize: (id: string, bytes: Uint8Array) => S;
}

export function recordIndex<S>(data: FileArea, options: RecordIndexOptions<S>): RecordIndex<S> {
  const known = new Map<string, { readonly stamp: string; readonly summary: S }>();
  const summaryOf = async (id: string, stamp: string): Promise<S | null> => {
    const cached = known.get(id);
    if (cached?.stamp === stamp) return cached.summary;
    const bytes = await data.read(`${options.folder}/${id}/${options.file}`);
    if (bytes === null) return null;
    const summary = options.summarize(id, bytes);
    known.set(id, { stamp, summary });
    return summary;
  };
  return {
    async all() {
      const stamps = [...(await data.stamps(options.folder, options.file))].filter(([id]) => options.isId(id)).sort(([a], [b]) => a.localeCompare(b));
      const present = new Set(stamps.map(([id]) => id));
      for (const id of [...known.keys()]) if (!present.has(id)) known.delete(id);
      const summaries = await Promise.all(stamps.map(([id, stamp]) => summaryOf(id, stamp)));
      return summaries.filter((summary): summary is Awaited<S> => summary !== null);
    },
  };
}
