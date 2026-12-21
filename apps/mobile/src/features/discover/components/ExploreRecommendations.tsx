import { FlatList, View } from "react-native";
import MovieCard from "@/components/core/MovieCard";
import { Text } from "@/components/ui/text";
import { useCueRow } from "@/features/cues/useCues";
import {
  useRecommendationsQuery,
  useTrendingQuery,
} from "@/features/discover/services/queries";
import { useAppStore } from "@/features/shared/store/useAppStore";
import type { Movie } from "@/types/movie";

// "Explore" fills the Library when the user has only a few bookmarks. It shows
// TMDB titles related to the last thing watched, or to a bookmark, and falls
// back to trending when the library is empty (L1).
const Row = ({
  title,
  movies,
  cueIds,
}: {
  title: string;
  movies: Movie[];
  cueIds?: Set<string>;
}) => {
  if (movies.length === 0) return null;
  return (
    <View className="mb-6">
      <Text variant="headline" className="text-foreground mb-3 px-4">
        {title}
      </Text>
      <FlatList
        horizontal
        data={movies.slice(0, 12)}
        keyExtractor={(item) => item.id.toString()}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        renderItem={({ item }) => (
          <View style={{ width: 132 }}>
            <MovieCard movie={item} isCue={cueIds?.has(item.id)} />
          </View>
        )}
      />
    </View>
  );
};

const RelatedTo = ({ movie }: { movie: Movie }) => {
  const { data } = useRecommendationsQuery(movie.mediaType, movie.tmdbId);
  const blended = useCueRow(data ?? [], {
    contextGenres: movie.genres,
    allowFinished: true,
  });
  return (
    <Row
      title={`Because you watched ${movie.title}`}
      movies={blended.items}
      cueIds={blended.cues}
    />
  );
};

const Trending = () => {
  const { data } = useTrendingQuery();
  const blended = useCueRow(data ?? []);
  return <Row title="Explore" movies={blended.items} cueIds={blended.cues} />;
};

export const ExploreRecommendations = () => {
  // Seed: the most recent watched title that still has its movie data, then
  // the newest bookmark. The selector returns the movie object itself, so a
  // download progress tick or a progress write for another title does not
  // re-render this whole section.
  const seed = useAppStore((state) => {
    let watched: Movie | undefined;
    let bestTime = Number.NEGATIVE_INFINITY;
    for (const entry of Object.values(state.watchHistory)) {
      if (!entry.movie) continue;
      const currentTime = entry.currentTime ?? 0;
      if (currentTime > bestTime) {
        bestTime = currentTime;
        watched = entry.movie;
      }
    }
    return watched ?? state.bookmarks[0];
  });

  if (!seed) return <Trending />;
  return <RelatedTo movie={seed} />;
};

export default ExploreRecommendations;
