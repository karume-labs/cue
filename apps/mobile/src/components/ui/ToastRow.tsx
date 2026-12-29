import { ToastRowContent } from "@/components/ui/ToastRowContent";
import {
  type ToastRowProps,
  useToastRowState,
} from "@/components/ui/ToastRowState";

export type { ToastRowProps } from "@/components/ui/ToastRowState";

export const ToastRow = (props: ToastRowProps) => {
  const state = useToastRowState(props);
  return <ToastRowContent state={state} />;
};
