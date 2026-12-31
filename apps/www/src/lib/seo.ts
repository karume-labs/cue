/**
 * Search and share copy plus the JSON-LD graph rendered into every page.
 *
 * These strings live here instead of `constants.ts` because they are
 * crawler-facing: changing the tagline in the UI must not silently rewrite the
 * title and description a search engine has indexed.
 */
import { SITE_NAME, SITE_URL } from "@/lib/constants";
import type { Faq } from "@/lib/faqs";
import { SOCIAL_LINKS } from "@/lib/socials";

export const SITE_TITLE = "Cue - Your shows and library, played on your phone";

export const SITE_DESCRIPTION =
  "Cue is an Android app for films, shows, moments and photos: search a title, stream or download it, and keep your library, history and moments on your phone. No account, no media server, nothing in the middle.";

export const SITE_KEYWORDS = [
  "Cue",
  "video player",
  "media player Android",
  "movie streaming app",
  "anime app",
  "torrent streaming",
  "offline player",
  "open source media player",
  "moments",
  "Android",
];

export const AUTHOR = "Daniel Karume";
export const LOCALE = "en_KE";
export const TWITTER_HANDLE = "@karume_lab";
export const OG_IMAGE_ALT =
  "Cue and Karume Labs logos on a black card with the Cue tagline";

export interface Breadcrumb {
  name: string;
  item: string;
}

const absolute = (path: string) => new URL(path, SITE_URL).toString();

const breadcrumbList = (breadcrumbs: Breadcrumb[]) => ({
  "@type": "BreadcrumbList",
  "@id": `${SITE_URL}/#breadcrumb`,
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
    ...breadcrumbs.map((breadcrumb, index) => ({
      "@type": "ListItem",
      position: index + 2,
      name: breadcrumb.name,
      item: absolute(breadcrumb.item),
    })),
  ],
});

export const buildStructuredData = ({
  breadcrumbs = [],
  faq = [],
}: {
  breadcrumbs?: Breadcrumb[];
  faq?: Faq[];
}) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: absolute("/logo.png"),
        width: 512,
        height: 512,
      },
      founder: { "@type": "Person", name: AUTHOR },
      sameAs: SOCIAL_LINKS.filter(({ href }) => href.startsWith("http")).map(
        ({ href }) => href,
      ),
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#app`,
      name: SITE_NAME,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Android",
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      inLanguage: "en",
      author: { "@id": `${SITE_URL}/#organization` },
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    breadcrumbList(breadcrumbs),
    ...(faq.length > 0
      ? [
          {
            "@type": "FAQPage",
            "@id": `${SITE_URL}/#faq`,
            mainEntity: faq.map((entry) => ({
              "@type": "Question",
              name: entry.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: entry.answer,
              },
            })),
          },
        ]
      : []),
  ],
});
