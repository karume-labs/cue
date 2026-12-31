import { SearchScreenContent } from "@/features/search/components/SearchScreenContent";
import { useSearchScreenState } from "@/features/search/components/use-search-screen-state";

// The dedicated search screen. An empty field shows the saved search history;
// a query shows the matching titles in the same grid as Home.
const SearchScreen = () => {
  const state = useSearchScreenState();
  return <SearchScreenContent state={state} />;
};

export default SearchScreen;
