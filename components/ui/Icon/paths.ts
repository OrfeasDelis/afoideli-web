// The original design package's 27 icons (ICONS in design-system/vendor/components/bundle.js;
// design-system/vendor/assets/Icons/README.md): strokes on a 20 × 20 grid, so that an inlined icon takes the text
// colour. Every shape and value is the original's, unchanged; tests/parity/components/Icon.test.tsx renders each icon
// against AfoiDeli.icon and checks these names against bundle.js and the icon files.

/** The icon names, in bundle.js's order. */
export const ICON_NAMES = [
  "search", "menu", "close", "chevron-down", "chevron-up", "chevron-right", "chevron-left", "arrow-right", "arrow-left",
  "plus", "minus", "check", "save", "save-filled", "download", "external", "phone", "mail", "pin", "clock", "calendar",
  "filter", "info", "alert", "image", "grid", "globe",
] as const;

export type IconName = (typeof ICON_NAMES)[number];

/** One element of an icon: a path or a circle. Only save-filled's path is filled, with the text colour. */
export type IconShape =
  | { readonly shape: "path"; readonly d: string; readonly fill?: "currentColor" }
  | { readonly shape: "circle"; readonly cx: string; readonly cy: string; readonly r: string };

export const ICON_SHAPES: Readonly<Record<IconName, readonly IconShape[]>> = {
  search: [{ shape: "circle", cx: "8.5", cy: "8.5", r: "5.75" }, { shape: "path", d: "M12.8 12.8 17.5 17.5" }],
  menu: [{ shape: "path", d: "M2.5 5.5h15M2.5 10h15M2.5 14.5h15" }],
  close: [{ shape: "path", d: "M4.5 4.5l11 11M15.5 4.5l-11 11" }],
  "chevron-down": [{ shape: "path", d: "M5 7.75 10 12.75 15 7.75" }],
  "chevron-up": [{ shape: "path", d: "M5 12.25 10 7.25 15 12.25" }],
  "chevron-right": [{ shape: "path", d: "M7.75 5 12.75 10 7.75 15" }],
  "chevron-left": [{ shape: "path", d: "M12.25 5 7.25 10 12.25 15" }],
  "arrow-right": [{ shape: "path", d: "M3 10h13.5M11.5 5l5 5-5 5" }],
  "arrow-left": [{ shape: "path", d: "M17 10H3.5M8.5 5l-5 5 5 5" }],
  plus: [{ shape: "path", d: "M10 3.5v13M3.5 10h13" }],
  minus: [{ shape: "path", d: "M3.5 10h13" }],
  check: [{ shape: "path", d: "M3.75 10.25 8 14.5l8.25-8.75" }],
  save: [{ shape: "path", d: "M5.25 2.75h9.5v14.5L10 13.5l-4.75 3.75z" }],
  "save-filled": [{ shape: "path", d: "M5.25 2.75h9.5v14.5L10 13.5l-4.75 3.75z", fill: "currentColor" }],
  download: [{ shape: "path", d: "M10 3v10M5.75 8.75 10 13l4.25-4.25M3.5 16.75h13" }],
  external: [{ shape: "path", d: "M11.5 3.5h5v5M16.5 3.5 9 11M14.5 11.5v5h-11v-11h5" }],
  phone: [{ shape: "path", d: "M6.5 3h-3v2.5c0 6.08 4.92 11 11 11H17v-3l-3.5-1.25-1.75 1.75a8 8 0 0 1-4.75-4.75L8.75 7.5z" }],
  mail: [{ shape: "path", d: "M2.75 4.75h14.5v10.5H2.75z" }, { shape: "path", d: "M2.75 5.25 10 10.75l7.25-5.5" }],
  pin: [
    { shape: "path", d: "M10 17.75s-5.25-5-5.25-9.25a5.25 5.25 0 0 1 10.5 0c0 4.25-5.25 9.25-5.25 9.25z" },
    { shape: "circle", cx: "10", cy: "8.5", r: "1.75" },
  ],
  clock: [{ shape: "circle", cx: "10", cy: "10", r: "7.25" }, { shape: "path", d: "M10 5.75V10l3 2" }],
  calendar: [{ shape: "path", d: "M3 4.75h14v12.5H3zM3 8.25h14M6.75 2.5v4M13.25 2.5v4" }],
  filter: [
    { shape: "path", d: "M3 5.5h8M14.5 5.5H17M3 14.5h2.5M9 14.5h8" },
    { shape: "path", d: "M11.25 3.5v4h3.25v-4zM5.5 12.5v4h3.25v-4z" },
  ],
  info: [{ shape: "circle", cx: "10", cy: "10", r: "7.25" }, { shape: "path", d: "M10 9v5M10 6.25v.5" }],
  alert: [{ shape: "path", d: "M10 2.75 18 16.75H2z" }, { shape: "path", d: "M10 8v4M10 14.25v.5" }],
  image: [
    { shape: "path", d: "M2.75 3.75h14.5v12.5H2.75z" },
    { shape: "path", d: "M2.75 13.25l4-4 3.5 3.5 2.25-2.25 4.75 4.75" },
    { shape: "circle", cx: "13", cy: "7.25", r: "1.25" },
  ],
  grid: [{ shape: "path", d: "M3 3h5.5v5.5H3zM11.5 3H17v5.5h-5.5zM3 11.5h5.5V17H3zM11.5 11.5H17V17h-5.5z" }],
  globe: [
    { shape: "circle", cx: "10", cy: "10", r: "7.25" },
    { shape: "path", d: "M2.75 10h14.5M10 2.75c2 2 3 4.5 3 7.25s-1 5.25-3 7.25c-2-2-3-4.5-3-7.25s1-5.25 3-7.25z" },
  ],
};
