import type { FilterState } from "@/lib/filtering";

export interface FilterBottomSheetButtonProps {
  onFilterChange?: (filters: FilterState) => void;
}
