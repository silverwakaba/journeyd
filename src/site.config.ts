/**
 * Site identity. This file belongs to the fork owner: edit it freely.
 *
 * Upstream (`journeyd`) never changes the values here, so merging upstream
 * updates will not touch your title, author, address or navigation.
 */
export const siteConfig = {
  /** Blog title, used in the header, metadata and RSS. */
  title: "Personal Journal",
  /** Short description, used for meta descriptions and RSS. */
  description:
    "A quiet place for personal notes, small observations, and the occasional longer thought.",
  /** Production URL (no trailing slash), used for RSS, sitemap, canonical and
   * social images. Overridden by the `SITE_URL` environment variable. */
  url: "https://example.com",
  /** Author name, used in metadata and JSON-LD. */
  author: "Your Name",
  /** BCP 47 language tag for the document. */
  lang: "en",
  /** Locale for date formatting. */
  locale: "en-US",
  /** Timezone used when rendering and parsing dates. */
  timezone: "Asia/Jakarta",

  /** Short welcome line on the home page. */
  introduction:
    "Welcome. This is a small journal: a few notes about ordinary days, things worth remembering, and thoughts that took a while to settle.",

  /** Header navigation. Add or remove links freely. */
  nav: [
    { label: "Journal", href: "/journal" },
    { label: "Tags", href: "/tags" },
    { label: "About", href: "/about" },
  ],

  /** Entries per Journal page, and how many recent entries the home page lists. */
  perPage: 5,

  /** Footer links. Leave empty to hide. */
  social: [{ label: "RSS", href: "/rss.xml" }],
} as const;
