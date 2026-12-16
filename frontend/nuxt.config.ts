// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Nuxt config: static prerendering, site aliases, data entry and the first-paint theme script.
Build command: npm run build:frontend (scripts/prepare.mjs generates .data/site.json first).
Usage: npm run build → .output/public goes to GitHub Pages.
*/

// --- Paths and dependencies ---
import {existsSync, readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pageRoutes} from './scripts/page-routes.mjs';   // page file tree → static routes
import {reservedRoutes} from '../site/content.mjs';
import {THEME_COLORS} from './theme';

const frontendDir = dirname(fileURLToPath(import.meta.url));   // independent of the launch directory
const repositoryDir = resolve(frontendDir, '..');
const dataFile = resolve(frontendDir, '.data/site.json');   // output of prepare.mjs
const routes = pageRoutes(resolve(frontendDir, 'app/pages'));   // static pages + home
let dynamicRoutes: string[] = [];   // detail pages derived from data, filled in below

// --- Derive detail-page routes from the site data; never guess when data is missing, let prepare report it ---
if (existsSync(dataFile)) {
  const site = JSON.parse(readFileSync(dataFile, 'utf8'));   // bad data must fail the build, not silently drop pages
  // The detail-page list must match the real data or prerendering will skip pages
  dynamicRoutes = [
    ...site.program.participants
      .filter((person: {login: string}) => !reservedRoutes.includes(person.login.toLowerCase()))   // reserved paths get no profile page
      .map((person: {login: string}) => `/${person.login.toLowerCase()}/`),
    ...site.blogs.map((post: {slug: string}) => `/blogs/${post.slug}/`),
    ...site.jobs.map((job: {slug: string}) => `/jobs/${job.slug}/`),
    ...site.roadmaps.map((roadmap: {id: string}) => `/projects/${roadmap.id}/`),
    ...(site.program?.taskCatalog?.groups ?? [])
      .filter((group: {category?: string}) => group.category === 'partner')
      .map((group: {number: number}) => `/activities/${group.number}/`),
  ];
} else {
  console.warn('Nuxt data is missing. Run `npm run build:frontend` or `node scripts/prepare.mjs` before generating.');
}

export default defineNuxtConfig({
  compatibilityDate: '2026-12-03',   // pin the behavior-switch date so Nuxt upgrades do not silently change defaults
  devtools: {enabled: false},
  buildDir: '.nuxt',
  ssr: true,   // prerender the whole site to HTML; no Node server at runtime
  // Component file names are unique and register by name, so page shells can write <TaskCard /> directly.
  components: [{path: '~/components', pathPrefix: false}],
  // Let the frontend import the repository-root content and shared rules instead of copying them
  alias: {
    '@mfcp/content': resolve(repositoryDir, 'site/content.mjs'),
    '@mfcp/shared': resolve(repositoryDir, 'shared'),
  },
  app: {
    baseURL: '/mfcp/',   // GitHub Pages subdirectory; useAsset and all in-site links rely on it
    head: {
      htmlAttrs: {lang: 'zh-CN', 'data-brand': 'mfcp'},
      meta: [
        {charset: 'utf-8'},
        {name: 'viewport', content: 'width=device-width, initial-scale=1'},
        {name: 'theme-color', content: THEME_COLORS.dark},
        {name: 'description', content: ''},
      ],
      link: [
        {rel: 'icon', href: '/mfcp/assets/favicon.svg', type: 'image/svg+xml'},
      ],
      // Apply the endfield theme before CSS to avoid a first-paint flash.
      // The brand is fixed to MFCP red; only light/dark is user-selectable.
      script: [
        {
          innerHTML: `(function(){var b=${JSON.stringify('/mfcp/')};var f=function(){var p=location.pathname;if(p!==b&&p!==b+'index.html')return;var h=location.hash;if(h==='#events')location.replace('https://missionhub-oss.github.io/website/meetings/');else if(h==='#leaderboard')location.replace(b+'leaderboard/');else if(h.indexOf('#contributor-')===0)location.replace(b+'leaderboard/'+h);};f();addEventListener('hashchange',f);})();`,
        },
        {
          innerHTML: `(function(){try{var t=localStorage.getItem('ef-theme');var d=t==='light'||t==='dark'?t:(t==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):'dark');document.documentElement.dataset.theme=d;}catch(e){}})();`,
        },
      ],
    },
  },
  // endfield tokens/component styles first, MFCP brand colors and app shell after.
  css: [
    'endfield-ui/styles.css',
    'endfield-ui/fonts.css',
    '~/assets/scss/endfield-app.scss',
    '~/assets/scss/partner-logos.scss',
  ],
  vite: {
    resolve: {
      alias: {
        '@mfcp/content': resolve(repositoryDir, 'site/content.mjs'),
        '@mfcp/shared': resolve(repositoryDir, 'shared'),
      },
    },
  },
  runtimeConfig: {
    mfcp: {dataFile},   // server/utils/data.ts accepts only this absolute path
  },
  typescript: {
    strict: true,
    typeCheck: false,   // type checking runs separately via npm run typecheck so the build does not repeat it
  },
  nitro: {
    prerender: {
      crawlLinks: false,   // routes are listed in full; no link crawling, so no missing or external pages
      failOnError: true,   // any page failure fails the build; never publish a partial output
      routes: [...routes, ...dynamicRoutes],
    },
  },
  experimental: {
    payloadExtraction: true,   // split prerendered data into payloads to keep page HTML smaller
  },
});
