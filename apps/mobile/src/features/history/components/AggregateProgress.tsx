import { CheckCircle } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";

interface AggregateProgressProps {
  watched: boolean;
  watchedCount: number;
  totalCount: number;
  progress: number;
}

export const AggregateProgress: React.FC<AggregateProgressProps> = ({
  watched,
  watchedCount,
  totalCount,
  progress,
}) =>
  watched ? (
    <View className="flex-row items-center gap-1.5">
      <Icon as={CheckCircle} size={13} className="text-primary" />
      <Text className="text-[13px] leading-[18px] font-semibold text-primary">
        Watched
        {totalCount > 1 ? ` · ${watchedCount} of ${totalCount}` : ""}
      </Text>
    </View>
  ) : (
    <>
      <View className="flex-row items-center justify-between mb-1">
        <Text className="text-[13px] leading-[18px] text-muted-foreground">
          {Math.round(progress)}% watched
        </Text>
        {totalCount > 1 && (
          <Text className="text-[13px] leading-[18px] text-muted-foreground">
            {watchedCount} of {totalCount} watched
          </Text>
        )}
      </View>
      <View className="h-1.5 bg-primary/20 rounded-md">
        <View
          className="h-full bg-primary rounded-md"
          style={{
            width: `${progress > 0 ? Math.max(2, progress) : 0}%`,
          }}
        />
      </View>
    </>
  );
