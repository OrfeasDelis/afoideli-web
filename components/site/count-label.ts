// A count and its unit, «3 συλλογές» (round 15, review: moved out of trails.ts, which re-exports it). It imports nothing,
// so a client component can use it without bringing the prototype's navigation and its demo dataset into the browser.
// Round 17, wave 8 (CN-12): moved from components/prototype to components/site, so the templates that count something no
// longer import the prototype's wiring.

/** «3 συλλογές»: a real count with its unit. */
export function countLabel(value: number, unit: { readonly one: string; readonly other: string }): string {
  return `${value} ${value === 1 ? unit.one : unit.other}`;
}
