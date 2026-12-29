import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import {
  type ClipKindFilter,
  type ClipOriginFilter,
  ClipsFilterButton,
} from "@/features/clips/components/ClipsFilterButton";
import { SearchField } from "@/features/search/SearchField";

export interface ClipsFilterValues {
  likedOnly: boolean;
  categoryId: string | null;
  kind: ClipKindFilter;
  origin: ClipOriginFilter;
}

interface ClipsToolbarProps {
  query: string;
  onChangeQuery: (value: string) => void;
  filters: ClipsFilterValues;
  categories: { id: string; name: string }[];
  onChangeFilters: (next: ClipsFilterValues) => void;
}

export const ClipsToolbar: React.FC<ClipsToolbarProps> = ({
  query,
  onChangeQuery,
  filters,
  categories,
  onChangeFilters,
}) => (
  <>
    <View className="px-5 pt-3 pb-2">
      <Text variant="title" className="text-foreground">
        Clips
      </Text>
    </View>

    <View className="px-5 pb-3 flex-row items-center gap-3">
      <SearchField
        value={query}
        onChangeText={onChangeQuery}
        placeholder="Search titles, notes, categories..."
      />
      <ClipsFilterButton
        likedOnly={filters.likedOnly}
        categoryId={filters.categoryId}
        kind={filters.kind}
        origin={filters.origin}
        categories={categories}
        onChange={onChangeFilters}
      />
    </View>
  </>
);
