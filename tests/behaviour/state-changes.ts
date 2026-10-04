// What a behaviour may change in the system's markup (SITE_PLAN.md 4.4, step 1.9: "state is carried only by hidden,
// aria-* and data-count, as the stylesheet expects"). A test watches a component's elements while it acts on them and
// reads which attributes changed. Text and elements that a behaviour adds or removes (a toast's message, a list's
// rows) are content, not attributes, and are not reported. Two more attributes change through the 1.8 hooks for focus,
// not for anything bundle.css styles: the roving tabindex of a radio group, and inert on the page behind a modal drawer.
// A change is read between one delivery of the observer's records and the next, as the browser draws the page: an
// attribute set again to its value, or changed and set back within one update, has not changed for a visitor. React
// does both to a controlled input on every update (react-dom's updateInput: its type set again, its name emptied and
// restored), which nothing a visitor or bundle.css sees reflects.

/** True for an attribute that may carry a behaviour's state: hidden, aria-*, data-count, and the hooks' tabindex and inert. */
export function isStateAttribute(name: string): boolean {
  return name === "hidden" || name.startsWith("aria-") || name === "data-count" || name === "tabindex" || name === "inert";
}

export interface AttributeWatch {
  /**
   * The attributes changed, added or removed on the watched elements since the watch began: sorted, each once. Reading
   * ends a delivery: a test that changes and restores a value in one synchronous task (a fake clock's show and hide)
   * reads in between, as an awaited user-event action yields in between.
   */
  changed(): readonly string[];
  disconnect(): void;
}

/** One attribute of one element in one delivery of records: the value it had before the delivery's first change. */
interface AttributeMutation {
  readonly target: Element;
  readonly name: string;
  readonly before: string | null;
}

const sameAttribute = (a: AttributeMutation, b: AttributeMutation): boolean => a.target === b.target && a.name === b.name;

/** A delivery's records, one per element and attribute: the first, which holds the value before the delivery. */
function delivery(records: readonly MutationRecord[]): readonly AttributeMutation[] {
  const mutations = records.flatMap((record): AttributeMutation[] =>
    record.attributeName !== null && record.target instanceof Element
      ? [{ target: record.target, name: record.attributeName, before: record.oldValue }]
      : [],
  );
  return mutations.filter((mutation, index) => mutations.findIndex((other) => sameAttribute(other, mutation)) === index);
}

/**
 * The names whose value a delivery changed. The value a delivery left is the value before the next delivery that
 * changes the same attribute of the same element, or the attribute's value now: read from the last delivery back.
 */
function changedNames(mutations: readonly AttributeMutation[]): ReadonlySet<string> {
  const valueAfter = new Map<Element, Map<string, string | null>>();
  const names = new Set<string>();
  for (const { target, name, before } of [...mutations].reverse()) {
    const values = valueAfter.get(target) ?? new Map<string, string | null>();
    const after = values.has(name) ? values.get(name) : target.getAttribute(name);
    if (after !== before) names.add(name);
    valueAfter.set(target, values.set(name, before));
  }
  return names;
}

/** Watches the attributes of root and every element inside it, from now on. */
export function watchAttributes(root: Node): AttributeWatch {
  const mutations: AttributeMutation[] = [];
  const collect = (records: readonly MutationRecord[]): void => {
    mutations.push(...delivery(records));
  };
  const observer = new MutationObserver(collect);
  observer.observe(root, { attributes: true, attributeOldValue: true, subtree: true });
  return {
    changed: () => {
      collect(observer.takeRecords());
      return [...changedNames(mutations)].sort();
    },
    disconnect: () => observer.disconnect(),
  };
}
