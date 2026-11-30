# journeyd

A fork-friendly static personal journal template. Astronomical typography and
reading features from Inkline, no database, no server runtime. Entries are plain
Markdown, managed through [Pages CMS](https://app.pagescms.org/) and deployed to
Cloudflare Pages.

The point of this repository is to be **used as an upstream**: fork it, replace
the content with your own, keep pulling system improvements from here without
ever fighting your own writing in a merge.

---

## 1. Quick start (fork)

1. On GitHub: **Use this template → Create a new repository**, or **Fork**.
2. Clone your copy and install:

   ```bash
   git clone https://github.com/<you>/<your-journal>.git
   cd <your-journal>
   npm install
   ```

3. Tell the site who it belongs to: edit [`src/site.config.ts`](src/site.config.ts)
   (title, author, `url`, introduction, navigation, social links).
4. Clear the sample entries:

   ```bash
   npm run content:init      # deletes the sample entries, writes one draft
   ```

5. Check it builds, then commit:

   ```bash
   npm run check
   npm run build
   npm run preview           # http://localhost:4321
   git add -A && git commit -m "Start my journal"
   git push
   ```

6. Add the upstream remote so you can pull template updates later:

   ```bash
   git remote add upstream https://github.com/silverwakaba/journeyd.git
   ```

## 2. What is yours and what is upstream

This is the contract that keeps merges boring. Edit only the right column.

| Upstream — maintained here, safe to merge | Yours — upstream never touches it |
| --- | --- |
| `src/**` except `src/site.config.ts` | `src/site.config.ts` — site identity |
| `astro.config.mjs`, `package.json`, `tsconfig.json`, `.pages.yml` | `content/journal/**` — entries |
| `src/styles/global.css`, components, layouts, pages | `content/pages/**` — About and other prose |
| `scripts/`, `.github/`, this README, `LICENSE` | `public/images/journal/**` — entry images |

Rules, so the boundary holds:

- Upstream only adds new frontmatter fields as **optional** fields, so your older
  entries stay valid.
- Upstream never edits, deletes or reformats files under `content/`.
- Your prose lives in `content/`, never inside a `.astro` page.

```mermaid
flowchart LR
  upstream["silverwakaba/journeyd<br/>system code, defaults"] -->|"git fetch upstream<br/>git merge upstream/main"| fork["your-journal<br/>content + site.config.ts"]
  fork -->|"push to main"| cf["Cloudflare Pages build"]
  cf --> site["public website"]
```

## 3. Pulling system updates

```bash
git fetch upstream
git merge upstream/main        # or: git pull upstream main
```

Conflicts, if any, can only come from a file you edited that upstream also
changed — the table above says which ones those are. `package.json` is the usual
suspect: when upstream bumps a dependency, take upstream's version of the
dependency lines and keep your own `name` and `description`.

Recommended habit: merge upstream on a branch, run `npm install`,
`npm run check`, `npm run build`, and only then merge into `main`.

## 4. Local commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server at `http://localhost:4321`. Search works from the last build's index. |
| `npm run build` | `astro build`, then `pagefind --site dist`. Output in `dist/`. |
| `npm run preview` | Serve `dist/`, including search and social images. |
| `npm run check` | `astro check`: TypeScript, `.astro` diagnostics, content schemas. |
| `npm run content:init` | Delete sample entries from `content/journal/`, write one draft. Run once. |
| `npm run deploy` | Optional: publish `dist/` with `wrangler deploy`. |
| `npm run astro -- <args>` | Escape hatch for the Astro CLI. |

Search and social images only exist after a build, because both are generated
from the built output. Use `npm run preview` to test them.

## 5. Project structure

```
.
├── content/                   # YOURS
│   ├── journal/               # Markdown entries, one file per entry
│   └── pages/                 # About and other static prose (about.md)
├── public/
│   ├── favicon.svg
│   └── images/journal/        # Yours: uploaded images, served from /images/journal
├── src/
│   ├── site.config.ts         # YOURS: title, author, url, nav, social
│   ├── config.ts              # upstream: feature switches, merges site.config.ts
│   ├── content.config.ts      # journal + pages collections: loader + schema
│   ├── components/            # header, footer, lists, pager, reading mode
│   ├── layouts/Base.astro     # one layout: head, inkline, header, footer
│   ├── utils/
│   │   ├── posts.ts           # queries, dates, tags, grouping, pagination
│   │   └── og.ts              # satori + resvg social card
│   ├── pages/
│   │   ├── index.astro        # recent entries + link to page 2
│   │   ├── journal/…          # listing, pagination, entry pages
│   │   ├── tags/…             # tag index and tag pages
│   │   ├── about.astro        # renders content/pages/about.md
│   │   ├── search.astro       # Pagefind UI with paginated results
│   │   ├── og/…png.ts         # /og/<entry>.png and /og/default.png
│   │   ├── rss.xml.ts
│   │   └── robots.txt.ts
│   └── styles/global.css
├── scripts/content-init.mjs
├── .pages.yml                 # Pages CMS configuration
├── astro.config.mjs           # static output, MDX, sitemap, Pagefind in dev
├── wrangler.jsonc             # optional Workers static-assets deploy
└── .github/workflows/ci.yml   # check + build on push and pull requests
```

## 6. Site configuration

Two files, on purpose:

- [`src/site.config.ts`](src/site.config.ts) — **yours**. Everything a reader
  sees as "who this site is":

  | Key | Notes |
  | --- | --- |
  | `title` | Header, metadata, RSS. |
  | `description` | Meta description and RSS text. |
  | `url` | Production URL, no trailing slash. Overridden by `SITE_URL`. |
  | `author` | Metadata and JSON-LD. |
  | `lang`, `locale`, `timezone` | Document language, date formatting, date anchoring. |
  | `introduction` | Home page welcome line. |
  | `perPage` | Entries per journal page, and recent entries on home. |
  | `nav` | Header links, `{ label, href }`. |
  | `social` | Footer links; empty array hides them. |

- [`src/config.ts`](src/config.ts) — **upstream**. Adds `features`
  (`search`, `readingMode`, `toc`, `ogImages`) and re-exports the merged `SITE`
  object every page imports. You normally never edit it; upstream can add a
  toggle here without touching your identity.

`url` is the only place the production address is written. It feeds canonical
URLs, Open Graph and Twitter URLs, the RSS feed, the sitemap and `robots.txt`.
`astro.config.mjs` reads `SITE_URL` first, so the deployed address can also be set
in the host's environment. While `url` is still `example.com`, the build warns.

## 7. Entry schema

Defined in [`src/content.config.ts`](src/content.config.ts) and loaded with the
`glob()` loader from `content/journal/**/*.{md,mdx}`. The filename is the URL
slug, so no `slug` field is needed.

| Field | Type | Required | Default | Notes |
| --- | --- | --- | --- | --- |
| `title` | string | yes | — | Entry title. |
| `description` | string | no | — | Summary; meta description, listing excerpt, RSS description. |
| `date` | date | yes | — | Publication date, `YYYY-MM-DD`. |
| `updatedDate` | date | no | — | Shown when later than `date`. |
| `draft` | boolean | no | `true` | Drafts are never published. |
| `featured` | boolean | no | `false` | Highlighted on the home page. |
| `coverImage` | string | no | — | Public path, e.g. `/images/journal/photo.jpg`. |
| `coverImageAlt` | string | no | — | Alt text for the cover image. |
| `tags` | string[] | no | `[]` | Each tag gets a page under `/tags`. |
| `mood` | select | no | — | Happy, Calm, Grateful, Reflective, Motivated, Neutral, Tired, Sad, Anxious. |
| `weather` | select | no | — | Sunny, Cloudy, Rainy, Stormy, Windy. |
| `location` | string | no | — | Free text, e.g. `Kota Tua, Jakarta`. |

Bodies are Markdown or MDX (name the file `.mdx` to opt in). MDX components are
registered only in `src/content.config.ts`.

**Dates.** Frontmatter dates are anchored to 12:00 UTC of the written calendar
day, then rendered in `SITE.timezone` (see `src/utils/posts.ts`). `2026-11-18`
therefore always displays as 18 November 2026 and never shifts by a day. A
timestamp with an explicit time is kept as written.

**Drafts.** Every public query funnels through one `isPublished()` predicate in
`src/utils/posts.ts`, so drafts never reach the home page, the journal index,
entry pages, tag pages, the RSS feed, the sitemap or the search index.

**Pagination.** The journal lists `SITE.perPage` (5) entries per page, grouped by
year and then month. Page 1 is `/journal`; later pages are `/journal/page/2`,
`/journal/page/3`, and so on, generated only when entries exist for them. The
search page paginates its results with the same pattern.

## 8. Writing an entry by hand

Create `content/journal/a-slow-sunday.md`:

```markdown
---
title: "A slow Sunday"
description: "One line that summarises the day."
date: 2026-11-30
draft: false
tags: ["slow days", "home"]
mood: "Calm"
weather: "Cloudy"
location: "Home"
---

The first paragraph.

## A heading

- An unordered list item
- Another one

> A blockquote.

1. An ordered list item
2. And another one

```js
const example = "code blocks get a copy button";
```

[A link](https://example.com).
```

Rules of thumb:

- The filename becomes the URL: `a-slow-sunday.md` → `/journal/a-slow-sunday`.
- `draft: true` (or omitting the field) keeps the entry unpublished.
- Quote `title` and `description` in YAML so colons and accents do not break them.
- Images in `public/images/journal/` are referenced as
  `/images/journal/your-file.jpg`.
- Prose for static pages goes in `content/pages/`, not in `.astro` files.

## 9. Pages CMS

[`.pages.yml`](.pages.yml) describes what Pages CMS can edit: the **Journal
entries** collection in `content/journal` and the **Pages** collection in
`content/pages`, with field types, defaults and the media library
(`public/images/journal`, served from `/images/journal`).

- Filenames are generated from the title (`{primary}.md`, slugified with dashes).
- The entries list sorts by `date`, descending.
- `draft` defaults to `true`: a new entry stays unpublished until turned off.
- Dates are stored as `YYYY-MM-DD`, which the schema accepts and normalizes.
- Fields mirror the Astro schema one for one; keep them in step when adding a
  field.

### Connect a fork

1. Push your fork to GitHub.
2. Sign in at <https://app.pagescms.org/> with GitHub.
3. Install the Pages CMS GitHub App on the account that owns the repository (it
   needs write access).
4. Search for the repository by name and open it.

A **private repository does not make the website private**; the built site is
public. Publication is controlled by the `draft` field, and drafts stay in the
repository and its history.

### Create, publish, unpublish

- **Create:** repository → **Journal entries** → **New entry**, fill in title, date
  and body, keep **Draft** on, **Save**. This commits a Markdown file.
- **Publish:** turn **Draft** off, **Save**. The next build publishes it.
- **Unpublish:** turn **Draft** on, **Save**. The next build removes the page from
  the site, tag pages, the feed, the sitemap and search.
- **Delete:** remove it from the collection. History still holds earlier versions.

## 10. Deploy to Cloudflare Pages

1. Push the repository to GitHub.
2. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**,
   then pick the repository.
3. Configure the build:

   | Setting | Value |
   | --- | --- |
   | Framework preset | `Astro` |
   | Production branch | `main` |
   | Build command | `npm run build` |
   | Build output directory | `dist` |
   | Root directory | `/` |
   | Node.js version | `24` (`NODE_VERSION=24`, matching `.nvmrc`) |

4. Save and deploy. Every push to `main` rebuilds.
5. Set `SITE_URL` to the final address, then redeploy so canonical URLs, the
   feed, the sitemap and `robots.txt` all use it.

The output is plain static files: no adapter, no SSR, no Pages Functions, no
runtime bindings. The same `dist/` works on any static host.

**Optional, without Git integration:**

```bash
npm run build
npx wrangler login    # once
npm run deploy
```

Rename `name` in [`wrangler.jsonc`](wrangler.jsonc) to your Worker's name; Cloudflare
runs its `build.command` before publishing.

## 11. Publishing flow

```mermaid
flowchart LR
  author["Author edits in Pages CMS"] --> commit["Pages CMS commits to Git"]
  commit --> github["GitHub receives the commit"]
  github --> build["Cloudflare Pages: npm run build"]
  build --> dist["Static pages + Pagefind index in dist/"]
  dist --> live["Updated website"]
```

Pages CMS saves changes as Git commits, so every revision of the journal is in
version control. There is no local CMS server; Pages CMS is a hosted application.

## 12. Drafts, images and privacy

- **Draft status controls publication, not confidentiality.** Draft Markdown stays
  in the repository and its history.
- **A private repository does not make the deployed site private.**
- **Assets in `public/` are public.** Anything in `public/images/journal/` is
  reachable at `/images/journal/…` after deployment, even if only a draft uses it.
- Deleted or unpublished content may remain in Git history and in cached copies.

## 13. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `npm run build` fails in `content/journal/…` | Invalid frontmatter: missing `title`/`date`, wrong type, unquoted colon in `title`, unsupported `mood`/`weather`. | Match the schema above; quote text values. |
| An entry is missing from the site | `draft: true`, or the field omitted (defaults to `true`). | Set `draft: false` and commit. |
| An entry is dated a day earlier or later than intended | A timestamp with an explicit time was used. | Use `date: YYYY-MM-DD` (no time). |
| A tag page is missing | The tag only appears on drafts, or normalizes to an empty slug. | Publish an entry with that tag. |
| Search says it needs a built index | No build has run yet. | `npm run build`, then `npm run dev` or `npm run preview`. |
| A social image is missing | `features.ogImages` is off, or the page was not rebuilt. | Enable it and rebuild; images live at `/og/<entry>.png`. |
| `npm run dev` fails to start | Node.js too old. | Node.js 24 (`.nvmrc`); Astro 7 needs `>=22.23.4`. |
| Cloudflare Pages build fails | Wrong build command, output directory, root, or Node version. | `npm run build`, `dist`, `/`, `NODE_VERSION=24`. |
| Page renders unstyled | `/_astro/` assets are not served from the site root. | Serve `dist/` at the root and redeploy. |
| Theme flashes on load | The inline bootstrap script in `Base.astro` was removed. | Restore the inline script in `<head>`. |
| Absolute links point at `example.com` | `url` is still the placeholder and `SITE_URL` is unset. | Set `url` in `src/site.config.ts` or `SITE_URL`, then redeploy. |
| Pages CMS shows no collections | The GitHub App is not installed, or lacks write access. | Install it with write access and reopen the repository. |
| Pages CMS reports an invalid field | `.pages.yml` and the Astro schema drifted apart. | Keep field names and types identical in both. |

## 14. Known limitations

- **Manual, by design:** creating the repository, installing the Pages CMS GitHub
  App, connecting the repository in Pages CMS and creating the Cloudflare Pages
  project are account-level steps.
- **Sample content is fictional.** The fourteen published entries and one draft in
  `content/journal/` exist to demonstrate three journal pages plus month and year
  grouping. Run `npm run content:init` and they are gone.
- **Placeholders:** `title`, `description`, `url`, `author`, `introduction`,
  `social` in `src/site.config.ts`, plus `public/images/journal/the-long-way-home.svg`.
- **Search and social images are build-time only.** That is by design.
- **No comments, categories or analytics.** Publishing needs a rebuild.
- **Node version pinning is documented** (`.nvmrc`, `engines.node`,
  `NODE_VERSION`), not enforced by the platform.

## 15. Credits

- [Astro](https://astro.build) — the framework.
- [Inkline](https://astro.build/themes/details/inkline/) by kokitree — the template
  this design is ported from, MIT licensed.
- [Pages CMS](https://pagescms.org) — the hosted content editor.
- [Pagefind](https://pagefind.app) — static search.
- [Cloudflare Pages](https://pages.cloudflare.com) — hosting.

## 16. License

MIT. See [LICENSE](LICENSE).
