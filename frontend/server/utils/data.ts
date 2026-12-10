// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Single read point for site data: only loads the build-time .data/site.json into memory.
Every /api/* goes through it; do not read files or redefine data in routes.
Usage:
  const site = await getSite()
  site.program.participants
*/
import {readFile} from 'node:fs/promises';
import type {SiteData} from '../../shared/types';

let cached: Promise<SiteData> | null = null;   // caches the Promise, so concurrent requests still hit disk only once

/** Read and parse site data; after the first call the same in-memory object is reused. */
export function getSite(): Promise<SiteData> {
  if (!cached) {
    const file = useRuntimeConfig().mfcp.dataFile;   // absolute path is fixed by nuxt.config at build time
    cached = readFile(file, 'utf8').then(value => JSON.parse(value) as SiteData);
  }
  // reject on a broken file so requests fail outright instead of returning partial data
  return cached;
}
