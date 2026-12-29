import { ArrowUpRight, X } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useCreditLineState } from "@/features/credits/components/CreditLineState";
import { CreditIcon } from "@/features/credits/components/CreditLineState";
import { openCredit } from "@/features/credits/open";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";

interface CreditLineContentProps {
  state: ReturnType<typeof useCreditLineState>;
}

export const CreditLineContent = ({ state }: CreditLineContentProps) => {
  const { className, item, label, onDismiss } = state;
  return (
    <View
      className={`overflow-hidden rounded-md border border-primary/20 bg-card ${className}`}
    >
      <View className="flex-row items-center justify-between pl-3 pr-2 pt-2 pb-0.5">
        {onDismiss && (
          <HelpTouchable
            onPress={onDismiss}
            help={HELP.creditDismiss}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Hide this credit"
            className="size-7 rounded-md bg-muted/60 items-center justify-center"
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
        className="flex-row items-center gap-3 px-3 pt-1 pb-3"
      >
        <View className="flex-1">
          <Text
            numberOfLines={1}
            className="text-[15px] leading-[22px] font-semibold text-foreground"
          >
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
        <View className="size-8 rounded-md bg-primary/15 items-center justify-center">
          <Icon as={ArrowUpRight} size={14} className="text-primary" />
        </View>
      </TouchableOpacity>
    </View>
  );
};
