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

const SLASH = 0x2f;
/** What ends a name: PDF whitespace (NUL, tab, LF, FF, CR, space) and the delimiters / [ ] < > ( ) { } % (PDF 32000-1, 7.2.2). */
const ENDS_NAME = new Set([0x00, 0x09, 0x0a, 0x0c, 0x0d, 0x20, 0x2f, 0x5b, 0x5d, 0x3c, 0x3e, 0x28, 0x29, 0x7b, 0x7d, 0x25]);
const NAMES = PDF_ACTION_TOKENS.map((token) => ({ token, bytes: Buffer.from(token, "latin1") }));

/** Whether the name `name` is written whole at `at`: its bytes, then the end of the file or of the name. */
function nameAt(bytes: Uint8Array, at: number, name: Uint8Array): boolean {
  const end = at + name.length;
  if (end > bytes.length) return false;
  for (let i = 0; i < name.length; i += 1) if (bytes[at + i] !== name[i]) return false;
  return end === bytes.length || ENDS_NAME.has(bytes[end] ?? 0);
}

/** How many times each action token is written, uncompressed, in `bytes`; read in place, with no copy of the file. */
export function countPdfActions(bytes: Uint8Array): PdfActions {
  const counts = new Map<PdfActionToken, number>();
  for (let at = bytes.indexOf(SLASH); at !== -1; at = bytes.indexOf(SLASH, at + 1)) {
    const found = NAMES.find((name) => nameAt(bytes, at + 1, name.bytes));
    if (found !== undefined) counts.set(found.token, (counts.get(found.token) ?? 0) + 1);
  }
  return Object.fromEntries(counts);
}

/** The blocking tokens among `actions`, in the order of BLOCKING_PDF_ACTIONS. */
export function blockingActions(actions: PdfActions | undefined): PdfActionToken[] {
  return BLOCKING_PDF_ACTIONS.filter((token) => (actions?.[token] ?? 0) > 0);
}
