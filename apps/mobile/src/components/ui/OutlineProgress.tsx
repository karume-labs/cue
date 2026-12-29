import type React from "react";
import { useState } from "react";
import { Animated, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface OutlineProgressProps {
  /** Remaining time: 1 is a full outline, 0 is an empty one. */
  progress: Animated.Value;
  /** Corner radius of the shape the outline follows. */
  radius: number;
  color: string;
  trackColor?: string;
  trackOpacity?: number;
  strokeWidth?: number;
}

// The visible track stays on the same path as the moving stroke, so the
// progress reads as the border of the badge or toast itself.
const outlinePath = (
  width: number,
  height: number,
  radius: number,
  inset: number,
): string => {
  const w = Math.max(0, width - inset * 2);
  const h = Math.max(0, height - inset * 2);
  const r = Math.max(0, Math.min(radius - inset, w / 2, h / 2));
  const x = inset;
  const y = inset;
  const right = x + w;
  const bottom = y + h;
  const centre = x + w / 2;
  const corner = (endX: number, endY: number) =>
    r > 0 ? `A ${r} ${r} 0 0 1 ${endX} ${endY}` : `L ${endX} ${endY}`;
  return [
    `M ${centre} ${y}`,
    `L ${right - r} ${y}`,
    corner(right, y + r),
    `L ${right} ${bottom - r}`,
    corner(right - r, bottom),
    `L ${x + r} ${bottom}`,
    corner(x, bottom - r),
    `L ${x} ${y + r}`,
    corner(x + r, y),
    `L ${centre} ${y}`,
    "Z",
  ].join(" ");
};

const perimeterOf = (
  width: number,
  height: number,
  radius: number,
  inset: number,
): number => {
  const w = Math.max(0, width - inset * 2);
  const h = Math.max(0, height - inset * 2);
  const r = Math.max(0, Math.min(radius - inset, w / 2, h / 2));
  return 2 * (w + h) - 8 * r + 2 * Math.PI * r;
};

/** Draws a rounded-rectangle border that empties as the timer runs out. */
export const OutlineProgress: React.FC<OutlineProgressProps> = ({
  progress,
  radius,
  color,
  trackColor,
  trackOpacity = 0.3,
  strokeWidth = 1.5,
}: OutlineProgressProps) => {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const inset = strokeWidth / 2;
  const ready = size.width > 0 && size.height > 0;
  const path = ready ? outlinePath(size.width, size.height, radius, inset) : "";
  const perimeter = ready
    ? perimeterOf(size.width, size.height, radius, inset)
    : 0;

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setSize((prev) =>
          prev.width === width && prev.height === height
            ? prev
            : { width, height },
        );
      }}
    >
      {ready ? (
        <Svg width={size.width} height={size.height}>
          {trackColor ? (
            <Path
              d={path}
              fill="none"
              stroke={trackColor}
              strokeOpacity={trackOpacity}
              strokeWidth={strokeWidth}
            />
          ) : null}
          <AnimatedPath
            d={path}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${perimeter} ${perimeter}`}
            strokeDashoffset={progress.interpolate({
              inputRange: [0, 1],
              outputRange: [perimeter, 0],
            })}
          />
        </Svg>
      ) : null}
    </View>
  );
};
