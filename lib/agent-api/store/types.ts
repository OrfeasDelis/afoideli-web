// The agent API's storage, behind one interface (docs/agent-api.md): three areas of files named by relative POSIX paths,
// and the data folder's lock. fs-store.ts implements it on this machine's disk. A Git-backed implementation, for a host
// that keeps no files written at run time (Vercel), would implement the same areas over a repository: content and media
// read from the deployed commit, a publish written as one commit (which the host then builds and deploys), changesets
// and the audit log kept in a branch or another store, the lock taken as a ref update that fails when the ref moved.
import type { PublicFiles } from "../../content/integrity/files.ts";
import type { ContentFiles } from "../../content/sources/load.ts";

export interface FileArea {
  /** The file's bytes, or null when there is none. */
  read(path: string): Promise<Uint8Array | null>;
  /** Writes the file whole: a temporary file beside it, renamed into place; its folders are created. */
  write(path: string, bytes: Uint8Array): Promise<void>;
  /** Appends to the file (the audit log), creating it and its folders; one append is one write. */
  append(path: string, bytes: Uint8Array): Promise<void>;
  /** Removes the file; nothing happens when there is none. */
  remove(path: string): Promise<void>;
  /** The file's size in bytes, or null when there is none. */
  size(path: string): Promise<number | null>;
  /** Every file under a folder ("" for the whole area), by its path in the area, sorted; links and hidden files are left out. */
  list(folder: string): Promise<readonly string[]>;
  /** Removes a folder and everything in it (never the area itself). */
  removeFolder(folder: string): Promise<void>;
  /** Renames a file within the area; refuses when the new name is taken, and throws ENOENT when there is no such file. */
  rename(from: string, to: string): Promise<void>;
  /** The names directly in a folder ("" for the area itself), files and folders, sorted; links and hidden ones are left out. */
  children(folder: string): Promise<readonly string[]>;
  /**
   * For each folder directly in `folder` (no link, no hidden one), the stamp of its file `file`: a text that changes
   * whenever that file is written (its identity, size and time). A folder without the file is left out.
   */
  stamps(folder: string, file: string): Promise<ReadonlyMap<string, string>>;
}

/** content/: the published records. */
export interface ContentArea extends FileArea {
  /** Every file, parsed as the site reads it (readContentDir in lib/content/sources/files.ts). */
  snapshot(): Promise<ContentFiles>;
}

/**
 * public/media/: its files by their paths in public/ ("media/a/b/c.webp"), read and written there only; any other path is
 * refused. On the owner's server public/media is a link to a shared folder, which the store follows (store/fs-store.ts).
 */
export interface MediaArea extends FileArea {
  /** public/ as integrity rule 4 reads it (diskPublicFiles in lib/content/sources/files.ts). */
  publicFiles(): PublicFiles;
}

export interface AgentStore {
  readonly content: ContentArea;
  readonly media: MediaArea;
  /** The data folder: changesets, backups, the audit log and the publish marker. */
  readonly data: FileArea;
  /** Runs `task` holding the data folder's lock, which every change takes; another process's change waits for it. */
  withLock<T>(task: () => Promise<T>): Promise<T>;
}
