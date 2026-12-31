import { ImageResponse } from "@vercel/og";
import { shareCardMetaContent } from "@/lib/share-card-meta";
import {
  ART_HEIGHT,
  BRAND_TINT,
  blurredBackdrop,
  brandBanner,
  dimOverlay,
  HEIGHT,
  node,
  POSTER_WIDTH,
  textNode,
  WIDTH,
} from "@/lib/share-card-nodes";
import type { ShareMeta } from "@/lib/share-meta";
import { backdropUrl, posterUrl } from "@/lib/share-meta";

export const renderShareCard = (meta: ShareMeta | null): ImageResponse => {
  const poster = posterUrl(meta?.p, "w780");
  const backdrop = backdropUrl(meta?.b, "w1280");
  const children: unknown[] = [];

  if (poster || backdrop) {
    children.push(blurredBackdrop(poster || backdrop), dimOverlay());
  }

  if (meta) {
    if (poster) {
      children.push(
        node(
          "img",
          {
            position: "absolute",
            top: 0,
            left: 0,
            width: POSTER_WIDTH,
            height: ART_HEIGHT,
            objectFit: "cover",
            borderRight: "1px solid rgba(255, 255, 255, 0.14)",
          },
          undefined,
          { src: poster, width: POSTER_WIDTH, height: ART_HEIGHT, alt: "" },
        ),
      );
    }

    const content = shareCardMetaContent(meta);

    const left = poster ? POSTER_WIDTH : 0;
    children.push(
      node(
        "div",
        {
          position: "absolute",
          top: 0,
          left,
          right: 0,
          height: ART_HEIGHT,
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
        },
        [
          node(
            "div",
            {
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 12,
              width: WIDTH - left - (poster ? 94 : 144),
            },
            content,
          ),
        ],
      ),
    );
  } else {
    children.push(
      node(
        "div",
        {
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: ART_HEIGHT,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 16,
        },
        [
          textNode(
            "Cue",
            {
              color: "#ffffff",
              fontSize: 108,
              fontWeight: 800,
              lineHeight: 1,
            },
            "div",
          ),
          textNode(
            "Your shows. Your library. Your phone.",
            { color: BRAND_TINT, fontSize: 36 },
            "div",
          ),
          textNode(
            "Open in Cue to watch shared movies, shows and moments.",
            { color: "#a1a1aa", fontSize: 24 },
            "div",
          ),
        ],
      ),
    );
  }

  children.push(brandBanner());

  const card = node(
    "div",
    {
      position: "relative",
      display: "flex",
      width: WIDTH,
      height: HEIGHT,
      backgroundColor: "#0a0a0b",
      color: "#ffffff",
      overflow: "hidden",
    },
    children,
  );

  return new ImageResponse(card as never, {
    width: WIDTH,
    height: HEIGHT,
    headers: {
      "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=86400",
    },
  });
};
