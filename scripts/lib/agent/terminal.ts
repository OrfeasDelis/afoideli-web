// Text from a changeset (its note, a rejection's reason, a record's values, a path) reaches the owner's terminal through
// npm run agent:review and the other owner commands. A control character in it could move the cursor, clear or rewrite
// lines, or change the terminal's settings, and a bidirectional control could make a line read other than it is. So every
// one of them is shown as an escape, \u{…}, except the line breaks the commands write themselves. The API refuses control
// characters in a note or a reason (lib/agent-api/actions/context.ts, textField); this covers the rest.

/**
 * Control characters (C0, DEL, C1), format characters (the bidirectional marks, embeddings, overrides and isolates,
 * zero-width characters, the byte order mark, tags) and the line and paragraph separators.
 */
const UNSAFE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

const escaped = (char: string): string => `\\u{${(char.codePointAt(0) ?? 0).toString(16)}}`;

/**
 * Output as the commands write it: every character a terminal would act on, hide, or read in another direction shown as
 * an escape, but the line breaks between the commands' own lines. A value from a changeset is put in a line through
 * terminalValue first, so that a line break of its own cannot forge a line.
 */
export function terminalSafe(text: string): string {
  return text.replace(UNSAFE, (char) => (char === "\n" ? char : escaped(char)));
}

/** A value from a changeset (a note, a reason, a message, an address), with every such character escaped, line breaks too. */
export function terminalValue(text: string): string {
  return text.replace(UNSAFE, escaped);
}
