import { HistoryFilterButtonContent } from "@/features/history/components/HistoryFilterButtonContent";
import {
  type HistoryFilterButtonProps,
  useHistoryFilterButtonState,
} from "@/features/history/components/HistoryFilterButtonState";

export const HistoryFilterButton = (props: HistoryFilterButtonProps) => {
  const state = useHistoryFilterButtonState(props);
  return <HistoryFilterButtonContent state={state} />;
};
