import * as Slot from "@rn-primitives/slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { Platform, Text as RNText, type Role } from "react-native";
import { interStyle } from "@/lib/typography";
import { cn } from "@/lib/utils";

// Type scale from the design system: display 32/38, title 22/28,
// headline 17/24, body 15/22, caption 13/18. Body is the default.
const textVariants = cva(
  cn(
    "text-foreground text-[15px] leading-[22px]",
    Platform.select({
      web: "select-text",
    }),
  ),
  {
    variants: {
      variant: {
        default: "",
        display: "text-[32px] leading-[38px] font-bold tracking-tight",
        title: "text-[22px] leading-[28px] font-semibold tracking-tight",
        headline: "text-[17px] leading-[24px] font-semibold",
        body: "text-[15px] leading-[22px]",
        caption: "text-[13px] leading-[18px] text-muted-foreground",
        h1: cn(
          "text-center text-[32px] leading-[38px] font-bold tracking-tight",
          Platform.select({ web: "scroll-m-20 text-balance" }),
        ),
        h2: cn(
          "border-border border-b pb-2 text-[22px] leading-[28px] font-semibold tracking-tight",
          Platform.select({ web: "scroll-m-20 first:mt-0" }),
        ),
        h3: cn(
          "text-[22px] leading-[28px] font-semibold tracking-tight",
          Platform.select({ web: "scroll-m-20" }),
        ),
        h4: cn(
          "text-[17px] leading-[24px] font-semibold tracking-tight",
          Platform.select({ web: "scroll-m-20" }),
        ),
        p: "mt-3 leading-7 sm:mt-6",
        blockquote: "mt-4 border-l-2 pl-3 italic sm:mt-6 sm:pl-6",
        code: cn(
          "bg-muted relative rounded px-1 py-0.5 font-mono text-[13px] leading-[18px] font-semibold",
        ),
        lead: "text-muted-foreground text-[17px] leading-[24px]",
        large: "text-[17px] leading-[24px] font-semibold",
        small: "text-[13px] leading-[18px] font-medium",
        muted: "text-muted-foreground text-[15px] leading-[22px]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

type TextVariantProps = VariantProps<typeof textVariants>;

type TextVariant = NonNullable<TextVariantProps["variant"]>;

const ROLE: Partial<Record<TextVariant, Role>> = {
  display: "heading",
  title: "heading",
  headline: "heading",
  h1: "heading",
  h2: "heading",
  h3: "heading",
  h4: "heading",
  blockquote: Platform.select({ web: "blockquote" as Role }),
  code: Platform.select({ web: "code" as Role }),
};

const ARIA_LEVEL: Partial<Record<TextVariant, string>> = {
  display: "1",
  title: "2",
  headline: "3",
  h1: "1",
  h2: "2",
  h3: "3",
  h4: "4",
};

const TextClassContext = React.createContext<string | undefined>(undefined);

const Text: React.FC<
  React.ComponentProps<typeof RNText> &
    TextVariantProps &
    React.RefAttributes<RNText> & {
      asChild?: boolean;
    }
> = ({ className, asChild = false, variant = "default", style, ...props }) => {
  const textClass = React.useContext(TextClassContext);
  const Component = asChild ? Slot.Text : RNText;
  const classes = cn(textVariants({ variant }), textClass, className);
  return (
    <Component
      className={classes}
      style={interStyle(classes, style)}
      role={variant ? ROLE[variant] : undefined}
      aria-level={variant ? ARIA_LEVEL[variant] : undefined}
      {...props}
    />
  );
};

export { Text, TextClassContext };
