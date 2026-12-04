// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Turn the file tree under app/pages into prerender routes, so adding a page no longer requires editing nuxt.config.
Usage:
  import {pageRoutes} from './scripts/page-routes.mjs'
  const routes = pageRoutes('app/pages')   // ['/', '/leaderboard/', ...]
*/

// --- Dependencies ---
import {readdirSync, statSync} from 'node:fs';
import {join, relative, sep} from 'node:path';

/**
 * Recursively scan the pages directory and return prerenderable static routes.
 * Dynamic segments (file names with [) are skipped and filled in by callers from site data.
 */
export function pageRoutes(pagesDirectory) {
  const routes = [];
  const walk = directory => {
    for (const name of readdirSync(directory)) {
      const path = join(directory, name);
      if (statSync(path).isDirectory()) {
        walk(path);
        continue;
      }
      if (!name.endsWith('.vue')) continue;   // only page components
      const file = relative(pagesDirectory, path).split(sep).join('/');   // normalize Windows backslashes to forward slashes
      if (file.includes('[')) continue;                    // dynamic routes are decided by data
      // index.vue drops the file name, nested index.vue drops /index, then everything gets a trailing slash
      const route = file.replace(/\.vue$/, '').replace(/\/index$/, '').replace(/^index$/, '');
      routes.push(route ? `/${route}/` : '/');
    }
  };
  walk(pagesDirectory);
  return routes.sort();   // sorting keeps build logs and output order stable
}
