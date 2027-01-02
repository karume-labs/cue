import type { ForwardedRef } from "react";
import { View } from "react-native";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { dismissSheet } from "@/components/ui/SheetCloseButton";
import { Text } from "@/components/ui/Text";
import { OpenSourcesButton } from "@/features/media/components/OpenSourcesButton";
import type { Movie } from "@/types/movie";

interface EpisodesSheetEmptyProps {
  movie: Movie | null;
  season: number;
  searchQuery: string;
  sheetRef: ForwardedRef<BottomSheetModal>;
}

export const EpisodesSheetEmpty = ({
  movie,
  season,
  searchQuery,
  sheetRef,
}: EpisodesSheetEmptyProps) => (
  <View className="items-center px-6 py-10 gap-2">
    <Text className="text-foreground font-bold text-[17px] leading-[24px]">
      {searchQuery ? "No matching episodes" : "No episode info"}
    </Text>
    <Text className="text-muted-foreground text-[15px] leading-[22px] text-center">
      {searchQuery
        ? `Nothing matches "${searchQuery}". Clear the search to see the season.`
        : `TMDB did not return episodes for Season ${season}. You can still pick a source from the full list.`}
    </Text>
    {!searchQuery && movie && (
      <OpenSourcesButton
        movie={movie}
        season={season}
        onBeforeOpen={() => dismissSheet(sheetRef)}
      />
    )}
  </View>
);
