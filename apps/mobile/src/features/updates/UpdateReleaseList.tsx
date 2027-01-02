import { Check, ChevronRight } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { releaseDateLabel } from "@/features/updates/release-history";
import type { UpdateRelease } from "@/features/updates/types";

interface UpdateReleaseListProps {
  releases: UpdateRelease[];
  currentVersionCode: number;
  latestVersionCode: number | null;
  selectedVersionCode: number | null;
  disabled: boolean;
  onSelect: (versionCode: number) => void;
}

export const UpdateReleaseList = ({
  releases,
  currentVersionCode,
  latestVersionCode,
  selectedVersionCode,
  disabled,
  onSelect,
}: UpdateReleaseListProps) => {
  return (
    <View className="gap-2">
      {releases.map((release) => {
        const installed = release.versionCode === currentVersionCode;
        const latest = release.versionCode === latestVersionCode;
        const selected = release.versionCode === selectedVersionCode;
        const date = releaseDateLabel(release.releasedAt);
        const meta = [
          `Build ${release.versionCode}`,
          date,
          installed ? "installed" : null,
          latest ? "latest" : null,
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <TouchableOpacity
            key={release.versionCode}
            testID={`update-release-${release.versionCode}`}
            accessibilityRole="button"
            accessibilityLabel={`Cue ${release.version}, ${meta}`}
            accessibilityState={{ disabled, selected }}
            disabled={disabled}
            activeOpacity={0.75}
            onPress={() => onSelect(release.versionCode)}
            className={`flex-row items-center justify-between rounded-md border px-4 py-3 ${
              selected
                ? "border-primary bg-primary/10"
                : "border-border/60 bg-card"
            } ${disabled ? "opacity-60" : ""}`}
          >
            <View className="flex-1 pr-3">
              <View className="flex-row flex-wrap items-center gap-2">
                <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
                  Cue {release.version}
                </Text>
                {installed ? (
                  <View className="rounded bg-primary/15 px-2 py-0.5">
                    <Text className="text-[11px] leading-[16px] font-semibold text-primary">
                      Installed
                    </Text>
                  </View>
                ) : null}
                {latest ? (
                  <View className="rounded bg-muted px-2 py-0.5">
                    <Text className="text-[11px] leading-[16px] font-semibold text-muted-foreground">
                      Latest
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text className="mt-0.5 text-[13px] leading-[18px] text-muted-foreground">
                {meta}
              </Text>
            </View>
            <Icon
              as={selected ? Check : ChevronRight}
              size={18}
              className={selected ? "text-primary" : "text-muted-foreground/60"}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
};
