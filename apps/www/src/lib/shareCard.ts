import { ImageResponse } from "@vercel/og";
import cueLogo from "@/assets/share/cue.png?inline";
import karumeLogo from "@/assets/share/karume-labs.png?inline";
import type { ShareMeta } from "@/lib/shareMeta";
import { backdropUrl, metaFacts, posterUrl } from "@/lib/shareMeta";

// The 1200x630 preview card used by every shared link. The route that renders
// it decides where the metadata comes from: a short link reads TMDB on the
// server, while older card URLs still carry it in the `m` query parameter.
//
// The card follows the saved-clip watermark: the show poster is the main art
// with a blurred copy of it behind, and a bottom banner carries the Cue and
// Karume Labs marks with the site address. A link without TMDB art falls back
// to a brand card with the same banner.

const WIDTH = 1200;
const HEIGHT = 630;
const BANNER_HEIGHT = 96;
const ART_HEIGHT = HEIGHT - BANNER_HEIGHT;
const POSTER_WIDTH = Math.round((ART_HEIGHT * 2) / 3);
const SITE_LABEL = "https://cue.karume.one";
const BRAND_TINT = "#a78bfa";

type Node = {
  type: string;
  props: Record<string, unknown>;
};

const node = (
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

const textNode = (
  value: string,
  style: Record<string, unknown>,
  tag = "span",
): Node => node(tag, style, value);

// Bottom strip shared by every card: Cue on the left, Karume Labs on the
// right, the site address in the middle, like the clip watermark.
const brandBanner = (): Node =>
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
const blurredBackdrop = (src: string): Node =>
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

const dimOverlay = (): Node =>
  node("div", {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(10, 10, 11, 0.78)",
  });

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

    const facts = metaFacts(meta);
    const genres = meta.g
      ? meta.g
          .split(",")
          .map((genre) => genre.trim())
          .filter(Boolean)
          .slice(0, 4)
      : [];
    const title =
      meta.n.length > 90 ? `${meta.n.slice(0, 89).trimEnd()}…` : meta.n;
    const titleSize = title.length > 60 ? 38 : title.length > 40 ? 46 : 56;
    const overview = meta.o
      ? meta.o.length > 160
        ? `${meta.o.slice(0, 159).trimEnd()}…`
        : meta.o
      : "";

    const content: unknown[] = [
      node(
        "div",
        {
          display: "flex",
          alignSelf: "flex-start",
          padding: "6px 16px",
          borderRadius: 999,
          border: "1px solid rgba(167, 139, 250, 0.55)",
          backgroundColor: "rgba(167, 139, 250, 0.16)",
        },
        textNode(meta.k === "tv" ? "TV SERIES" : "MOVIE", {
          color: BRAND_TINT,
          fontSize: 20,
          letterSpacing: 2,
          fontWeight: 700,
        }),
      ),
      textNode(
        title,
        {
          color: "#ffffff",
          fontSize: titleSize,
          fontWeight: 800,
          lineHeight: 1.06,
        },
        "div",
      ),
    ];
    if (facts) {
      content.push(textNode(facts, { color: "#e4e4e7", fontSize: 28 }, "div"));
    }
    if (genres.length > 0) {
      content.push(
        node(
          "div",
          { display: "flex", flexWrap: "wrap", gap: 8 },
          genres.map((genre) =>
            node(
              "div",
              {
                display: "flex",
                padding: "5px 12px",
                borderRadius: 8,
                border: "1px solid #2e2e34",
                backgroundColor: "#1f1f23",
              },
              textNode(genre, { color: "#e4e4e7", fontSize: 21 }),
            ),
          ),
        ),
      );
    }
    if (overview) {
      content.push(
        textNode(
          overview,
          {
            color: "#a1a1aa",
            fontSize: 23,
            lineHeight: 1.38,
            marginTop: 2,
          },
          "div",
        ),
      );
    }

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
            "Open in Cue to watch shared movies, shows and clips.",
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
