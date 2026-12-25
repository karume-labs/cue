import {
  BottomSheetModal as GorhomBottomSheetModal,
  type BottomSheetModalProps,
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
import { registerSheetCloser } from "@/lib/sheetBack";

type BottomSheetModal<T = never> = BottomSheetModalMethods<T>;

// The app's bottom sheet. It works like the library modal, with one extra
// rule: while it is open, the hardware back button closes it instead of
// leaving the screen. When two sheets are stacked, the top one closes first.
// A sheet that can not be dragged closed (an update that is required) still
// takes the back press, so the screen under it never moves.
function SheetModalComponent<T = never>(
  {
    onChange,
    onDismiss,
    enablePanDownToClose,
    ...rest
  }: BottomSheetModalProps<T>,
  ref: ForwardedRef<BottomSheetModal<T>>,
) {
  const innerRef = useRef<BottomSheetModal<T> | null>(null);
  const [open, setOpen] = useState(false);
  const closable = enablePanDownToClose !== false;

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
      if (closable) innerRef.current?.dismiss();
    });
  }, [open, closable]);

  return (
    <GorhomBottomSheetModal
      {...rest}
      ref={innerRef}
      enablePanDownToClose={enablePanDownToClose}
      onChange={handleChange}
      onDismiss={handleDismiss}
    />
  );
}

const BottomSheetModal = memo(forwardRef(SheetModalComponent)) as <
  T = never,
>(
  props: BottomSheetModalProps<T> & {
    ref?: ForwardedRef<BottomSheetModal<T>>;
  },
) => ReturnType<typeof SheetModalComponent>;

export { BottomSheetModal };
