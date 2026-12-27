import { useCallback, useEffect, useState } from "react";
import { normalizeQuery, SEARCH_DEBOUNCE_MS } from "@/features/search/engine";

/**
 * Owns the search text and its settled form for the Home search field. The
 * Cues and the network results are handled by the Home screen itself.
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
