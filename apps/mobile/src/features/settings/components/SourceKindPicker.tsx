import { TouchableOpacity, View } from "react-native";
import { Text } from "@/components/ui/Text";
import type { SourceKind } from "@/stores/sources-store";

interface SourceKindPickerProps {
  kind: SourceKind;
  onChange: (kind: SourceKind) => void;
}

export const SourceKindPicker: React.FC<SourceKindPickerProps> = ({
  kind,
  onChange,
}) => (
  <View className="flex-row gap-2">
    {(
      [
        ["file", "A file on this phone"],
        ["server", "My media server"],
      ] as const
    ).map(([value, label]) => {
      const active = kind === value;
      return (
        <TouchableOpacity
          key={value}
          onPress={() => onChange(value)}
          accessibilityRole="button"
          accessibilityState={active ? { selected: true } : {}}
          accessibilityLabel={label}
          className={`flex-1 min-h-9 rounded-md border items-center justify-center px-2 ${active ? "bg-primary/15 border-primary/40" : "bg-muted/40 border-border/60"}`}
        >
          <Text
            className={`text-[13px] leading-[18px] font-semibold ${active ? "text-primary" : "text-muted-foreground"}`}
          >
            {label}
          </Text>
        </TouchableOpacity>
      );
    })}
  </View>
);
