import { type ComponentProps, useState } from "react";
import {
  type LayoutChangeEvent,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "@/components/ui/Text";

interface ExpandableTextProps
  extends Omit<ComponentProps<typeof Text>, "children" | "numberOfLines"> {
  children: string;
  /** Lines shown before the reader taps Read more. */
  collapsedLines?: number;
  /** Class for the Read more / Show less button. */
  toggleClassName?: string;
  /** Extra classes for the toggle label. */
  toggleTextClassName?: string;
  moreAccessibilityLabel?: string;
  lessAccessibilityLabel?: string;
}

// Text cut to a few lines, with a Read more / Show less button. The button
// shows only when lines are really hidden: an invisible copy of the full
// text gives its height, and the visible copy gives the cut height. A
// character count alone called text "long" that already fit in the cut, so
// the button showed and did nothing when tapped.
const ExpandableText = ({
  children,
  collapsedLines = 4,
  toggleClassName,
  toggleTextClassName = "text-primary font-semibold",
  moreAccessibilityLabel = "Read more",
  lessAccessibilityLabel = "Show less",
  ...textProps
}: ExpandableTextProps) => {
  const [expanded, setExpanded] = useState(false);
  const [cutHeight, setCutHeight] = useState(0);
  const [fullHeight, setFullHeight] = useState(0);

  // While expanded the visible text is the full text, so only the cut height
  // is recorded when the text is not expanded.
  const onCutLayout = (event: LayoutChangeEvent) => {
    if (expanded) return;
    const { height } = event.nativeEvent.layout;
    setCutHeight((prev) => (Math.abs(prev - height) > 0.5 ? height : prev));
  };
  const onFullLayout = (event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    setFullHeight((prev) => (Math.abs(prev - height) > 0.5 ? height : prev));
  };

  const hasHiddenLines = fullHeight > cutHeight + 0.5;

  return (
    <View>
      <Text
        {...textProps}
        numberOfLines={expanded ? 0 : collapsedLines}
        onLayout={onCutLayout}
      >
        {children}
      </Text>
      {/* Invisible copy of the full text: only its height is used. */}
      <Text
        {...textProps}
        onLayout={onFullLayout}
        style={[textProps.style, styles.measure]}
        aria-hidden
        importantForAccessibility="no-hide-descendants"
      >
        {children}
      </Text>
      {hasHiddenLines && (
        <TouchableOpacity
          onPress={() => setExpanded((prev) => !prev)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={
            expanded ? lessAccessibilityLabel : moreAccessibilityLabel
          }
          className={toggleClassName}
        >
          <Text variant="caption" className={toggleTextClassName}>
            {expanded ? "Show less" : "Read more"}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  measure: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    opacity: 0,
    pointerEvents: "none",
  },
});

export { ExpandableText };
