import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import {
  type MomentKindFilter,
  type MomentOriginFilter,
  MomentsFilterButton,
} from "@/features/moments/components/MomentsFilterButton";
import { SearchField } from "@/features/search/SearchField";

export interface MomentsFilterValues {
  likedOnly: boolean;
  categoryId: string | null;
  kind: MomentKindFilter;
  origin: MomentOriginFilter;
}

interface MomentsToolbarProps {
  query: string;
  onChangeQuery: (value: string) => void;
  filters: MomentsFilterValues;
  categories: { id: string; name: string }[];
  onChangeFilters: (next: MomentsFilterValues) => void;
}

export const MomentsToolbar: React.FC<MomentsToolbarProps> = ({
  query,
  onChangeQuery,
  filters,
  categories,
  onChangeFilters,
}) => (
  <>
    <View className="px-5 pt-3 pb-2">
      <Text variant="title" className="text-foreground">
        Moments
      </Text>
    </View>

    <View className="px-5 pb-3 flex-row items-center gap-3">
      <SearchField
        value={query}
        onChangeText={onChangeQuery}
        placeholder="Search titles, notes, categories..."
      />
      <MomentsFilterButton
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
