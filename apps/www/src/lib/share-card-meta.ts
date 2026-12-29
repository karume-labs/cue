import { BRAND_TINT, node, textNode } from "@/lib/share-card-nodes";
import type { ShareMeta } from "@/lib/share-meta";
import { metaFacts } from "@/lib/share-meta";

export const shareCardMetaContent = (meta: ShareMeta): unknown[] => {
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

  return content;
};
