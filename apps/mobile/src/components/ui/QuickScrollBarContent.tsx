import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import type { useQuickScrollBarState } from "@/components/ui/use-quick-scroll-bar-state-2";
import {
  BAR_RIGHT,
  BAR_WIDTH,
  BOX_WIDTH,
  RAIL_WIDTH,
  THUMB_HEIGHT,
  TRACK_PAD,
} from "@/components/ui/use-quick-scroll-bar-state-2";
import { quickScrollThumbTop } from "@/lib/quick-scroll";

interface QuickScrollBarContentProps {
  state: ReturnType<typeof useQuickScrollBarState>;
}

export const QuickScrollBarContent = ({
  state,
}: QuickScrollBarContentProps) => {
  const {
    bottomInset,
    count,
    dragIndex,
    dragging,
    handleLayout,
    labelRef,
    onScrub,
    railHeight,
    railRef,
    responder,
    rightOffset,
    setDragIndex,
    topInset,
  } = state;
  const thumbHeight = Math.min(
    THUMB_HEIGHT,
    Math.max(24, railHeight - TRACK_PAD * 2),
  );
  const activeIndex = Math.min(dragIndex ?? 0, count - 1);
  const thumbTop = quickScrollThumbTop(
    activeIndex,
    count,
    railHeight,
    thumbHeight,
    TRACK_PAD,
  );
  const bubbleTop = Math.min(
    Math.max(thumbTop + thumbHeight / 2 - 16, 4),
    Math.max(4, railHeight - 36),
  );
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        right: rightOffset,
        top: topInset,
        bottom: bottomInset,
        width: BOX_WIDTH,
        zIndex: 60,
        elevation: 60,
      }}
    >
      <View
        ref={railRef}
        {...responder.panHandlers}
        onLayout={handleLayout}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Quick scroll episodes"
        accessibilityValue={{
          min: 0,
          max: Math.max(0, count - 1),
          now: activeIndex,
        }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(event) => {
          const step = event.nativeEvent.actionName === "increment" ? 1 : -1;
          const next = Math.min(count - 1, Math.max(0, activeIndex + step));
          setDragIndex(next);
          onScrub(next, "end");
        }}
        className="absolute right-0 top-0 bottom-0"
        style={{ width: RAIL_WIDTH }}
      >
        <View
          pointerEvents="none"
          className="absolute rounded-full bg-border/80"
          style={{
            width: BAR_WIDTH,
            right: BAR_RIGHT,
            top: TRACK_PAD,
            bottom: TRACK_PAD,
          }}
        />
        {/* The thumb shows only while dragging, so it never sits at the top
            when the list was scrolled some other way. */}
        {dragging && dragIndex != null && (
          <View
            pointerEvents="none"
            className="absolute rounded-full bg-primary"
            style={{
              width: BAR_WIDTH,
              right: BAR_RIGHT,
              height: thumbHeight,
              top: thumbTop,
            }}
          />
        )}
      </View>
      {dragging && dragIndex != null && (
        <View
          pointerEvents="none"
          className="absolute rounded-md border border-primary/40 bg-popover px-2.5 py-1"
          style={{ right: RAIL_WIDTH + 2, top: bubbleTop }}
        >
          <Text className="text-primary text-[13px] leading-[18px] font-bold">
            {labelRef.current(dragIndex)}
          </Text>
        </View>
      )}
    </View>
  );
};
