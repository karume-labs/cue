import { View } from "react-native";
import { OutlineProgress } from "@/components/ui/OutlineProgress";
import { Text } from "@/components/ui/Text";
import { FOREGROUND } from "@/lib/colors";
import type { useTimedNotice } from "@/lib/hooks/use-timed-notice";

interface PlayerStatusNoteProps {
  notice: ReturnType<typeof useTimedNotice>["notice"];
  progress: ReturnType<typeof useTimedNotice>["progress"];
  primaryColor: string;
}

export const PlayerStatusNote: React.FC<PlayerStatusNoteProps> = ({
  notice,
  progress,
  primaryColor,
}) => {
  if (!notice) return null;

  return (
    <View
      pointerEvents="none"
      className="absolute bottom-32 left-6 right-6 items-center"
      style={{ zIndex: 50, elevation: 50 }}
    >
      {/* A passive status note: no shadow, no border and no tap target.
          It fades on its own and never looks like an action toast. */}
      <View
        pointerEvents="none"
        style={{ maxWidth: "100%" }}
        className="flex-row items-center gap-2 rounded-md bg-black/65 px-3 py-2"
      >
        <OutlineProgress
          progress={progress}
          radius={14}
          color={notice.tone === "success" ? primaryColor : FOREGROUND}
          trackColor={FOREGROUND}
          trackOpacity={0.25}
          strokeWidth={1.5}
        />
        <View className="min-w-0 flex-shrink">
          <Text className="flex-shrink text-center text-[13px] leading-[18px] text-white">
            {notice.text}
          </Text>
        </View>
      </View>
    </View>
  );
};
