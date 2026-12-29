import { View } from "react-native";
import type { useToastHostState } from "@/components/ui/ToastHostState";
import { ToastRow } from "@/components/ui/ToastHostState";

interface ToastHostContentProps {
  state: ReturnType<typeof useToastHostState>;
}

export const ToastHostContent = ({ state }: ToastHostContentProps) => {
  const { dismiss, insets, leading, maxWidth, removeShown, shown } = state;
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: insets.bottom + 78,
        paddingHorizontal: 16,
        alignItems: "center",
        zIndex: 1000,
        elevation: 1000,
      }}
      accessibilityLiveRegion="polite"
    >
      <View
        pointerEvents="box-none"
        style={{ width: "100%", alignItems: "center", gap: 8 }}
      >
        {leading}
        {shown.map((item) => (
          <ToastRow
            key={item.toast.id}
            toast={item.toast}
            visible={item.visible}
            maxWidth={maxWidth}
            onDismiss={dismiss}
            onGone={removeShown}
          />
        ))}
      </View>
    </View>
  );
};
