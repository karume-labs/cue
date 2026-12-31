import { useEffect, useMemo, useRef, useState } from "react";
import { fuseRanked, type ScoredId } from "@/features/advanced-search/ranking";
import { useAdvancedSearchStore } from "@/features/advanced-search/state";
import { normalizeQuery } from "@/features/search/engine";
import {
  SETTINGS_MIN_SEMANTIC,
  settingsKeywordRank,
} from "@/features/settings/search/settings-search";
import { SETTINGS_SEARCH_DOCS } from "@/features/settings/search/settings-search-docs";
import { settingsSemanticRank } from "@/features/settings/search/settings-search-semantic";

export interface SettingsSearchState {
  active: boolean;
  matchedIds: string[];
  query: string;
  searching: boolean;
  semanticReady: boolean;
  setQuery: (text: string) => void;
}

interface SemanticRows {
  query: string;
  rows: ScoredId[];
}

const NO_SEMANTIC: SemanticRows = { query: "", rows: [] };
const NO_IDS: string[] = [];

// The Settings search bar. Keyword matches show at once, then the local model
// adds meaning matches when Advanced search is ready. When the model is off or
// broken, the same field falls back to names and keywords with no error.
export const useSettingsSearch = (): SettingsSearchState => {
  const [query, setQuery] = useState("");
  const normalized = normalizeQuery(query);
  const status = useAdvancedSearchStore((state) => state.status);
  const sessionBroken = useAdvancedSearchStore((state) => state.sessionBroken);
  const semanticReady = status === "READY" && !sessionBroken;
  const keyword = useMemo(
    () => settingsKeywordRank(SETTINGS_SEARCH_DOCS, normalized),
    [normalized],
  );
  const [semantic, setSemantic] = useState<SemanticRows>(NO_SEMANTIC);
  const [searching, setSearching] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    const id = ++requestId.current;
    let cancelled = false;
    if (!normalized || !semanticReady) {
      setSemantic(NO_SEMANTIC);
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(() => {
      void settingsSemanticRank(normalized).then((rows) => {
        if (cancelled || id !== requestId.current) return;
        setSemantic({ query: normalized, rows });
        setSearching(false);
      });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [normalized, semanticReady]);

  const active = normalized.length > 0;
  const matchedIds = useMemo(() => {
    if (!active) return NO_IDS;
    const semanticRows = semantic.query === normalized ? semantic.rows : [];
    return fuseRanked({
      exact: [],
      keyword,
      semantic: semanticRows,
      minSemantic: SETTINGS_MIN_SEMANTIC,
    }).map((row) => row.id);
  }, [active, keyword, normalized, semantic]);

  return {
    active,
    matchedIds,
    query,
    searching: active && searching,
    semanticReady,
    setQuery,
  };
};
