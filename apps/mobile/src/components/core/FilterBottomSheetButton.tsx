import { FilterBottomSheetButtonContent } from "@/components/core/FilterBottomSheetButtonContent";
import {
  type FilterBottomSheetButtonProps,
  useFilterBottomSheetButtonState,
} from "@/components/core/FilterBottomSheetButtonState";

export const FilterBottomSheetButton = (
  props: FilterBottomSheetButtonProps,
) => {
  const state = useFilterBottomSheetButtonState(props);
  return <FilterBottomSheetButtonContent state={state} />;
};
