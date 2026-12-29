import { ToastHostContent } from "@/components/ui/ToastHostContent";
import {
  type ToastHostProps,
  useToastHostState,
} from "@/components/ui/ToastHostState";

export const ToastHost = (props: ToastHostProps) => {
  const state = useToastHostState(props);
  return <ToastHostContent state={state} />;
};
