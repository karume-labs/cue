import { useCallback, useEffect, useState } from "react";
import { normalizeQuery, SEARCH_DEBOUNCE_MS } from "@/features/search/engine";

/**
 * Owns the search text and its settled form for the Search page field. The
 * network results are handled by the screen that uses it.
 */
export const useSearchEngine = () => {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const handler = setTimeout(
      () => setDebounced(normalizeQuery(query)),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(handler);
  }, [query]);

  const clear = useCallback(() => {
    setQuery("");
    setDebounced("");
  }, []);

  return {
    query,
    setQuery,
    debounced,
    clear,
  };
};
