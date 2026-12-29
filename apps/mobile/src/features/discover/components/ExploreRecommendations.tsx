import { FlatList, ScrollView, View } from "react-native";
import { MovieCard, SkeletonCard } from "@/components/core/MovieCard";
import { Text } from "@/components/ui/Text";
import { useCueRow } from "@/features/cues/use-cues";
import {
  useRecommendationsQuery,
  useTrendingQuery,
} from "@/features/discover/services/queries";
import { useAppStore } from "@/features/shared/store/use-app-store";
import type { Movie } from "@/types/movie";

// "Explore" fills the Library when the user has only a few bookmarks. It shows
// TMDB titles related to the last thing watched, or to a bookmark, and falls
// back to trending when the library is empty (L1).
const CARD_WIDTH = 132;
const CARD_HEIGHT = Math.round(CARD_WIDTH * 1.5);

interface RowProps {
  title: string;
  movies: Movie[];
  cueIds?: Set<string>;
  loading?: boolean;
}

const Row = ({ title, movies, cueIds, loading }: RowProps) => {
  if (loading) {
    return (
      <View className="mb-6">
        <Text variant="headline" className="text-foreground mb-3 px-4">
          {title}
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        >
          {[0, 1, 2, 3].map((id) => (
            <View key={`explore-sk-${id}`} style={{ width: CARD_WIDTH }}>
              <SkeletonCard height={CARD_HEIGHT} />
            </View>
          ))}
        </ScrollView>
      </View>
    );
  }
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
          <View style={{ width: CARD_WIDTH }}>
            <MovieCard movie={item} isCue={cueIds?.has(item.id)} />
          </View>
        )}
      />
    </View>
  );
};

interface RelatedToProps {
  movie: Movie;
}

const RelatedTo = ({ movie }: RelatedToProps) => {
  const { data, isLoading, isPending } = useRecommendationsQuery(
    movie.mediaType,
    movie.tmdbId,
  );
  const blended = useCueRow(data ?? [], {
    contextGenres: movie.genres,
    allowFinished: true,
  });
  return (
    <Row
      title={`Because you watched ${movie.title}`}
      movies={blended.items}
      cueIds={blended.cues}
      loading={isLoading || isPending}
    />
  );
};

const Trending = () => {
  const { data, isLoading, isPending } = useTrendingQuery();
  const blended = useCueRow(data ?? []);
  return (
    <Row
      title="Explore"
      movies={blended.items}
      cueIds={blended.cues}
      loading={isLoading || isPending}
    />
  );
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
