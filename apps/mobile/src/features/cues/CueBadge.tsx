import { Sparkles } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";

// Small, honest mark for a title the app picked by hand. Never presented as
// a personal recommendation. Same box size as the bookmark button.
interface CueBadgeProps {
  compact?: boolean;
}

export const CueBadge = ({ compact = false }: CueBadgeProps) => (
  <View
    accessibilityLabel="Cue"
    className={`${compact ? "size-6" : "size-9"} rounded-md items-center justify-center border bg-black/40 border-primary/40 self-start`}
  >
    <Icon as={Sparkles} size={compact ? 12 : 16} className="text-primary" />
  </View>
);

// Shown only while the show's latest episode is under 24 h old.
export const NewEpisodeBadge = ({ compact = false }: CueBadgeProps) => (
  <View className="flex-row items-center gap-1 rounded-xs bg-midnight/90 border border-orchid/50 px-2 py-0.5 self-start">
    <Icon as={Sparkles} size={compact ? 9 : 11} className="text-orchid" />
    <Text className="text-orchid text-[13px] leading-[18px] font-semibold">
      New episode
    </Text>
  </View>
);
