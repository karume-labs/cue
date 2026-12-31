import { SITE_NAME, SITE_URL } from "@/lib/constants";
import { LOCALE, OG_IMAGE_ALT, TWITTER_HANDLE } from "@/lib/seo";
import {
  metaDescription,
  metaTitle,
  SHARE_CARD_VERSION,
  type ShareMeta,
} from "@/lib/share-meta";

export interface MomentPageInfo {
  title: string;
  note?: string;
  start?: number;
  end?: number;
}

export interface OpenLinkShareMeta {
  title: string;
  description: string;
  imageAlt?: string;
  ogType: string;
}

export interface ShareTag {
  property?: string;
  name?: string;
  content: string;
}

export const openLinkShareMeta = ({
  meta = null,
  moment = null,
  valid,
  fallbackTitle,
  fallbackNote,
  imageAlt,
}: {
  meta?: ShareMeta | null;
  moment?: MomentPageInfo | null;
  valid: boolean;
  fallbackTitle?: string;
  fallbackNote?: string;
  imageAlt?: string;
}): OpenLinkShareMeta => {
  const momentNote = moment?.note?.trim() || undefined;
  const momentTitle = moment?.title?.trim() || undefined;
  const title = meta
    ? metaTitle(meta)
    : momentTitle || (valid ? fallbackTitle || "Open in Cue" : "Open in Cue");
  const description = meta
    ? metaDescription(meta, momentNote)
    : momentNote ||
      fallbackNote ||
      (moment
        ? "A moment shared from Cue. Open the link to watch it in the app."
        : "Open a shared movie, show or episode in the Cue app.");
  const alt = imageAlt ?? (meta ? `${metaTitle(meta)} on Cue` : undefined);
  const ogType = meta
    ? meta.k === "tv"
      ? "video.tv_show"
      : "video.movie"
    : "website";
  return { title, description, imageAlt: alt, ogType };
};

export const buildShareTags = ({
  title,
  description,
  canonical,
  image,
  imageAlt,
  ogType = "website",
  site = SITE_URL,
}: {
  title: string;
  description: string;
  canonical: URL;
  image?: string;
  imageAlt?: string;
  ogType?: string;
  site?: URL | string;
}): ShareTag[] => {
  const ogImage = image
    ? new URL(image, site)
    : new URL(`og.png?v=${SHARE_CARD_VERSION}`, site);
  const twitterImage = image
    ? ogImage
    : new URL(`twitter.png?v=${SHARE_CARD_VERSION}`, site);
  const alt = imageAlt ?? OG_IMAGE_ALT;
  return [
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: ogType },
    { property: "og:url", content: canonical.toString() },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: LOCALE },
    { property: "og:image", content: ogImage.toString() },
    { property: "og:image:type", content: "image/png" },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: alt },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:site", content: TWITTER_HANDLE },
    { name: "twitter:creator", content: TWITTER_HANDLE },
    { name: "twitter:image", content: twitterImage.toString() },
    { name: "twitter:image:type", content: "image/png" },
    { name: "twitter:image:width", content: "1200" },
    { name: "twitter:image:height", content: "630" },
    { name: "twitter:image:alt", content: alt },
  ];
};
