// @vitest-environment jsdom
// Step 1.8: the hooks express state only through hidden and aria-* (SITE_PLAN.md 4.4, steps 1.8 and 1.9), as
// bundle.css expects. Every prop a hook hands a component is a role, an id, the roving tabindex, a ref, an event
// handler, hidden or an aria-* attribute: never a class, a style or a data-* attribute. No colour or font literal
// appears here: npm run verify scans tests too.
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  createToastStore,
  useDisclosure,
  useDrawer,
  usePopoverGroup,
  useRovingRadioGroup,
  useToast,
} from "@/components/ui/behaviour";

const ALLOWED = /^(?:aria-[a-z]+|hidden|role|id|tabIndex|ref|on[A-Z][A-Za-z]*)$/;

function propNames(props: object): readonly string[] {
  return Object.keys(props);
}

afterEach(cleanup);

describe("the props the behaviour hooks return", () => {
  it.each([
    [
      "useDisclosure",
      () => {
        const { result } = renderHook(() => useDisclosure());
        return [result.current.buttonProps, result.current.panelProps];
      },
    ],
    [
      "usePopoverGroup",
      () => {
        const { result } = renderHook(() => usePopoverGroup());
        return [result.current.buttonProps("brand"), result.current.popoverProps("brand")];
      },
    ],
    [
      "useDrawer",
      () => {
        const { result } = renderHook(() => useDrawer());
        const drawer = result.current;
        return [drawer.dialogProps, drawer.scrimProps, drawer.closeButtonProps, drawer.openerProps];
      },
    ],
    [
      "useRovingRadioGroup",
      () => {
        const { result } = renderHook(() =>
          useRovingRadioGroup({ options: [{ value: "loire" }, { value: "orval", disabled: true }], defaultValue: "loire" }),
        );
        return [result.current.groupProps, result.current.radioProps("loire"), result.current.radioProps("orval")];
      },
    ],
    [
      "useToast",
      () => {
        const { result } = renderHook(() => useToast(createToastStore()));
        return [result.current.regionProps, result.current.toastProps];
      },
    ],
  ] as const)("%s carries state only through hidden and aria-*", (_name, propsOf) => {
    for (const props of propsOf()) {
      for (const name of propNames(props)) expect(name).toMatch(ALLOWED);
    }
  });
});
