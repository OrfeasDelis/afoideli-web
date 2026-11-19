// The actions a PDF can carry that a reader may run or follow (scripts, actions on opening, launching, embedded files,
// form submission, links to other files and to the web, rich media), counted at upload in the file's bytes and shown in
// the owner's review (docs/agent-api.md). Only tokens written uncompressed are seen: one inside a compressed object
// stream, or a name written with #xx escapes, is not, so a count of nothing proves nothing about a PDF. A changeset that
// holds a PDF with any blocking token is published only with the owner's explicit acknowledgement
// (lib/agent-api/publish.ts).

export const PDF_ACTION_TOKENS = ["JS", "JavaScript", "OpenAction", "AA", "Launch", "URI", "EmbeddedFile", "SubmitForm", "GoToR", "RichMedia"] as const;

export type PdfActionToken = (typeof PDF_ACTION_TOKENS)[number];

/** Each token found, with how many times; a token not found is absent. */
export type PdfActions = Readonly<Partial<Record<PdfActionToken, number>>>;

/** The tokens that make a publish need the owner's acknowledgement: code, launching, embedded files, forms, media. */
export const BLOCKING_PDF_ACTIONS: readonly PdfActionToken[] = ["JS", "JavaScript", "Launch", "EmbeddedFile", "SubmitForm", "RichMedia"];

/** A name token: a slash, the name, then whitespace, a delimiter or the end (PDF 32000-1, 7.2.2 and 7.3.5). */
const NAME = /\/(JS|JavaScript|OpenAction|AA|Launch|URI|EmbeddedFile|SubmitForm|GoToR|RichMedia)(?=[\s\/\[\]<>\(\)\{\}%]|$)/gu;

/** How many times each action token is written, uncompressed, in `bytes`. */
export function countPdfActions(bytes: Uint8Array): PdfActions {
  const text = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("latin1");
  const counts = new Map<PdfActionToken, number>();
  for (const match of text.matchAll(NAME)) {
    const token = match[1] as PdfActionToken;
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  return Object.fromEntries(counts);
}

/** The blocking tokens among `actions`, in the order of BLOCKING_PDF_ACTIONS. */
export function blockingActions(actions: PdfActions | undefined): PdfActionToken[] {
  return BLOCKING_PDF_ACTIONS.filter((token) => (actions?.[token] ?? 0) > 0);
}
