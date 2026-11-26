// @vitest-environment jsdom
// components/templates/collection/configuration-layout.ts: a configuration table's columns that barely vary (Antonio
// Lupi Street's material, printed alike on 43 of 44 pages, and its overflow, «NO» on all 44) tell no configuration
// apart and would make the table scroll on every window, so they are said once, above the table, with the one row that
// prints otherwise named by its first cell; every other column stays in the table, as printed. Test values only.
import "@testing-library/jest-dom/vitest";
import { cleanup, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConfigurationsSection } from "@/components/templates/collection/ConfigurationsSection";
import { configurationLayout } from "@/components/templates/collection/configuration-layout";
import type { ConfigurationTableView } from "@/lib/content";
import type { Lang } from "../fixtures/system-bundle.ts";
import { renderClient } from "../behaviour/render-client.tsx";
import { PAGE } from "./record-tables-fixtures";

class QuietObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", QuietObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const row = (article: string, type: string, material: string | null, overflow: string | null) => ({ cells: { article, type, material, overflow } });

const TABLE: ConfigurationTableView = {
  source: "Τεχνικό φύλλο δοκιμής",
  complete: true,
  note: null,
  columns: [
    { key: "article", label: "Κωδικοί" },
    { key: "type", label: "Τύπος" },
    { key: "material", label: "Υλικό" },
    { key: "overflow", label: "Υπερχείλιση" },
  ],
  rows: [
    row("TEST240", "OFF CENTER SINK", "Marble as per our samples or Moodlight.", "NO"),
    row("TEST247", "OFF CENTER SINK", "Marble as per our samples or Moodlight.", "NO"),
    row("TEST347", "CENTERED SINK", "Marble or Moodlight", "NO"),
    row("TEST447", "CENTERED SINK", "Marble as per our samples or Moodlight.", "NO"),
  ],
};

describe("configurationLayout", () => {
  it("says once a column every row prints alike, and one only a single row prints otherwise, naming that row", () => {
    const layout = configurationLayout(TABLE);
    expect(layout.columns.map((column) => column.key)).toEqual(["article", "type"]);
    expect(layout.shared).toEqual([
      { label: "Υλικό", value: "Marble as per our samples or Moodlight.", except: { row: "TEST347", value: "Marble or Moodlight" } },
      { label: "Υπερχείλιση", value: "NO" },
    ]);
  });

  it("keeps in the table a column whose values differ on two rows or more, or that a row leaves empty", () => {
    const varied = { ...TABLE, rows: TABLE.rows.map((entry, index) => (index === 0 ? row("TEST240", "OFF CENTER SINK", "Other marble", "NO") : entry)) };
    expect(configurationLayout(varied).columns.map((column) => column.key)).toEqual(["article", "type", "material"]);
    const empty = { ...TABLE, rows: TABLE.rows.map((entry, index) => (index === 1 ? row("TEST247", "OFF CENTER SINK", "Marble as per our samples or Moodlight.", null) : entry)) };
    expect(configurationLayout(empty).columns.map((column) => column.key)).toEqual(["article", "type", "overflow"]);
  });

  it("keeps every column of a table of two rows, and never says the rows' own header once", () => {
    const two = { ...TABLE, rows: TABLE.rows.slice(1, 3) };
    expect(configurationLayout(two).columns.map((column) => column.key)).toEqual(["article", "type", "material"]);
    const same = { ...TABLE, rows: TABLE.rows.map((entry) => ({ cells: { ...entry.cells, article: "TEST" } })) };
    expect(configurationLayout(same).columns[0]?.key).toBe("article");
  });
});

describe("the section", () => {
  const render = (table: ConfigurationTableView, locale: Lang = "el") => renderClient(<ConfigurationsSection view={PAGE} table={table} />, { locale });

  it("states the shared columns above the table, and leaves them out of it", () => {
    const { container } = render(TABLE);
    const section = container.querySelector("#configurations") as HTMLElement;
    const shared = section.querySelector(".fb-config-shared") as HTMLElement;
    expect(shared.compareDocumentPosition(within(section).getByRole("region"))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect([...shared.querySelectorAll("dt")].map((term) => term.textContent)).toEqual(["Υλικό", "Υπερχείλιση"]);
    expect(shared).toHaveTextContent("Marble as per our samples or Moodlight.");
    expect(shared).toHaveTextContent("Στη διαμόρφωση TEST347: Marble or Moodlight");
    const heads = [...section.querySelectorAll("thead th")].map((head) => head.textContent);
    expect(heads).toEqual(["Κωδικοί", "Τύπος"]);
    expect(section.querySelectorAll("tbody tr")).toHaveLength(4);
  });

  it("names the one row that prints otherwise in English", () => {
    const { container } = render(TABLE, "en");
    expect(container.querySelector(".fb-config-shared")).toHaveTextContent("In configuration TEST347: Marble or Moodlight");
  });

  it("draws no shared list for a table whose every column varies", () => {
    const varied: ConfigurationTableView = { ...TABLE, columns: TABLE.columns.slice(0, 2) };
    expect(render(varied).container.querySelector(".fb-config-shared")).toBeNull();
  });
});
