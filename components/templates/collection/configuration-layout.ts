// Which of a sheet's configuration columns stand in the table, and which are said once above it (round 17, wave 5; a draft
// awaiting the owner). Antonio Lupi Street prints its material alike on 43 of its 44 pages and «NO» for overflow on all 44:
// two columns that tell no configuration apart, as long again as the rest, that make the table scroll on every window and
// repeat what the head already states. A column every row prints alike is said once, above the table; so is a column that
// a single row prints otherwise, that row named by its first cell and its own value given as printed. A column a row
// leaves empty, or that two rows or more print otherwise, stays a column; so does the rows' own header. Values as printed;
// nothing is merged or reworded. Pure.
import type { ConfigurationTableView } from "@/lib/content";

type Column = ConfigurationTableView["columns"][number];

/** A column said once above the table: its label, the value its rows print, and the one row that prints another. */
export interface SharedColumn {
  readonly label: string;
  readonly value: string;
  readonly except?: { readonly row: string; readonly value: string };
}

export interface ConfigurationLayout {
  /** The columns that stand in the table, the rows' header first, in the view's order. */
  readonly columns: readonly Column[];
  /** The columns said once, above the table, in the view's order. */
  readonly shared: readonly SharedColumn[];
}

/** The column said once, or undefined when it stays in the table. */
function sharedColumn(table: ConfigurationTableView, column: Column, header: Column): SharedColumn | undefined {
  const cells = table.rows.map((row) => row.cells[column.key] ?? null);
  if (cells.length === 0 || cells.some((cell) => cell === null || cell === "")) return undefined;
  const counts = cells.reduce<ReadonlyMap<string, number>>((map, cell) => new Map(map).set(cell ?? "", (map.get(cell ?? "") ?? 0) + 1), new Map());
  const [value, count] = [...counts].reduce((best, entry) => (entry[1] > best[1] ? entry : best));
  if (count === cells.length) return { label: column.label, value };
  // One row alone prints otherwise, beside two or more that print alike.
  if (count < 2 || count !== cells.length - 1) return undefined;
  const index = cells.findIndex((cell) => cell !== value);
  const row = table.rows[index]?.cells[header.key] ?? null;
  const other = cells[index];
  if (row === null || row === "" || other === null || other === undefined) return undefined;
  return { label: column.label, value, except: { row, value: other } };
}

export function configurationLayout(table: ConfigurationTableView): ConfigurationLayout {
  const [header, ...rest] = table.columns;
  if (header === undefined) return { columns: [], shared: [] };
  const said = rest.map((column) => ({ column, shared: sharedColumn(table, column, header) }));
  return {
    columns: [header, ...said.flatMap(({ column, shared }) => (shared === undefined ? [column] : []))],
    shared: said.flatMap(({ shared }) => (shared === undefined ? [] : [shared])),
  };
}
