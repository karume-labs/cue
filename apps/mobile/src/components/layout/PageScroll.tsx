import type React from "react";
import type { ReactNode } from "react";
import { ScrollView, type ScrollViewProps } from "react-native";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";
import { cn } from "@/lib/utils";

interface PageScrollProps extends ScrollViewProps {
  children: ReactNode;
  topPadding?: number;
  bottomPadding?: number;
  /** Side space inside the content column. */
  sidePadding?: number;
  /** The content column never gets wider than this, so a tablet stays readable. */
  maxWidth?: number;
  /** True keeps the content at least as tall as the scroll box, for centred pages. */
  grow?: boolean;
}

// The scrolling page body, used by every screen that is a stack of blocks. It
// keeps one rule in one place: the content can be longer than the screen, so it
// scrolls, and it stays in a readable column when the screen is wide. A fixed
// button outside the scroll (onboarding's Next) is paid for with bottomPadding.
export const PageScroll: React.FC<PageScrollProps> = ({
  children,
  topPadding = 24,
  bottomPadding = 24,
  sidePadding = 20,
  maxWidth = MAX_CONTENT_WIDTH,
  grow = true,
  className,
  contentContainerStyle,
  ...rest
}) => {
  return (
    <ScrollView
      className={cn("flex-1", className)}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={[
        {
          width: "100%",
          maxWidth,
          alignSelf: "center",
          paddingTop: topPadding,
          paddingBottom: bottomPadding,
          paddingHorizontal: sidePadding,
        },
        grow && { flexGrow: 1 },
        contentContainerStyle,
      ]}
      {...rest}
    >
      {children}
    </ScrollView>
  );
};

export default PageScroll;
