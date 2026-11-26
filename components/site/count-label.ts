// A count and its unit, «3 συλλογές». It imports nothing, so a client component or a template can use it without
// bringing the page wiring of components/pages (its navigation and its demo dataset) along; components/pages/trails.ts
// re-exports it.

/** «3 συλλογές»: a real count with its unit. */
export function countLabel(value: number, unit: { readonly one: string; readonly other: string }): string {
  return `${value} ${value === 1 ? unit.one : unit.other}`;
}
