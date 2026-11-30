import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

import { parseFrontmatterDate } from "./utils/posts";

/**
 * Frontmatter dates arrive either as YAML dates (UTC midnight) or as strings
 * written by Pages CMS. Both are normalized to a stable anchor inside the
 * configured timezone (see `parseFrontmatterDate`) so that formatted dates never
 * shift by a day.
 */
const journalDate = z
  .union([z.date(), z.string()])
  .transform((value, ctx) => {
    const parsed = parseFrontmatterDate(value);
    if (!parsed) {
      ctx.addIssue({
        code: "custom",
        message: `Invalid date: ${String(value)}`,
      });
      return z.NEVER;
    }
    return parsed;
  });

const optionalJournalDate = z
  .union([z.date(), z.string()])
  .optional()
  .transform((value) =>
    value === undefined ? undefined : parseFrontmatterDate(value),
  );

export const MOODS = [
  "Happy",
  "Calm",
  "Grateful",
  "Reflective",
  "Motivated",
  "Neutral",
  "Tired",
  "Sad",
  "Anxious",
] as const;

export const WEATHER = ["Sunny", "Cloudy", "Rainy", "Stormy", "Windy"] as const;

/** Entries live outside `src/`, so a fork can own them without touching system code. */
const journal = defineCollection({
  loader: glob({
    pattern: "**/*.{md,mdx}",
    base: "./content/journal",
  }),
  schema: z.object({
    title: z.string().min(1),
    description: z.string().optional(),
    date: journalDate,
    updatedDate: optionalJournalDate,
    draft: z.boolean().default(true),
    featured: z.boolean().default(false),
    coverImage: z.string().optional(),
    coverImageAlt: z.string().optional(),
    tags: z.array(z.string()).default([]),
    mood: z.enum(MOODS).optional(),
    weather: z.enum(WEATHER).optional(),
    location: z.string().optional(),
  }),
});

/** Static pages (About and so on); prose belongs to the fork, the shell to upstream. */
const pages = defineCollection({
  loader: glob({
    pattern: "**/*.{md,mdx}",
    base: "./content/pages",
  }),
  schema: z.object({
    title: z.string().min(1),
    description: z.string().optional(),
  }),
});

export const collections = { journal, pages };
