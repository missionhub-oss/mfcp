// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Site content entry point: copy, projects, URLs and reserved routes all come from site/content.mjs at the repository root.
The frontend reads only from here and never keeps its own copy in components; add copy or change the repository URL in the source file.
Usage:
  import {copy, projects, repositoryUrl} from '~/utils/content'
  copy['nav.home'].zh
*/
import {
  communityUrl as rawCommunityUrl,
  copy as rawCopy,
  discordUrl as rawDiscordUrl,
  projects as rawProjects,
  repositorySlug as rawRepositorySlug,
  repositoryUrl as rawRepositoryUrl,
  reservedRoutes as rawReservedRoutes,
  siteUrl as rawSiteUrl,
} from '@mfcp/content';   // Nuxt alias pointing at ../site/content.mjs
import type {Copy, Project} from '~~/shared/types';

// Only narrowing types here; the data shape stays in sync with the source file
export const copy = rawCopy as Copy;   // bilingual copy table, keys match t() calls in pages
export const projects = rawProjects as Project[];   // project list shared by the home and projects pages
export const communityUrl = rawCommunityUrl as string;   // community entry such as the Lark group
export const discordUrl = rawDiscordUrl as string;   // community Discord invite link
export const repositorySlug = rawRepositorySlug as string;   // owner/repo for the GitHub API
export const repositoryUrl = rawRepositoryUrl as string;   // repository home page for external links
export const siteUrl = rawSiteUrl as string;   // deployment root for canonical URLs
export const reservedRoutes = rawReservedRoutes as string[];   // paths that cannot be used as usernames
