import { TextClassContext } from '@/components/ui/text';
import { useHelpPress } from '@/features/help';
import type { HelpContent } from '@/features/help';
import { useThemeColors } from '@/lib/useThemeColors';
import { cn } from '@/lib/utils';
import { cva, type VariantProps } from 'class-variance-authority';
import { ActivityIndicator, Platform, Pressable } from 'react-native';

// NOTE: group-* is not supported yet by Uniwind

const buttonVariants = cva(
  cn(
    'group shrink-0 flex-row items-center justify-center gap-2 rounded-md shadow-none',
    Platform.select({
      web: "focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/40 aria-invalid:border-destructive whitespace-nowrap transition-all outline-none focus-visible:ring-[3px] disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    })
  ),
  {
    variants: {
      variant: {
        default: cn(
          'bg-primary active:bg-primary/90 shadow-sm shadow-black/5',
          Platform.select({ web: 'hover:bg-primary/90' })
        ),
        destructive: cn(
          'bg-destructive/60 active:bg-destructive/90 shadow-sm shadow-black/5',
          Platform.select({
            web: 'hover:bg-destructive/90 focus-visible:ring-destructive/40',
          })
        ),
        outline: cn(
          'border-border bg-input/30 border active:bg-input/50 shadow-sm shadow-black/5',
          Platform.select({
            web: 'hover:bg-input/50',
          })
        ),
        secondary: cn(
          'bg-secondary active:bg-secondary/80 shadow-sm shadow-black/5',
          Platform.select({ web: 'hover:bg-secondary/80' })
        ),
        ghost: cn(
          'active:bg-accent/50',
          Platform.select({ web: 'hover:bg-accent/50' })
        ),
        link: '',
      },
      size: {
        // 48 minimum with radius 14, from the design system. A minimum, not a fixed
        // height: the label grows with the system font size and must not clip.
        default: cn('min-h-12 px-5', Platform.select({ web: 'has-[>svg]:px-4' })),
        sm: cn('min-h-12 gap-2 px-4', Platform.select({ web: 'has-[>svg]:px-3' })),
        lg: cn('min-h-12 px-6', Platform.select({ web: 'has-[>svg]:px-4' })),
        icon: 'min-h-12 w-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

const buttonTextVariants = cva(
  cn(
    'text-foreground text-[15px] leading-[22px] font-semibold',
    Platform.select({ web: 'pointer-events-none transition-colors' })
  ),
  {
    variants: {
      variant: {
        default: 'text-primary-foreground',
        destructive: 'text-white',
        outline: cn(
          'group-active:text-accent-foreground',
          Platform.select({ web: 'group-hover:text-accent-foreground' })
        ),
        secondary: 'text-secondary-foreground',
        ghost: 'group-active:text-accent-foreground',
        link: cn(
          'text-primary group-active:underline',
          Platform.select({ web: 'underline-offset-4 group-hover:underline hover:underline' })
        ),
      },
      size: {
        default: '',
        sm: '',
        lg: '',
        icon: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

type ButtonProps = React.ComponentProps<typeof Pressable> &
  React.RefAttributes<typeof Pressable> &
  VariantProps<typeof buttonVariants> & {
    /** Name and description shown on long press. */
    help?: HelpContent | null;
    /** Shows a spinner in place of the children and blocks presses. */
    loading?: boolean;
  };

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
    variant === 'default'
      ? colors.primaryForeground
      : variant === 'destructive'
        ? '#FFFFFF'
        : colors.primary;
  return (
    <TextClassContext.Provider value={buttonTextVariants({ variant, size })}>
      <Pressable
        className={cn(isDisabled && 'opacity-50', buttonVariants({ variant, size }), className)}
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
}

export { Button, buttonTextVariants, buttonVariants };
export type { ButtonProps };
