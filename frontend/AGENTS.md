# MFCP Nuxt frontend working rules

## Scope

This directory is the Nuxt 4 + TypeScript frontend for MFCP, styled with
`endfield-ui` (Vue 3 + SCSS). The legacy Nunjucks site under `../site/` is kept
as a data/content reference and for the repository's legacy test suite; it is
no longer the visual target.

MFCP red is the only brand (`data-brand="mfcp"`); light/dark is controlled by
endfield's `data-theme` and stored in `ef-theme`.

## Commands

```sh
npm run build:frontend                 # data snapshot + Nuxt generate
npm run typecheck:frontend
npm --prefix frontend run check:output
npm --prefix frontend run check:interactive
npm --prefix frontend run check:gallery
npm --prefix frontend run check:endfield   # 2 themes × 2 viewports screenshots
```

`check:endfield` writes `.visual-endfield/` screenshots and fails on horizontal
overflow, wrong brand/theme, page errors or console errors. It is a review tool,
not a pixel baseline.

## Data

- `useSiteMeta()` returns `meta`, `projects`, `community`, rules and stats.
- `/api/leaderboard`, `/api/tasks`, `/api/news`, `/api/blogs`, `/api/jobs`,
  `/api/projects`, `/api/events` and `/api/profile/<login>` return page data.
- `useI18n()` provides `t(key)`, `localized(value)`, `formatDate`, `formatJoined`.
- `useAsset()` prefixes `/mfcp/` for files under `public/`.
- Browser-only state belongs in `onMounted`; never read `localStorage` during SSR.
- endfield's `useTheme()` owns light/dark; the brand is fixed to MFCP red.

## UI rules

- Use `endfield-ui` components and `--ef-*` tokens. Do not reintroduce the old
  `.button`, `.tasks-*`, `.profile-*`, `.news-*`, `.blog-*` visual classes.
- Controls must come from endfield: `Button`, `Accordion`, `Pagination`,
  `Field`/`Input`/`Select`, `Dialog`, `Toc`, `Tag`, `Panel` and friends. Do not
  hand-build a second button, select, tab, pager or accordion skin.
- Custom composition is reserved for content-specific layouts where endfield
  has no equivalent: hero art, partner logo wall, article prose rhythm, the
  roadmap map and the 404 beacon.
- Global app layout lives in `app/assets/scss/endfield-app.scss`; components own
  their scoped layout in `<style scoped>`.
- Keep real content/data logic and i18n keys. New microlabels belong in the
  component's local copy object, not in the legacy Nunjucks source.
- Markdown HTML must be rendered with `v-html`; it is sanitized upstream.
- Keep `id`, `aria-*` and `data-*` hooks used by `check-interactive.mjs`.

## Worktrees

Large UI work uses independent git worktrees. Link `node_modules` and `frontend/.data`
into each worktree; run with `NUXT_IGNORE_LOCK=1` when builds may overlap.
