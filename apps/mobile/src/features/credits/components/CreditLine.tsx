import { ArrowUpRight, X } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { CreditLineContent } from "@/features/credits/components/CreditLineContent";
import {
  CreditIcon,
  type CreditLineProps,
  useCreditLineState,
} from "@/features/credits/components/CreditLineState";
import { openCredit } from "@/features/credits/open";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";

/**
 * A quiet card for the developer's own projects, shown at rest moments: a
 * small brand label, the project icon, name and tagline, and a link out.
 */
export const CreditLine = (props: CreditLineProps) => {
  const state = useCreditLineState(props);
  const { className, inList, item, label, onDismiss, onVideo } = state;
  if (onVideo) {
    return (
      <View
        className={`rounded-md border border-primary/25 bg-card/95 ${className}`}
      >
        <View className="overflow-hidden rounded-md">
          <View className="flex-row items-center justify-between pl-2.5 pr-1 pt-1 pb-0">
            {onDismiss && (
              <HelpTouchable
                onPress={onDismiss}
                help={HELP.creditDismiss}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Hide this credit"
                className="size-6 items-center justify-center"
              >
                <Icon as={X} size={12} className="text-muted-foreground" />
              </HelpTouchable>
            )}
          </View>
          <TouchableOpacity
            onPress={() => openCredit(item.url)}
            activeOpacity={0.75}
            accessibilityRole="link"
            accessibilityLabel={label}
            className="flex-row items-center gap-2 px-2.5 pb-2"
          >
            <View className="flex-1">
              <Text
                numberOfLines={1}
                className="text-[12px] leading-[16px] font-bold text-card-foreground"
              >
                {item.name}
              </Text>
              <Text
                numberOfLines={1}
                className="text-[11px] leading-[14px] text-muted-foreground"
              >
                {item.tagline}
              </Text>
            </View>
            <CreditIcon
              item={item}
              sizeClass="size-7"
              textClass="text-[12px] leading-[16px] font-bold text-muted-foreground"
            />
            <View className="size-5 rounded-md bg-secondary items-center justify-center">
              <Icon as={ArrowUpRight} size={12} className="text-primary" />
            </View>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
  if (inList) {
    return (
      <TouchableOpacity
        onPress={() => openCredit(item.url)}
        activeOpacity={0.7}
        accessibilityRole="link"
        accessibilityLabel={label}
        className={`flex-row items-center gap-3 p-4 ${className}`}
      >
        <View className="flex-1">
          <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
            {item.name}
          </Text>
          <Text
            numberOfLines={1}
            className="mt-0.5 text-[13px] leading-[18px] text-muted-foreground"
          >
            {item.tagline}
          </Text>
        </View>
        <CreditIcon
          item={item}
          sizeClass="size-10"
          textClass="text-[15px] leading-[22px] font-bold text-muted-foreground"
        />
        <View className="size-8 rounded-md bg-muted/70 items-center justify-center">
          <Icon as={ArrowUpRight} size={14} className="text-muted-foreground" />
        </View>
      </TouchableOpacity>
    );
  }
  return <CreditLineContent state={state} />;
};
