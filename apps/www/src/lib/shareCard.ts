import { ImageResponse } from "@vercel/og";
import type { ShareMeta } from "@/lib/shareMeta";
import { backdropUrl, metaFacts, posterUrl } from "@/lib/shareMeta";

// The 1200x630 preview card used by every shared link. The route that renders
// it decides where the metadata comes from: a short link reads TMDB on the
// server, while older card URLs still carry it in the `m` query parameter.

const WIDTH = 1200;
const HEIGHT = 630;
const LOGO_URL = "https://cue.karume.one/logo.png";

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

export const renderShareCard = (meta: ShareMeta | null): ImageResponse => {
  const poster = posterUrl(meta?.p, "w500");
  const backdrop = backdropUrl(meta?.b, "w1280");
  const children: unknown[] = [];

  if (backdrop) {
    children.push(
      node(
        "img",
        {
          position: "absolute",
          top: 0,
          left: 0,
          width: WIDTH,
          height: HEIGHT,
          objectFit: "cover",
          opacity: 0.45,
        },
        undefined,
        { src: backdrop, width: WIDTH, height: HEIGHT, alt: "" },
      ),
      node("div", {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(10, 10, 11, 0.78)",
      }),
    );
  }

  // Q logo: top-left corner.
  children.push(
    node(
      "img",
      { position: "absolute", top: 44, left: 48, borderRadius: 18 },
      undefined,
      {
        src: LOGO_URL,
        width: 76,
        height: 76,
        alt: "Cue",
      },
    ),
  );

  if (meta) {
    const facts = metaFacts(meta);
    const genres = meta.g
      ? meta.g
          .split(",")
          .map((genre) => genre.trim())
          .filter(Boolean)
          .slice(0, 4)
      : [];
    const titleSize = meta.n.length > 56 ? 48 : meta.n.length > 34 ? 58 : 70;
    const overview = meta.o
      ? meta.o.length > 170
        ? `${meta.o.slice(0, 169).trimEnd()}…`
        : meta.o
      : "";

    const left = node(
      "div",
      { display: "flex", flexDirection: "column", gap: 18 },
      [
        node(
          "div",
          {
            display: "flex",
            alignSelf: "flex-start",
            padding: "8px 18px",
            borderRadius: 999,
            border: "1px solid rgba(167, 139, 250, 0.55)",
            backgroundColor: "rgba(167, 139, 250, 0.16)",
          },
          textNode(meta.k === "tv" ? "TV SERIES" : "MOVIE", {
            color: "#a78bfa",
            fontSize: 22,
            letterSpacing: 2,
            fontWeight: 700,
          }),
        ),
        textNode(
          meta.n,
          {
            color: "#ffffff",
            fontSize: titleSize,
            fontWeight: 800,
            lineHeight: 1.06,
          },
          "div",
        ),
        facts
          ? textNode(facts, { color: "#e4e4e7", fontSize: 30 }, "div")
          : node("div", {}),
        genres.length > 0
          ? node(
              "div",
              { display: "flex", flexWrap: "wrap", gap: 10 },
              genres.map((genre) =>
                node(
                  "div",
                  {
                    display: "flex",
                    padding: "7px 14px",
                    borderRadius: 8,
                    border: "1px solid #2e2e34",
                    backgroundColor: "#1f1f23",
                  },
                  textNode(genre, { color: "#e4e4e7", fontSize: 22 }),
                ),
              ),
            )
          : node("div", {}),
        overview
          ? textNode(
              overview,
              {
                color: "#a1a1aa",
                fontSize: 24,
                lineHeight: 1.38,
                marginTop: 4,
              },
              "div",
            )
          : node("div", {}),
      ],
    );

    const contentChildren: unknown[] = [left];
    if (poster) {
      contentChildren.push(
        node(
          "img",
          {
            width: 200,
            height: 300,
            borderRadius: 14,
            border: "1px solid rgba(255, 255, 255, 0.16)",
            objectFit: "cover",
          },
          undefined,
          { src: poster, width: 200, height: 300, alt: "" },
        ),
      );
    }

    children.push(
      node(
        "div",
        {
          position: "absolute",
          top: 156,
          left: 56,
          right: 56,
          bottom: 44,
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          gap: 40,
        },
        contentChildren,
      ),
    );
  } else {
    children.push(
      node(
        "div",
        {
          position: "absolute",
          top: 156,
          left: 56,
          right: 56,
          bottom: 64,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 18,
        },
        [
          textNode(
            "Cue",
            { color: "#ffffff", fontSize: 96, fontWeight: 800 },
            "div",
          ),
          textNode(
            "Your shows. Your sources. Your phone.",
            { color: "#a78bfa", fontSize: 36 },
            "div",
          ),
          textNode("cue.karume.one", { color: "#a1a1aa", fontSize: 26 }, "div"),
        ],
      ),
    );
  }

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
