import {
  type BottomSheetModalProps,
  BottomSheetModal as GorhomBottomSheetModal,
} from "@gorhom/bottom-sheet";
import type { BottomSheetModalMethods } from "@gorhom/bottom-sheet/lib/typescript/types";
import {
  type ForwardedRef,
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { BackHandler } from "react-native";
import { useOverlayRegistration } from "@/lib/overlay-gate";
import { registerSheetCloser } from "@/lib/sheet-back";
import { useThemeColors } from "@/lib/use-theme-colors";

type BottomSheetModal<T = never> = BottomSheetModalMethods<T>;

type SheetModalProps<T = never> = BottomSheetModalProps<T> & {
  /** False keeps the sheet open on hardware back, for a locked choice. */
  dismissOnBack?: boolean;
};

// The app's bottom sheet. It works like the library modal, with one extra
// rule: while it is open, the hardware back button closes it instead of
// leaving the screen. When two sheets are stacked, the top one closes first.
// A locked sheet still takes the back press, so the screen under it never
// moves.
const SheetModalComponent = <T = never>(
  {
    onChange,
    onDismiss,
    enablePanDownToClose,
    dismissOnBack = true,
    handleIndicatorStyle,
    ...rest
  }: SheetModalProps<T>,
  ref: ForwardedRef<BottomSheetModal<T>>,
) => {
  const innerRef = useRef<BottomSheetModal<T> | null>(null);
  const colors = useThemeColors();
  const [open, setOpen] = useState(false);
  useOverlayRegistration(open);

  // The parent keeps the usual ref to the sheet: present(), dismiss() and the
  // other methods work as before through the real library sheet.
  useImperativeHandle(
    ref,
    () =>
      new Proxy({} as BottomSheetModal<T>, {
        get: (_target, prop) => {
          const sheet = innerRef.current;
          if (!sheet) return undefined;
          if (prop === "present") {
            return (...args: Parameters<BottomSheetModal<T>["present"]>) => {
              sheet.present(...args);
              setOpen(true);
            };
          }
          if (prop === "dismiss") {
            return (...args: Parameters<BottomSheetModal<T>["dismiss"]>) => {
              sheet.dismiss(...args);
              setOpen(false);
            };
          }
          const value = Reflect.get(sheet, prop, sheet);
          return typeof value === "function" ? value.bind(sheet) : value;
        },
        set: (_target, prop, value) => {
          const sheet = innerRef.current;
          if (!sheet) return true;
          return Reflect.set(sheet, prop, value, sheet);
        },
      }),
    [],
  );

  const handleChange = useCallback<
    NonNullable<BottomSheetModalProps<T>["onChange"]>
  >(
    (index, position, type) => {
      setOpen(index >= 0);
      onChange?.(index, position, type);
    },
    [onChange],
  );

  const handleDismiss = useCallback(() => {
    setOpen(false);
    onDismiss?.();
  }, [onDismiss]);

  useEffect(() => {
    if (!open) return;
    return registerSheetCloser(() => {
      if (!dismissOnBack) return false;
      innerRef.current?.dismiss();
      return true;
    });
  }, [open, dismissOnBack]);

  // Register on open, after the navigator's own back listener, so this sheet
  // closes before the route underneath can move back.
  useEffect(() => {
    if (!open) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (dismissOnBack) innerRef.current?.dismiss();
        return true;
      },
    );
    return () => subscription.remove();
  }, [open, dismissOnBack]);

  return (
    <GorhomBottomSheetModal
      {...rest}
      handleIndicatorStyle={[
        handleIndicatorStyle,
        { backgroundColor: colors.primary },
      ]}
      // v5 turns dynamic sizing on by default, which adds a content-height
      // detent on top of the snap points and opens the sheet momentped to a
      // tiny strip. A sheet with snap points uses them; a sheet without any
      // keeps dynamic sizing unless it chose a value itself.
      enableDynamicSizing={rest.enableDynamicSizing ?? rest.snapPoints == null}
      ref={innerRef}
      enablePanDownToClose={enablePanDownToClose}
      onChange={handleChange}
      onDismiss={handleDismiss}
    />
  );
};

const BottomSheetModal = memo(forwardRef(SheetModalComponent)) as <T = never>(
  props: SheetModalProps<T> & {
    ref?: ForwardedRef<BottomSheetModal<T>>;
  },
) => ReturnType<typeof SheetModalComponent>;

export { BottomSheetModal };
