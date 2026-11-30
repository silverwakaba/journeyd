import { getCollection, type CollectionEntry } from "astro:content";

import { SITE } from "../config";

export type Post = CollectionEntry<"journal">;
export type JournalEntry = Post;

/**
 * ---------------------------------------------------------------------------
 * Dates
 * ---------------------------------------------------------------------------
 *
 * Frontmatter dates are normalized to a stable anchor so the calendar day never
 * shifts between build environments:
 *
 * - A date without a time (YAML `2026-11-20` becomes a UTC-midnight `Date`, and
 *   Pages CMS writes plain `2026-11-20` strings) is anchored to 12:00 UTC of that
 *   same calendar day. Noon UTC stays on the same calendar date for any timezone
 *   between UTC-11 and UTC+11, so formatting in `Asia/Jakarta` (or UTC) yields
 *   the day the author wrote.
 * - A date that carries an explicit time is kept as the actual timestamp.
 */
const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_PREFIX_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](.*))?$/;

function anchorNoonUtc(year: number, month: number, day: number): Date | null {
  const candidate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0, 0));
  // Reject impossible dates such as 2026-02-31.
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() !== month - 1 ||
    candidate.getUTCDate() !== day
  ) {
    return null;
  }
  return candidate;
}

export function parseFrontmatterDate(value: Date | string): Date | null {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    const isMidnightUtc =
      value.getUTCHours() === 0 &&
      value.getUTCMinutes() === 0 &&
      value.getUTCSeconds() === 0 &&
      value.getUTCMilliseconds() === 0;
    if (isMidnightUtc) {
      return anchorNoonUtc(
        value.getUTCFullYear(),
        value.getUTCMonth() + 1,
        value.getUTCDate(),
      );
    }
    return value;
  }

  const trimmed = value.trim();
  if (!trimmed) return null;

  const dateOnly = DATE_ONLY_PATTERN.exec(trimmed);
  if (dateOnly) {
    return anchorNoonUtc(
      Number(dateOnly[1]),
      Number(dateOnly[2]),
      Number(dateOnly[3]),
    );
  }

  const prefixed = DATE_PREFIX_PATTERN.exec(trimmed);
  if (prefixed && prefixed[4] && /[0-9]/.test(prefixed[4])) {
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  if (prefixed) {
    return anchorNoonUtc(
      Number(prefixed[1]),
      Number(prefixed[2]),
      Number(prefixed[3]),
    );
  }

  const fallback = new Date(trimmed);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

const longDate = new Intl.DateTimeFormat(SITE.locale, {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: SITE.timezone,
});

const shortDate = new Intl.DateTimeFormat(SITE.locale, {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: SITE.timezone,
});

const monthlyDate = new Intl.DateTimeFormat(SITE.locale, {
  month: "long",
  timeZone: SITE.timezone,
});

const isoDate = new Intl.DateTimeFormat(SITE.locale, {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: SITE.timezone,
});

/** e.g. `November 20, 2026` */
export function formatDate(date: Date): string {
  return longDate.format(date);
}

/** e.g. `Nov 20, 2026` */
export function formatShort(date: Date): string {
  return shortDate.format(date);
}

/** e.g. `November` — the month name only, no year. */
export function formatMonth(date: Date): string {
  return monthlyDate.format(date);
}

/** Machine-readable `YYYY-MM-DD` in the configured timezone. */
export function toIsoDate(date: Date): string {
  const parts = isoDate.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Year and zero-based month as rendered in the configured timezone. */
export function toYearMonth(date: Date): { year: number; month: number } {
  const value = toIsoDate(date);
  return {
    year: Number(value.slice(0, 4)),
    month: Number(value.slice(5, 7)) - 1,
  };
}

/**
 * ---------------------------------------------------------------------------
 * Entries
 * ---------------------------------------------------------------------------
 */

/**
 * Drafts are unpublished. Every public query funnels through this predicate, so a
 * draft can never leak into pages, tag pages, the RSS feed, the sitemap or the
 * Pagefind index.
 */
export function isPublished({ data }: Post): boolean {
  return data.draft !== true;
}

/** All published entries, newest first. */
export async function getEntries(): Promise<Post[]> {
  const posts = await getCollection("journal", isPublished);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** Alias kept for readability in pages. */
export const getPosts = getEntries;

export async function getEntryBySlug(slug: string): Promise<Post | undefined> {
  const posts = await getEntries();
  return posts.find((post) => post.id === slug);
}

export interface Neighbors {
  newer?: Post;
  older?: Post;
}

/** Newer/older neighbours across published entries only. */
export async function getNeighbors(slug: string): Promise<Neighbors> {
  const posts = await getEntries();
  const index = posts.findIndex((post) => post.id === slug);
  if (index === -1) return {};
  return { newer: posts[index - 1], older: posts[index + 1] };
}

export function slugify(tag: string): string {
  return tag
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

export interface TagSummary {
  /** Display label, taken from the newest entry that used the tag. */
  tag: string;
  /** URL-safe slug; case variants collapse into one page. */
  slug: string;
  count: number;
  posts: Post[];
}

/** Tags used by published entries, most used first. */
export function tagCounts(posts: Post[]): TagSummary[] {
  const map = new Map<string, TagSummary>();

  for (const post of posts) {
    for (const rawTag of post.data.tags) {
      const tag = rawTag.trim();
      if (!tag) continue;
      const slug = slugify(tag);
      if (!slug) continue;

      const existing = map.get(slug);
      if (existing) {
        existing.count += 1;
        existing.posts.push(post);
      } else {
        map.set(slug, { tag, slug, count: 1, posts: [post] });
      }
    }
  }

  return [...map.values()].sort(
    (a, b) => b.count - a.count || a.tag.localeCompare(b.tag, SITE.locale),
  );
}

export async function getAllTags(): Promise<TagSummary[]> {
  return tagCounts(await getEntries());
}

const WORDS_PER_MINUTE = 225;

/** Estimated reading time in whole minutes (at least 1) from the raw body. */
export function readingTime(body = ""): number {
  const words = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/[#>*_`~|-]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

/** Description for listings, falling back to the body's first paragraph. */
export function getExcerpt(post: Post, maxLength = 300): string {
  const description = post.data.description?.trim();
  if (description) return description;

  const firstParagraph =
    (post.body ?? "")
      .split(/\n\s*\n/)
      .map((block) => block.trim())
      .find(
        (block) => block && !block.startsWith("#") && !block.startsWith("!"),
      ) ?? "";

  const plain = firstParagraph
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength).trimEnd()}…`;
}

/**
 * ---------------------------------------------------------------------------
 * Grouping and pagination
 * ---------------------------------------------------------------------------
 */

export interface MonthGroup {
  /** e.g. `November` — no year, since the year is its own heading. */
  label: string;
  /** 1-12 */
  month: number;
  posts: Post[];
}

export interface YearGroup {
  year: number;
  count: number;
  months: MonthGroup[];
}

/**
 * Group the given entries by year, then by month, newest first. Takes the list
 * as an argument so a single page can group only the entries it renders.
 */
export function groupByYearMonth(posts: Post[]): YearGroup[] {
  const years = new Map<number, Map<number, Post[]>>();

  for (const post of posts) {
    const { year, month } = toYearMonth(post.data.date);
    const months = years.get(year) ?? new Map<number, Post[]>();
    const bucket = months.get(month) ?? [];
    bucket.push(post);
    months.set(month, bucket);
    years.set(year, months);
  }

  return [...years.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, months]) => {
      const monthGroups = [...months.entries()]
        .sort((a, b) => b[0] - a[0])
        .map(([month, monthPosts]) => ({
          label: formatMonth(monthPosts[0]!.data.date),
          month: month + 1,
          posts: monthPosts,
        }));
      return {
        year,
        count: monthGroups.reduce((total, group) => total + group.posts.length, 0),
        months: monthGroups,
      };
    });
}

export interface Page<T> {
  items: T[];
  /** 1-based page number, clamped to the available range. */
  page: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
  total: number;
}

/** Slice one page out of a list, clamped so out-of-range pages are safe. */
export function paginate<T>(items: T[], page = 1, perPage = 5): Page<T> {
  const totalPages = Math.max(1, Math.ceil(items.length / perPage));
  const current = Math.min(Math.max(0, page - 1), totalPages - 1);
  return {
    items: items.slice(current * perPage, (current + 1) * perPage),
    page: current + 1,
    totalPages,
    hasPrev: current > 0,
    hasNext: current < totalPages - 1,
    total: items.length,
  };
}

/** `/journal` is page 1; later pages live under `/journal/page/N`. */
export function journalPageHref(page: number): string {
  return page <= 1 ? "/journal" : `/journal/page/${page}`;
}
