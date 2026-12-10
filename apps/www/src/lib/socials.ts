/**
 * Social links, the same person behind the app and the site. The email uses a
 * plus-tag so replies stay attributable to Cue.
 */
export const EMAIL_LINK = {
  label: "Email",
  href: "mailto:karume.dev+cue@gmail.com",
} as const;

export const SOCIAL_LINKS = [
  { label: "X (Twitter)", href: "https://x.com/karume_lab" },
  { label: "Instagram", href: "https://www.instagram.com/karume_lab/" },
  { label: "TikTok", href: "https://www.tiktok.com/@karumelab" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/daniel-karume/" },
  EMAIL_LINK,
] as const;
