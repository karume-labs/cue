import { Sparkles } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

// Small, honest label for a title the app picked by hand. Never presented as
// a personal recommendation.
const CueBadge = ({ compact = false }: { compact?: boolean }) => (
  <View className="flex-row items-center gap-1 rounded-[8px] bg-midnight/90 border border-primary/40 px-2 py-0.5 self-start">
    <Icon as={Sparkles} size={compact ? 9 : 11} className="text-primary" />
    <Text className="text-primary text-[13px] leading-[18px] font-semibold">
      Cue
    </Text>
  </View>
);

// Shown only while the show's latest episode is under 24 h old.
export const NewEpisodeBadge = ({ compact = false }: { compact?: boolean }) => (
  <View className="flex-row items-center gap-1 rounded-[8px] bg-midnight/90 border border-orchid/50 px-2 py-0.5 self-start">
    <Icon as={Sparkles} size={compact ? 9 : 11} className="text-orchid" />
    <Text className="text-orchid text-[13px] leading-[18px] font-semibold">
      New episode
    </Text>
  </View>
);

export default CueBadge;
