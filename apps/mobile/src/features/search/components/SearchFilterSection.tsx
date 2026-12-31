import type { ReactNode } from "react";
import { View } from "react-native";
import { Text } from "@/components/ui/Text";

interface SearchFilterSectionProps {
  label: string;
  children: ReactNode;
}

export const SearchFilterSection = ({
  label,
  children,
}: SearchFilterSectionProps) => (
  <View className="mb-6">
    <Text className="text-muted-foreground text-[13px] leading-[18px] font-semibold uppercase tracking-widest mb-3">
      {label}
    </Text>
    {children}
  </View>
);
