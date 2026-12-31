import { SearchFilterButtonContent } from "@/features/search/components/SearchFilterButtonContent";
import {
  type SearchFilterButtonProps,
  useSearchFilterButtonState,
} from "@/features/search/components/use-search-filter-button-state";

export const SearchFilterButton = (props: SearchFilterButtonProps) => {
  const state = useSearchFilterButtonState(props);
  return <SearchFilterButtonContent state={state} />;
};
