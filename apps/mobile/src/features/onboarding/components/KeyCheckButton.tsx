import { CircleCheck, CircleX } from "lucide-react-native";
import { ActivityIndicator } from "react-native";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useThemeColors } from "@/lib/useThemeColors";
import { cn } from "@/lib/utils";

/** What the check button is doing, or what it last found. */
export type KeyCheckStatus = "idle" | "checking" | "accepted" | "rejected";

interface KeyCheckButtonProps {
  status: KeyCheckStatus;
  idleLabel: string;
  onPress: () => void;
  disabled?: boolean;
  className?: string;
  /** Look of the button before it has an answer. The result always wins. */
  variant?: "default" | "outline";
}

// The one check button, used by onboarding and by Settings. The spinner sits
// inside the button (not next to it), and the button itself reports the result:
// primary with a tick when the key is accepted, a neutral button with a red
// label and cross when it is rejected. No red fill: red is only the two marks.
export const KeyCheckButton: React.FC<KeyCheckButtonProps> = ({
  status,
  idleLabel,
  onPress,
  disabled,
  className,
  variant = "outline",
}) => {
  const colors = useThemeColors();
  const busy = status === "checking";
  const accepted = status === "accepted";
  const rejected = status === "rejected";

  const label = busy
    ? "Checking key…"
    : accepted
      ? "Key accepted"
      : rejected
        ? "Key rejected. Try again"
        : idleLabel;

  const spinnerColor =
    variant === "default" || accepted
      ? colors.primaryForeground
      : colors.foreground;

  return (
    <Button
      variant={accepted ? "default" : rejected ? "secondary" : variant}
      // An accepted key keeps its full colour: the answer must stay readable.
      // A rejection uses the neutral button: only the label and the cross are
      // red, so the state is clear and the screen stays calm.
      onPress={accepted ? undefined : onPress}
      disabled={busy || disabled}
      className={cn("w-full", className)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled: busy || accepted || disabled }}
    >
      {busy && <ActivityIndicator size="small" color={spinnerColor} />}
      {accepted && (
        <Icon as={CircleCheck} size={18} className="text-primary-foreground" />
      )}
      {rejected && <Icon as={CircleX} size={18} className="text-destructive" />}
      <Text className={cn("font-semibold", rejected && "text-destructive")}>
        {label}
      </Text>
    </Button>
  );
};
