import { TouchableOpacity, View } from "react-native";
import { Text } from "@/components/ui/Text";
import type { useMomentsFilterButtonState } from "@/features/moments/components/MomentsFilterButtonState";
import {
  Chip,
  Section,
} from "@/features/moments/components/MomentsFilterButtonState";

interface MomentsFilterButtonContentPart2Props {
  state: ReturnType<typeof useMomentsFilterButtonState>;
}

export const MomentsFilterButtonContentPart2 = ({
  state,
}: MomentsFilterButtonContentPart2Props) => {
  const { draft, handleReset, setDraft } = state;
  return (
    <>
      <View className="flex-row items-center justify-between mb-6 mt-2">
        <Text variant="title" className="text-foreground">
          Filters
        </Text>
        <TouchableOpacity onPress={handleReset} hitSlop={8}>
          <Text className="text-muted-foreground text-[15px] leading-[22px] font-medium">
            Reset
          </Text>
        </TouchableOpacity>
      </View>

      <Section label="Type">
        <View className="flex-row flex-wrap gap-2">
          <Chip
            label="All"
            selected={draft.kind === "all"}
            onPress={() => setDraft((prev) => ({ ...prev, kind: "all" }))}
          />
          <Chip
            label="Videos"
            selected={draft.kind === "video"}
            onPress={() => setDraft((prev) => ({ ...prev, kind: "video" }))}
          />
          <Chip
            label="Photos"
            selected={draft.kind === "photo"}
            onPress={() => setDraft((prev) => ({ ...prev, kind: "photo" }))}
          />
        </View>
      </Section>

      <Section label="Source">
        <View className="flex-row flex-wrap gap-2">
          <Chip
            label="All"
            selected={draft.origin === "all"}
            onPress={() => setDraft((prev) => ({ ...prev, origin: "all" }))}
          />
          <Chip
            label="Mine"
            selected={draft.origin === "mine"}
            onPress={() => setDraft((prev) => ({ ...prev, origin: "mine" }))}
          />
          <Chip
            label="From shared"
            selected={draft.origin === "shared"}
            onPress={() => setDraft((prev) => ({ ...prev, origin: "shared" }))}
          />
        </View>
      </Section>

      <Section label="Show">
        <View className="flex-row flex-wrap gap-2">
          <Chip
            label="All moments"
            selected={!draft.likedOnly}
            onPress={() => setDraft((prev) => ({ ...prev, likedOnly: false }))}
          />
          <Chip
            label="Liked only"
            selected={draft.likedOnly}
            onPress={() => setDraft((prev) => ({ ...prev, likedOnly: true }))}
          />
        </View>
      </Section>
    </>
  );
};
