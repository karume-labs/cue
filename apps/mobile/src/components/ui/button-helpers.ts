import { cva, type VariantProps } from "class-variance-authority";
import { Platform, type Pressable } from "react-native";
import type { HelpContent } from "@/features/help/types";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  cn(
    "group shrink-0 flex-row items-center justify-center gap-2 rounded-md shadow-none",
    Platform.select({
      web: "focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/40 aria-invalid:border-destructive whitespace-nowrap transition-all outline-none focus-visible:ring-[3px] disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    }),
  ),
  {
    variants: {
      variant: {
        default: cn(
          "bg-primary active:bg-primary/90 shadow-sm shadow-black/5",
          Platform.select({ web: "hover:bg-primary/90" }),
        ),
        // Destructive actions use a dimmed primary tone, not red.
        destructive: cn(
          "bg-primary/20 active:bg-primary/30 shadow-sm shadow-black/5",
          Platform.select({
            web: "hover:bg-primary/30 focus-visible:ring-primary/40",
          }),
        ),
        outline: cn(
          "border-border bg-input/30 border active:bg-input/50 shadow-sm shadow-black/5",
          Platform.select({
            web: "hover:bg-input/50",
          }),
        ),
        secondary: cn(
          "bg-secondary active:bg-secondary/80 shadow-sm shadow-black/5",
          Platform.select({ web: "hover:bg-secondary/80" }),
        ),
        ghost: cn(
          "active:bg-accent/50",
          Platform.select({ web: "hover:bg-accent/50" }),
        ),
        link: "",
      },
      size: {
        // 48 minimum with radius 14, from the design system. A minimum, not a fixed
        // height: the label grows with the system font size and must not moment.
        default: cn(
          "min-h-12 px-5",
          Platform.select({ web: "has-[>svg]:px-4" }),
        ),
        sm: cn(
          "min-h-12 gap-2 px-4",
          Platform.select({ web: "has-[>svg]:px-3" }),
        ),
        lg: cn("min-h-12 px-6", Platform.select({ web: "has-[>svg]:px-4" })),
        icon: "min-h-12 w-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export type ButtonProps = React.ComponentProps<typeof Pressable> &
  React.RefAttributes<typeof Pressable> &
  VariantProps<typeof buttonVariants> & {
    /** Name and description shown on long press. */
    help?: HelpContent | null;
    /** Shows a spinner in place of the children and blocks presses. */
    loading?: boolean;
  };
