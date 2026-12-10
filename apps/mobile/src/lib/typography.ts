import type { StyleProp, TextStyle } from "react-native";

// Inter is the design system font. expo-font registers one family per weight,
// so the weight classes in a className pick the file to use.
export const INTER = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
  extrabold: "Inter_800ExtraBold",
} as const;

/** The Inter family for a weight token found in a className, or undefined. */
export const interFamilyFor = (className: string | undefined): string => {
  if (!className) return INTER.regular;
  if (/\bfont-(black|extrabold)\b/.test(className)) return INTER.extrabold;
  if (/\bfont-bold\b/.test(className)) return INTER.bold;
  if (/\bfont-semibold\b/.test(className)) return INTER.semibold;
  if (/\bfont-medium\b/.test(className)) return INTER.medium;
  return INTER.regular;
};

/**
 * The style that puts text on Inter. The chosen family already carries the
 * weight, so fontWeight is reset: Android does not make a second pick.
 */
export const interStyle = (
  className: string | undefined,
  style?: StyleProp<TextStyle>,
): StyleProp<TextStyle> => [
  { fontFamily: interFamilyFor(className), fontWeight: "400" },
  style,
];

// Type scale from the design system (docs/design-system/DesignSystem.dc.html).
export const TYPE_SCALE = {
  display: { fontSize: 32, lineHeight: 38 },
  title: { fontSize: 22, lineHeight: 28 },
  headline: { fontSize: 17, lineHeight: 24 },
  body: { fontSize: 15, lineHeight: 22 },
  caption: { fontSize: 13, lineHeight: 18 },
} as const;
