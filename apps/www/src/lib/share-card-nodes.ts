import cueLogo from "@/assets/share/cue.png?inline";
import karumeLogo from "@/assets/share/karume-labs.png?inline";

export const WIDTH = 1200;
export const HEIGHT = 630;
export const BANNER_HEIGHT = 96;
export const ART_HEIGHT = HEIGHT - BANNER_HEIGHT;
export const POSTER_WIDTH = Math.round((ART_HEIGHT * 2) / 3);
export const SITE_LABEL = "https://cue.karume.one";
export const BRAND_TINT = "#a78bfa";

export type Node = {
  type: string;
  props: Record<string, unknown>;
};

export const node = (
  type: string,
  style: Record<string, unknown>,
  children?: unknown,
  extra: Record<string, unknown> = {},
): Node => ({
  type,
  props: {
    ...extra,
    ...(children === undefined ? {} : { children }),
    ...(Object.keys(style).length > 0 ? { style } : {}),
  },
});

export const textNode = (
  value: string,
  style: Record<string, unknown>,
  tag = "span",
): Node => node(tag, style, value);

// Bottom strip shared by every card: Cue on the left, Karume Labs on the
// right, the site address in the middle, like the moment watermark.
export const brandBanner = (): Node =>
  node(
    "div",
    {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: BANNER_HEIGHT,
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "0 44px",
      backgroundColor: "#0a0a0b",
      borderTop: "1px solid rgba(255, 255, 255, 0.12)",
    },
    [
      node("div", { display: "flex", alignItems: "center", gap: 14 }, [
        node("img", { width: 40, height: 40 }, undefined, {
          src: cueLogo,
          width: 40,
          height: 40,
          alt: "Cue",
        }),
        textNode("Cue", { color: "#ffffff", fontSize: 30, fontWeight: 800 }),
      ]),
      textNode(SITE_LABEL, { color: "#a1a1aa", fontSize: 22 }),
      node("div", { display: "flex", alignItems: "center", gap: 14 }, [
        textNode("Karume Labs", {
          color: BRAND_TINT,
          fontSize: 24,
          fontWeight: 600,
        }),
        node("img", { width: 44, height: 42 }, undefined, {
          src: karumeLogo,
          width: 44,
          height: 42,
          alt: "Karume Labs",
        }),
      ]),
    ],
  );

// A blurred, oversized copy of the poster fills the whole card behind the
// sharp art. The extra size keeps the blur from fading out at the edges.
export const blurredBackdrop = (src: string): Node =>
  node(
    "img",
    {
      position: "absolute",
      top: -80,
      left: -80,
      width: WIDTH + 160,
      height: HEIGHT + 160,
      objectFit: "cover",
      filter: "blur(52px)",
      opacity: 0.9,
    },
    undefined,
    {
      src,
      width: WIDTH + 160,
      height: HEIGHT + 160,
      alt: "",
    },
  );

export const dimOverlay = (): Node =>
  node("div", {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(10, 10, 11, 0.78)",
  });
