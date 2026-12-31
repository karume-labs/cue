import { useRef } from "react";
import { Pressable } from "react-native";
import { toast } from "@/features/shared/store/toast-store";

// A short repeat guard: a held finger or a fast double tap must not stack the
// same warning toast three times.
const WARNING_COOLDOWN_MS = 1200;

// Covers the player until the stream loads. Every touch lands here instead of
// a control or gesture, and warns the user that the video is still loading.
export const PlayerLoadGate: React.FC = () => {
  const warnedAtRef = useRef(0);
  return (
    <Pressable
      accessible={false}
      className="absolute inset-0 z-50"
      onPressIn={() => {
        const now = Date.now();
        if (now - warnedAtRef.current < WARNING_COOLDOWN_MS) return;
        warnedAtRef.current = now;
        toast("Video is still loading", "warning");
      }}
    />
  );
};
