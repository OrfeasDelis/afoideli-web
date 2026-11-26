"use client";
// A radio group with a roving tabindex: the swatch groups, the segmented controls, the range explorer's surface rows
// and the site's other option groups. As the original bundle.js's bindRadios and tpl.swatch mark it: role="radiogroup"
// around role="radio" items carrying aria-checked; only one item has tabindex 0, so Tab enters the group there; arrow
// keys move and select, wrapping. They skip what cannot be chosen: an unavailable option (aria-disabled), a natively
// disabled one, and one hidden in the markup (the swatch group's part behind «Εμφάνιση όλων»). Home and End go to the
// first and last option that can be chosen.
//
// Tab enters at the chosen option, or at the first option that can be chosen when the chosen one cannot take focus:
// nothing is chosen, or the chosen option is unavailable, natively disabled, or waits in the hidden rest of a swatch
// group with `max`. In the last two cases the original bundle.js leaves the group's only tab stop where Tab cannot go,
// and Tab passes the whole group; the keyboard table of design-system/vendor/30-accessibility.md says "Tab enters".
// Only the tab stop moves, never the choice.
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type RefObject } from "react";
import { ariaFlag } from "@/components/ui/html";
import { isRendered } from "./focus";

export interface RadioOption {
  readonly value: string;
  /** The option cannot be chosen: the unavailable state, which keeps it readable but marks it aria-disabled. */
  readonly disabled?: boolean;
}

export interface RovingRadioGroupOptions {
  /** Every option, in the order the group renders them. */
  readonly options: readonly RadioOption[];
  /** The chosen value when the parent holds the choice; null for none. Leave it out to let the group hold it. */
  readonly value?: string | null;
  /** The first choice when the group holds it. The original templates' groups start on their first option. */
  readonly defaultValue?: string | null;
  readonly onValueChange?: (value: string) => void;
}

/** Spread on the group's element (.ad-swatches, .ad-segmented); the component names it with aria-labelledby. */
export interface RadioGroupProps {
  /** The group's element, in which the tab stop is checked after each render. */
  readonly ref: RefObject<HTMLDivElement | null>;
  readonly role: "radiogroup";
  readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

/** Spread on each option's button (.ad-swatch). */
export interface RadioProps {
  readonly ref: (element: HTMLElement | null) => void;
  readonly role: "radio";
  readonly "aria-checked": "true" | "false";
  readonly "aria-disabled": "true" | undefined;
  readonly tabIndex: 0 | -1;
  readonly onClick: (event: MouseEvent<HTMLElement>) => void;
}

export interface RovingRadioGroup {
  /** The chosen value, or null. */
  readonly value: string | null;
  select(value: string): void;
  readonly groupProps: RadioGroupProps;
  radioProps(value: string): RadioProps;
}

type Move = "next" | "previous" | "first" | "last";

const MOVES: Readonly<Partial<Record<string, Move>>> = {
  ArrowRight: "next",
  ArrowDown: "next",
  ArrowLeft: "previous",
  ArrowUp: "previous",
  Home: "first",
  End: "last",
};

/** Each radio's element, to its option's value: keys and the page reach elements, the value is what is chosen. */
type RadioValues = WeakMap<Element, string>;

function isUnavailable(radio: Element): boolean {
  return radio.matches(":disabled") || radio.getAttribute("aria-disabled") === "true";
}

function canChoose(radio: HTMLElement): boolean {
  return !isUnavailable(radio) && radio.closest("[hidden]") === null && isRendered(radio);
}

/** The group's radios, in document order. */
function radiosOf(group: Element): readonly HTMLElement[] {
  return Array.from(group.querySelectorAll<HTMLElement>('[role="radio"]'));
}

/** The radio a key moves to from position `from` (-1 when focus is on none of them), skipping those not to choose. */
function destination(radios: readonly HTMLElement[], from: number, move: Move): HTMLElement | undefined {
  if (move === "first") return radios.find(canChoose);
  if (move === "last") return radios.findLast(canChoose);
  const step = move === "next" ? 1 : -1;
  const count = radios.length;
  const start = from >= 0 ? from : step > 0 ? -1 : count;
  for (let distance = 1; distance <= count; distance += 1) {
    const radio = radios[(((start + step * distance) % count) + count) % count];
    if (canChoose(radio)) return radio;
  }
  return undefined;
}

/**
 * Where an arrow key, Home or End moves: the radio and its value; undefined for any other key, or when no radio can be
 * chosen.
 */
function arrowKeyTarget(
  event: KeyboardEvent<HTMLElement>,
  values: RadioValues,
): { readonly radio: HTMLElement; readonly value: string } | undefined {
  const move = MOVES[event.key];
  if (move === undefined || event.altKey || event.ctrlKey || event.metaKey) return undefined;
  const radios = radiosOf(event.currentTarget);
  const target = event.target;
  const from = target instanceof Node ? radios.findIndex((radio) => radio.contains(target)) : -1;
  const radio = destination(radios, from, move);
  const value = radio === undefined ? undefined : values.get(radio);
  return radio === undefined || value === undefined ? undefined : { radio, value };
}

/** The tab stop the options give: the chosen option when it is available, else the first available one. */
function plannedTabStop(options: readonly RadioOption[], chosen: string | null): string | null {
  const available = options.filter((option) => option.disabled !== true);
  return available.some((option) => option.value === chosen) ? chosen : (available[0]?.value ?? null);
}

/** The tab stop the page allows: the planned radio when it can be chosen there, else the first radio that can be. */
function reachableTabStop(group: Element, values: RadioValues, planned: string | null): string | null {
  const radios = radiosOf(group);
  const plannedRadio = radios.find((radio) => values.get(radio) === planned);
  if (plannedRadio !== undefined && canChoose(plannedRadio)) return planned;
  const first = radios.find(canChoose);
  return first === undefined ? planned : (values.get(first) ?? planned);
}

/** The tab stop, moved off a planned option that could not take focus. */
interface MovedTabStop {
  readonly from: string | null;
  readonly to: string | null;
}

/** The attributes that decide whether a radio can be chosen (canChoose): its own or an ancestor's in the group. */
const REACH_ATTRIBUTES = ["hidden", "disabled", "aria-disabled", "style", "class"];

/**
 * The group's tab stop. The options plan it, so the server writes it. In the page the planned radio is checked: when it
 * cannot take focus the stop moves to the first radio that can be chosen, and it moves back once the planned one can.
 * The check runs when the plan changes and whenever the group's markup changes what can be chosen, since the component
 * that renders the group, or a part of it such as the rest and its «Εμφάνιση όλων» button, decides that, not this
 * hook.
 */
function useTabStop(
  groupRef: RefObject<HTMLElement | null>,
  valuesRef: RefObject<RadioValues>,
  planned: string | null,
): string | null {
  const [moved, setMoved] = useState<MovedTabStop | null>(null);
  const tabStop = moved !== null && moved.from === planned ? moved.to : planned;
  useLayoutEffect(() => {
    const group = groupRef.current;
    if (group === null) return undefined;
    const check = (): void => {
      const reachable = reachableTabStop(group, valuesRef.current, planned);
      if (reachable !== tabStop) setMoved({ from: planned, to: reachable });
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(group, { subtree: true, childList: true, attributeFilter: REACH_ATTRIBUTES });
    return () => observer.disconnect();
  }, [groupRef, valuesRef, planned, tabStop]);
  return tabStop;
}

interface RadioState {
  readonly checked: boolean;
  readonly unavailable: boolean;
  readonly tabStop: boolean;
}

/** One radio's props: its state, the ref that records its element, and what choosing it does. */
function radioPropsOf(state: RadioState, ref: (element: HTMLElement | null) => void, choose: () => void): RadioProps {
  return {
    ref,
    role: "radio",
    "aria-checked": ariaFlag(state.checked),
    "aria-disabled": state.unavailable ? "true" : undefined,
    tabIndex: state.tabStop ? 0 : -1,
    onClick: (event) => {
      if (!isUnavailable(event.currentTarget)) choose();
    },
  };
}

export function useRovingRadioGroup({
  options,
  value,
  defaultValue = null,
  onValueChange,
}: RovingRadioGroupOptions): RovingRadioGroup {
  const [held, setHeld] = useState<string | null>(defaultValue);
  const controlled = value !== undefined;
  const chosen = controlled ? value : held;
  const group = useRef<HTMLDivElement>(null);
  const values = useRef<RadioValues>(new WeakMap());
  const tabStop = useTabStop(group, values, plannedTabStop(options, chosen));

  const select = (next: string): void => {
    if (!controlled) setHeld(next);
    if (next !== chosen) onValueChange?.(next);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    const target = arrowKeyTarget(event, values.current);
    if (target === undefined) return;
    event.preventDefault();
    select(target.value);
    target.radio.focus();
  };

  return {
    value: chosen,
    select,
    groupProps: { ref: group, role: "radiogroup", onKeyDown },
    radioProps: (option) =>
      radioPropsOf(
        {
          checked: option === chosen,
          unavailable: options.some((entry) => entry.value === option && entry.disabled === true),
          tabStop: option === tabStop,
        },
        (element) => {
          if (element !== null) values.current.set(element, option);
        },
        () => select(option),
      ),
  };
}
