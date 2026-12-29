import { cva } from "class-variance-authority";
import { ActivityIndicator, Platform, Pressable } from "react-native";
import {
  type ButtonProps,
  buttonVariants,
} from "@/components/ui/button-helpers";
import { TextClassContext } from "@/components/ui/Text";
import { useHelpPress } from "@/features/help/use-help-press";
import { useThemeColors } from "@/lib/use-theme-colors";
import { cn } from "@/lib/utils";

// NOTE: group-* is not supported yet by Uniwind

const buttonTextVariants = cva(
  cn(
    "text-foreground text-[15px] leading-[22px] font-semibold",
    Platform.select({ web: "pointer-events-none transition-colors" }),
  ),
  {
    variants: {
      variant: {
        default: "text-primary-foreground",
        destructive: "text-primary",
        outline: cn(
          "group-active:text-accent-foreground",
          Platform.select({ web: "group-hover:text-accent-foreground" }),
        ),
        secondary: "text-secondary-foreground",
        ghost: "group-active:text-accent-foreground",
        link: cn(
          "text-primary group-active:underline",
          Platform.select({
            web: "underline-offset-4 group-hover:underline hover:underline",
          }),
        ),
      },
      size: {
        default: "",
        sm: "",
        lg: "",
        icon: "",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

const Button: React.FC<ButtonProps> = ({
  className,
  variant,
  size,
  help,
  loading = false,
  disabled,
  children,
  accessibilityState,
  onPress,
  onPressIn,
  onLongPress,
  onAccessibilityAction,
  accessibilityActions,
  accessibilityHint,
  ...props
}) => {
  const colors = useThemeColors();
  const press = useHelpPress({
    help,
    onPress,
    onPressIn,
    onLongPress,
    onAccessibilityAction,
    accessibilityActions,
    accessibilityHint,
  });
  const isDisabled = Boolean(disabled || loading);
  const spinnerColor =
    variant === "default" ? colors.primaryForeground : colors.primary;
  return (
    <TextClassContext.Provider value={buttonTextVariants({ variant, size })}>
      <Pressable
        className={cn(
          isDisabled && "opacity-50",
          buttonVariants({ variant, size }),
          className,
        )}
        role="button"
        focusable={props.focusable ?? true}
        accessibilityLabel={props.accessibilityLabel ?? help?.label}
        accessibilityState={{
          ...accessibilityState,
          busy: loading ? true : accessibilityState?.busy,
          disabled: isDisabled ? true : accessibilityState?.disabled,
        }}
        {...props}
        disabled={isDisabled}
        onPress={loading ? undefined : press.onPress}
        onPressIn={press.onPressIn}
        onLongPress={press.onLongPress}
        onAccessibilityAction={press.onAccessibilityAction}
        accessibilityActions={press.accessibilityActions}
        accessibilityHint={press.accessibilityHint}
      >
        {loading ? (
          <ActivityIndicator size="small" color={spinnerColor} />
        ) : (
          children
        )}
      </Pressable>
    </TextClassContext.Provider>
  );
};

export type { ButtonProps };
export { Button, buttonTextVariants, buttonVariants };
