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

/** `text` with every character a terminal would act on, hide, or read in another direction shown as an escape. */
export function terminalSafe(text: string): string {
  return text.replace(UNSAFE, (char) => (char === "\n" ? char : `\\u{${(char.codePointAt(0) ?? 0).toString(16)}}`));
}
