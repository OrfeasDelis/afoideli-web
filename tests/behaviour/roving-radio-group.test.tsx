// @vitest-environment jsdom
// useRovingRadioGroup (components/ui/behaviour), for the swatch groups and the segmented control (the original design
// package's bindRadios in bundle.js) and the range selector's surface rows: role="radiogroup" with role="radio" items
// carrying aria-checked and a roving tabindex; Tab enters at the chosen option, or at the first option that can be
// chosen when the chosen one cannot take focus (none chosen, unavailable, natively disabled, or waiting in a swatch
// group's hidden rest); arrow keys move and select, skipping disabled and aria-disabled options, and do not scroll the
// page; Home and End reach the first and last options that can be chosen. No colour or font literal appears here: npm
// run verify scans tests.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { useState, type ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useRovingRadioGroup, type RadioOption } from "@/components/ui/behaviour";

const COLOURS: readonly RadioOption[] = [
  { value: "loire" },
  { value: "orval", disabled: true },
  { value: "morvan" },
  { value: "brionne" },
];

interface ColoursProps {
  readonly defaultValue?: string | null;
  readonly onValueChange?: (value: string) => void;
}

/** tpl.swatchGroup's markup: a fieldset whose legend names the radiogroup, one button per option. */
function Colours({ defaultValue = "loire", onValueChange }: ColoursProps): ReactElement {
  const group = useRovingRadioGroup({ options: COLOURS, defaultValue, onValueChange });
  return (
    <div>
      <button type="button">[Test copy] before the group</button>
      <fieldset className="ad-optiongroup">
        <legend id="colour-legend">Χρώμα</legend>
        <div className="ad-swatches" aria-labelledby="colour-legend" {...group.groupProps}>
          {COLOURS.map((option) => (
            <button type="button" className="ad-swatch" key={option.value} {...group.radioProps(option.value)}>
              <span className="ad-swatch__name">{option.value}</span>
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

const SURFACES: readonly RadioOption[] = [
  { value: "noble" },
  { value: "ancienne" },
  { value: "ancienne-vintage" },
  { value: "trace" },
];

/** A group whose options are switched off in the markup itself: a native disabled one, and one in a hidden part. */
function Surfaces({ defaultValue = "noble" }: { readonly defaultValue?: string }): ReactElement {
  const group = useRovingRadioGroup({ options: SURFACES, defaultValue });
  return (
    <div>
      <button type="button">[Test copy] before the group</button>
      <div className="ad-segmented" aria-label="Επιφάνεια" {...group.groupProps}>
        <button type="button" {...group.radioProps("noble")}>
          noble
        </button>
        <button type="button" disabled {...group.radioProps("ancienne")}>
          ancienne
        </button>
        <div hidden>
          <button type="button" {...group.radioProps("ancienne-vintage")}>
            ancienne-vintage
          </button>
        </div>
        <button type="button" {...group.radioProps("trace")}>
          trace
        </button>
      </div>
    </div>
  );
}

/** The parent holds the choice, as the range selector does with its colour. */
function ControlledColours({ onValueChange }: { readonly onValueChange: (value: string) => void }): ReactElement {
  const [value, setValue] = useState<string | null>("morvan");
  const group = useRovingRadioGroup({
    options: COLOURS,
    value,
    onValueChange: (next) => {
      onValueChange(next);
      setValue(next);
    },
  });
  return (
    <div className="ad-swatches" aria-label="Χρώμα" {...group.groupProps}>
      {COLOURS.map((option) => (
        <button type="button" key={option.value} {...group.radioProps(option.value)}>
          {option.value}
        </button>
      ))}
    </div>
  );
}

/** The colours in order: the first is unavailable, the last comes after tpl.swatchGroup's `max`. */
const PARTLY_SHOWN: readonly RadioOption[] = [
  { value: "orval", disabled: true },
  { value: "loire" },
  { value: "morvan" },
  { value: "brionne" },
];

/** tpl.swatchGroup's `max`: how many options show before the rest, which «Εμφάνιση όλων» reveals. */
const MAX_SHOWN = 3;

interface SwatchRestProps {
  readonly options: readonly RadioOption[];
  /** How many options the whole group has, for the button's label. */
  readonly count: number;
  readonly swatch: (option: RadioOption) => ReactElement;
}

/**
 * tpl.swatchGroup's rest and its «Εμφάνιση όλων» button, as a part that holds its own state: showing the rest
 * re-renders this part only, not the component that holds the group.
 */
function SwatchRest({ options, count, swatch }: SwatchRestProps): ReactElement {
  const [shown, setShown] = useState(false);
  return (
    <>
      <div className="ad-swatches__rest" hidden={!shown}>
        {options.map(swatch)}
      </div>
      <button
        type="button"
        className="ad-btn ad-btn--ghost ad-swatches__more"
        aria-expanded={shown ? "true" : "false"}
        onClick={() => setShown((current) => !current)}
      >
        Εμφάνιση όλων ({count})
      </button>
    </>
  );
}

/**
 * tpl.swatchGroup with `max`: the options past it wait in the hidden .ad-swatches__rest until «Εμφάνιση όλων» shows
 * them. While the rest is hidden neither end of this group can be chosen: the first option is unavailable and the last
 * is in the rest.
 */
function PartlyShownColours({ defaultValue = "loire" }: { readonly defaultValue?: string | null }): ReactElement {
  const group = useRovingRadioGroup({ options: PARTLY_SHOWN, defaultValue });
  const swatch = (option: RadioOption): ReactElement => (
    <button type="button" className="ad-swatch" key={option.value} {...group.radioProps(option.value)}>
      <span className="ad-swatch__name">{option.value}</span>
    </button>
  );
  return (
    <div>
      <button type="button">[Test copy] before the group</button>
      <div className="ad-swatches" aria-label="Χρώμα" {...group.groupProps}>
        {PARTLY_SHOWN.slice(0, MAX_SHOWN).map(swatch)}
        <SwatchRest options={PARTLY_SHOWN.slice(MAX_SHOWN)} count={PARTLY_SHOWN.length} swatch={swatch} />
      </div>
    </div>
  );
}

interface SurfaceRowsProps {
  /** The parent's surface. */
  readonly value: string;
  /** The surfaces the chosen colour lacks, which the range selector marks unavailable. */
  readonly lacking: readonly string[];
}

/**
 * The range selector's surface rows: the parent holds the surface, and the chosen colour decides which surfaces are
 * available.
 */
function SurfaceRows({ value, lacking }: SurfaceRowsProps): ReactElement {
  const options = SURFACES.map((option) => ({ ...option, disabled: lacking.includes(option.value) }));
  const group = useRovingRadioGroup({ options, value });
  return (
    <div>
      <button type="button">[Test copy] before the group</button>
      <div aria-label="Επιφάνεια" {...group.groupProps}>
        {options.map((option) => (
          <button type="button" key={option.value} {...group.radioProps(option.value)}>
            {option.value}
          </button>
        ))}
      </div>
    </div>
  );
}

function radio(name: string): HTMLElement {
  return screen.getByRole("radio", { name, hidden: true });
}

function otherRadios(name: string): readonly HTMLElement[] {
  return screen.getAllByRole("radio", { hidden: true }).filter((item) => item !== radio(name));
}

/** The group's one tab stop is this option: Tab enters the group there. */
function expectTabStop(name: string): void {
  expect(radio(name)).toHaveAttribute("tabindex", "0");
  for (const other of otherRadios(name)) expect(other).toHaveAttribute("tabindex", "-1");
}

function expectChosen(name: string): void {
  expect(radio(name)).toHaveAttribute("aria-checked", "true");
  expect(radio(name)).toHaveAttribute("tabindex", "0");
  expect(radio(name)).toHaveFocus();
  for (const other of otherRadios(name)) {
    expect(other).toHaveAttribute("aria-checked", "false");
    expect(other).toHaveAttribute("tabindex", "-1");
  }
}

/** Tab from the control before the group into it. */
async function tabIntoGroup(user: UserEvent): Promise<void> {
  await user.click(screen.getByRole("button", { name: "[Test copy] before the group" }));
  await user.tab();
}

afterEach(cleanup);

describe("useRovingRadioGroup", () => {
  it("marks the group and its options as the original design package does, with one tab stop on the chosen option", () => {
    render(<Colours />);
    expect(screen.getByRole("radiogroup", { name: "Χρώμα" })).toHaveClass("ad-swatches");
    expect(radio("loire")).toHaveAttribute("aria-checked", "true");
    expect(radio("loire")).toHaveAttribute("tabindex", "0");
    expect(radio("morvan")).toHaveAttribute("aria-checked", "false");
    expect(radio("morvan")).toHaveAttribute("tabindex", "-1");
    expect(radio("orval")).toHaveAttribute("aria-disabled", "true");
    expect(radio("loire")).not.toHaveAttribute("aria-disabled");
  });

  it("is entered with Tab at the chosen option", async () => {
    const user = userEvent.setup();
    render(<Colours defaultValue="morvan" />);
    await tabIntoGroup(user);
    expect(radio("morvan")).toHaveFocus();
  });

  it("moves and selects with the right and down arrows, skipping an unavailable option and wrapping", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Colours onValueChange={onValueChange} />);
    radio("loire").focus();

    await user.keyboard("{ArrowRight}");
    expectChosen("morvan");
    await user.keyboard("{ArrowDown}");
    expectChosen("brionne");
    await user.keyboard("{ArrowRight}");
    expectChosen("loire");
    expect(onValueChange.mock.calls).toEqual([["morvan"], ["brionne"], ["loire"]]);
  });

  it("moves and selects with the left and up arrows, skipping an unavailable option and wrapping", async () => {
    const user = userEvent.setup();
    render(<Colours defaultValue="morvan" />);
    radio("morvan").focus();

    await user.keyboard("{ArrowLeft}");
    expectChosen("loire");
    await user.keyboard("{ArrowUp}");
    expectChosen("brionne");
  });

  it("goes to the first and last available options with Home and End", async () => {
    const user = userEvent.setup();
    render(<Colours defaultValue="morvan" />);
    radio("morvan").focus();

    await user.keyboard("{End}");
    expectChosen("brionne");
    await user.keyboard("{Home}");
    expectChosen("loire");
  });

  it("goes past options at either end that cannot be chosen with Home and End", async () => {
    const user = userEvent.setup();
    render(<PartlyShownColours />);
    expect(radio("orval")).toHaveAttribute("aria-disabled", "true");
    expect(radio("brionne").closest("[hidden]")).not.toBeNull();
    radio("loire").focus();

    await user.keyboard("{End}");
    expectChosen("morvan");
    await user.keyboard("{Home}");
    expectChosen("loire");
  });

  it("skips options that are natively disabled or inside a hidden part of the group", async () => {
    const user = userEvent.setup();
    render(<Surfaces />);
    radio("noble").focus();

    await user.keyboard("{ArrowRight}");
    expectChosen("trace");
    await user.keyboard("{ArrowLeft}");
    expectChosen("noble");
  });

  it("selects on click, but not an unavailable option", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Colours onValueChange={onValueChange} />);

    await user.click(radio("brionne"));
    expect(radio("brionne")).toHaveAttribute("aria-checked", "true");
    await user.click(radio("orval"));
    expect(radio("orval")).toHaveAttribute("aria-checked", "false");
    expect(radio("brionne")).toHaveAttribute("aria-checked", "true");
    expect(onValueChange.mock.calls).toEqual([["brionne"]]);
  });

  it("puts the tab stop on the first available option when nothing is chosen", () => {
    render(<Colours defaultValue={null} />);
    expect(radio("loire")).toHaveAttribute("tabindex", "0");
    expect(screen.getAllByRole("radio", { hidden: true }).filter((item) => item.tabIndex === 0)).toHaveLength(1);
    for (const item of screen.getAllByRole("radio", { hidden: true })) {
      expect(item).toHaveAttribute("aria-checked", "false");
    }
  });

  it("puts the tab stop past an unavailable first option when nothing is chosen", async () => {
    const user = userEvent.setup();
    render(<PartlyShownColours defaultValue={null} />);
    expect(radio("orval")).toHaveAttribute("aria-disabled", "true");
    expectTabStop("loire");
    for (const item of screen.getAllByRole("radio", { hidden: true })) {
      expect(item).toHaveAttribute("aria-checked", "false");
    }

    await tabIntoGroup(user);
    expect(radio("loire")).toHaveFocus();
  });

  it("moves the tab stop to the first available option when the parent's choice becomes unavailable", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SurfaceRows value="ancienne" lacking={[]} />);
    expectTabStop("ancienne");

    // The visitor picks a colour that lacks the chosen surface and the one before it.
    rerender(<SurfaceRows value="ancienne" lacking={["noble", "ancienne"]} />);
    expect(radio("noble")).toHaveAttribute("aria-disabled", "true");
    expect(radio("ancienne")).toHaveAttribute("aria-disabled", "true");
    // The choice stays the parent's to change; the group only keeps itself reachable.
    expect(radio("ancienne")).toHaveAttribute("aria-checked", "true");
    expectTabStop("ancienne-vintage");

    await tabIntoGroup(user);
    expect(radio("ancienne-vintage")).toHaveFocus();
  });

  it("is entered at the first option that can be chosen while the chosen one waits in the hidden rest", async () => {
    const user = userEvent.setup();
    render(<PartlyShownColours defaultValue="brionne" />);
    expect(radio("brionne")).toHaveAttribute("aria-checked", "true");
    expect(radio("brionne").closest("[hidden]")).not.toBeNull();
    expectTabStop("loire");

    await tabIntoGroup(user);
    expect(radio("loire")).toHaveFocus();
    // Only the tab stop moved: the choice is still the visitor's.
    expect(radio("brionne")).toHaveAttribute("aria-checked", "true");
  });

  it("moves the tab stop to the chosen option once «Εμφάνιση όλων» shows the rest, and off it again", async () => {
    const user = userEvent.setup();
    render(<PartlyShownColours defaultValue="brionne" />);
    const more = screen.getByRole("button", { name: "Εμφάνιση όλων (4)" });

    // Only the markup changed, not the choice: the stop follows once the group sees the change.
    await user.click(more);
    await waitFor(() => expectTabStop("brionne"));
    await tabIntoGroup(user);
    expect(radio("brionne")).toHaveFocus();

    await user.click(more);
    await waitFor(() => expectTabStop("loire"));
  });

  it("is entered at the first option that can be chosen while the chosen one is natively disabled", async () => {
    const user = userEvent.setup();
    render(<Surfaces defaultValue="ancienne" />);
    expect(radio("ancienne")).toBeDisabled();
    expect(radio("ancienne")).toHaveAttribute("aria-checked", "true");
    expectTabStop("noble");

    await tabIntoGroup(user);
    expect(radio("noble")).toHaveFocus();
  });

  it("keeps the arrow keys, Home and End it uses from scrolling the page", () => {
    render(<Colours />);
    radio("loire").focus();
    for (const key of ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "End", "Home"]) {
      const focused = document.activeElement;
      if (focused === null) throw new Error("nothing has focus");
      // fireEvent returns false when a handler called preventDefault.
      expect(fireEvent.keyDown(focused, { key }), key).toBe(false);
    }
    expect(radio("loire")).toHaveAttribute("aria-checked", "true");
  });

  it("lets the parent hold the choice", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ControlledColours onValueChange={onValueChange} />);
    expect(radio("morvan")).toHaveAttribute("aria-checked", "true");
    radio("morvan").focus();

    await user.keyboard("{ArrowLeft}");
    expectChosen("loire");
    expect(onValueChange).toHaveBeenCalledWith("loire");
  });

  it("leaves arrow keys with a modifier to the browser", async () => {
    const user = userEvent.setup();
    render(<Colours />);
    radio("loire").focus();
    await user.keyboard("{Alt>}{ArrowRight}{/Alt}");
    expect(radio("loire")).toHaveAttribute("aria-checked", "true");
    expect(radio("loire")).toHaveFocus();
    expect(fireEvent.keyDown(radio("loire"), { key: "ArrowRight", altKey: true })).toBe(true);
  });
});
