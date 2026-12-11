// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Legacy link compatibility: send case-mismatched or formerly existing username paths such as /Zevorn to the canonical lowercase profile page.
Only single-segment usernames are handled; routes and real pages stay untouched.
Usage: runs automatically as a Nuxt client plugin, no manual import needed.
*/
import {reservedRoutes} from '~/utils/content';
import {USERNAME_RE} from '~/utils/github';

export default defineNuxtPlugin(async () => {
  const base = useRuntimeConfig().app.baseURL;
  const rel = window.location.pathname.slice(base.length).replace(/^\/+|\/+$/g, '');
  if (!rel || rel.includes('/') || !USERNAME_RE.test(rel) || reservedRoutes.includes(rel.toLowerCase())) return;

  try {
    const response = await fetch(`${base}data/profile-index.json`, {cache: 'no-cache'});
    if (!response.ok) return;
    const index = await response.json();
    const match = (index.participants ?? []).find(
      (person: {login: string}) => person.login.toLowerCase() === rel.toLowerCase(),
    );
    if (!match) return;
    const slug = encodeURIComponent(match.login.toLowerCase());
    const target = `${base}${slug}/`;
    if (window.location.pathname !== target) await navigateTo(`/${slug}/`, {replace: true});
  } catch {
    // If legacy link resolution fails, keep the current 404 page instead of blocking the user.
  }
});
