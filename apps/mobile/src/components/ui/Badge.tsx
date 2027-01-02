import { Slot } from "@rn-primitives/slot";
import { cva, type VariantProps } from "class-variance-authority";
import type React from "react";
import {
  Platform,
  View,
  type ViewInstance,
  type ViewProps,
} from "react-native";
import { TextClassContext } from "@/components/ui/Text";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  cn(
    // No overflow-hidden: a badge is sized by its text, and momentping it hid the
    // last letters when the font was measured before it loaded.
    "border-border group shrink-0 flex-row items-center justify-center gap-1 rounded-xs border px-2 py-0.5",
    Platform.select({
      web: "focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/40 aria-invalid:border-destructive w-fit whitespace-nowrap transition-[color,box-shadow] focus-visible:ring-[3px] [&>svg]:pointer-events-none [&>svg]:size-3",
    }),
  ),
  {
    variants: {
      variant: {
        default: cn(
          "bg-primary border-transparent",
          Platform.select({ web: "[a&]:hover:bg-primary/90" }),
        ),
        secondary: cn(
          "bg-secondary border-transparent",
          Platform.select({ web: "[a&]:hover:bg-secondary/90" }),
        ),
        destructive: cn(
          "bg-primary/10 border-primary/20",
          Platform.select({ web: "[a&]:hover:bg-primary/20" }),
        ),
        outline: Platform.select({
          web: "[a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
        }),
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

const badgeTextVariants = cva("text-[13px] leading-[18px] font-medium", {
  variants: {
    variant: {
      default: "text-primary-foreground",
      secondary: "text-secondary-foreground",
      destructive: "text-primary",
      outline: "text-foreground",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

type BadgeProps = ViewProps &
  React.RefAttributes<ViewInstance> & {
    asChild?: boolean;
  } & VariantProps<typeof badgeVariants>;

const Badge: React.FC<BadgeProps> = ({
  className,
  variant,
  asChild,
  ...props
}) => {
  const Component = asChild ? Slot : View;
  return (
    <TextClassContext.Provider value={badgeTextVariants({ variant })}>
      <Component
        className={cn(badgeVariants({ variant }), className)}
        {...props}
      />
    </TextClassContext.Provider>
  );
};

export type { BadgeProps };
export { Badge, badgeTextVariants, badgeVariants };
