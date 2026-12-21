import { useMemo } from "react";
import {
  buildIndex,
  type SearchDoc,
  searchLocal,
  withoutKnown,
} from "@/features/advanced-search";
import { useCues } from "@/features/cues/useCues";
import { selectDownloadStatesSignature } from "@/features/shared/store/selectors";
import { useAppStore } from "@/features/shared/store/useAppStore";
import type { Movie } from "@/types/movie";

/**
 * The titles the app already holds, made searchable in JS. Nothing is
 * downloaded and no native module is needed, so the index exists on any build.
 * A title the user keeps or watched outranks a remote one for the same words.
 */
export const useLocalIndex = () => {
  const bookmarks = useAppStore((state) => state.bookmarks);
  const downloadsSignature = useAppStore(selectDownloadStatesSignature);
  const watchHistory = useAppStore((state) => state.watchHistory);
  const { candidates } = useCues();

  const index = useMemo(() => {
    void downloadsSignature;
    const downloads = useAppStore.getState().downloads;
    const docs = new Map<string, SearchDoc>();
    const add = (
      movie: Movie | undefined,
      boost: number,
      extra: string[] = [],
      names: string[] = [],
    ) => {
      if (!movie) return;
      const existing = docs.get(movie.id);
      if (existing) {
        existing.boost = Math.max(existing.boost, boost);
        for (const name of names) {
          if (!existing.names.includes(name)) existing.names.push(name);
        }
        return;
      }
      docs.set(movie.id, {
        id: movie.id,
        movie,
        names: [movie.title, ...names].filter(Boolean),
        extra: [movie.year?.toString() ?? "", ...(movie.genres ?? []), ...extra]
          .filter(Boolean)
          .join(" "),
        boost,
      });
    };
    for (const item of Object.values(downloads)) add(item.movie, 1);
    for (const entry of Object.values(watchHistory)) add(entry.movie, 2);
    for (const movie of bookmarks) add(movie, 3);
    for (const candidate of candidates) {
      add(candidate.movie, 0, [], candidate.cue.aliases ?? []);
    }
    return buildIndex([...docs.values()]);
    // downloadsSignature changes only when a download's state or file changes.
  }, [bookmarks, downloadsSignature, watchHistory, candidates]);

  return useMemo(
    () => ({
      search: (query: string, known: Movie[] = []) =>
        withoutKnown(searchLocal(index, query), known),
      size: index.length,
    }),
    [index],
  );
};
