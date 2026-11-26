// The behaviour hooks of step 1.8, for the interactive components of step 1.9. Each returns the props its elements
// spread; state is carried only by `hidden` and aria-* (and the saved list's count, which the header writes as
// data-count), as bundle.css expects. useFocusAfterRender (step 1.9) moves focus once a change has rendered.
export {
  useDisclosure,
  type Disclosure,
  type DisclosureButtonProps,
  type DisclosureOptions,
  type DisclosurePanelProps,
} from "./useDisclosure";
export { usePopoverGroup, type PopoverButtonProps, type PopoverGroup, type PopoverProps } from "./usePopoverGroup";
export {
  useDrawer,
  type Drawer,
  type DrawerCloseProps,
  type DrawerDialogProps,
  type DrawerOpenerProps,
  type DrawerOptions,
  type DrawerScrimProps,
} from "./useDrawer";
export { useEscapeLayer, type EscapeLayerOptions } from "./escape-stack";
export { buttonAt, useFocusAfterRender, type FocusTarget } from "./useFocusAfterRender";
export {
  useRovingRadioGroup,
  type RadioGroupProps,
  type RadioOption,
  type RadioProps,
  type RovingRadioGroup,
  type RovingRadioGroupOptions,
} from "./useRovingRadioGroup";
export {
  createSavedListStore,
  SAVED_LIST_KEY,
  savedList,
  type SavedItem,
  type SavedListStorage,
  type SavedListStore,
} from "./saved-list";
export { useSavedList, type SavedList } from "./useSavedList";
export {
  createToastStore,
  showToast,
  TOAST_DURATION_MS,
  toastStore,
  useToast,
  type Toast,
  type ToastMessage,
  type ToastProps,
  type ToastRegionProps,
  type ToastState,
  type ToastStore,
} from "./toast";
