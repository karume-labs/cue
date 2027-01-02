import { Sparkles } from "lucide-react-native";
import { View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useAdvancedSearchSlideState } from "@/features/advanced-search/components/AdvancedSearchSlideState";
import {
  EXAMPLES,
  enableAdvancedSearch,
} from "@/features/advanced-search/components/AdvancedSearchSlideState";
import { SettingsLink } from "@/features/settings/components/SettingsLink";

interface AdvancedSearchSlideContentProps {
  state: ReturnType<typeof useAdvancedSearchSlideState>;
}

export const AdvancedSearchSlideContent = ({
  state,
}: AdvancedSearchSlideContentProps) => {
  const { body, onCellular, onContinue, sizeLabel } = state;
  return body(
    <>
      <View className="items-center mb-4">
        <View className="rounded-md bg-primary/20 items-center justify-center size-20">
          <Icon as={Sparkles} size={40} className="text-primary" />
        </View>
      </View>
      <Text className="text-3xl font-bold text-foreground text-center mb-2 leading-tight">
        Search that understands you.
      </Text>
      <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-5">
        Advanced search finds a title from a description, not only from its
        name. It runs on this phone, so it works offline and nothing you type
        leaves the device.
      </Text>

      <View className="rounded-md border border-border/60 bg-card px-4 py-3 gap-1">
        {EXAMPLES.map((example) => (
          <Text
            key={example}
            className="text-[15px] leading-[22px] text-foreground"
          >
            “{example}”
          </Text>
        ))}
      </View>

      <Text className="mt-5 text-[13px] leading-[18px] text-muted-foreground text-center">
        One download of {sizeLabel}, once. You can turn it off in{" "}
        <SettingsLink
          focus="advanced-search"
          label="Open Advanced search settings"
        >
          Settings › Advanced search
        </SettingsLink>
        , and the model is deleted then.
      </Text>

      {onCellular && (
        <Text className="mt-3 text-[13px] leading-[18px] text-primary text-center">
          You are on mobile data. {sizeLabel} will use your allowance.
        </Text>
      )}

      {onContinue ? (
        <Button
          className="mt-8 w-full min-h-12 rounded-md"
          onPress={enableAdvancedSearch}
        >
          <Text className="font-bold text-[17px] leading-[24px] text-primary-foreground">
            Download
          </Text>
        </Button>
      ) : (
        <Text className="mt-8 text-[13px] leading-[18px] text-muted-foreground text-center">
          Tap the button below to download it once.
        </Text>
      )}
    </>,
  );
};
