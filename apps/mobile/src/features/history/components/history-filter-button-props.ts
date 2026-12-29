import type { HistoryFilters } from "@/features/history/history";

export interface HistoryFilterButtonProps {
  filters: HistoryFilters;
  genres: string[];
  onChange: (filters: HistoryFilters) => void;
}
