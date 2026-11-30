/**
 * System configuration, in the Inkline shape.
 *
 * Site identity (title, author, address, navigation) lives in
 * `src/site.config.ts`, which belongs to the fork owner. This file holds the
 * feature switches and is maintained upstream, so a fork merges it freely.
 */

import { siteConfig } from "./site.config";

export const SITE = {
  ...siteConfig,

  /** Turn features on or off. */
  features: {
    search: true, // needs `npm run build` once; search runs on the built site
    readingMode: true, // text size, width and typeface controls on entries
    toc: true, // table of contents on entries
    ogImages: true, // a social preview image per entry, at build time
  },
} as const;
