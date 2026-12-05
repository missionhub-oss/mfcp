// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Pure GitHub account rules: username format, and "which page this person belongs on".
The frontend forms, the 404 redirect and the server share @mfcp/shared/github.mjs instead of each carrying its own regex.
Usage:
  import {profileUrl} from '~/utils/github'
  profileUrl('zevorn', true)    // '/zevorn/'
  profileUrl('new-user', false) // '/profile/?user=new-user'
*/
import {reservedRoutes} from '~/utils/content';
import {USERNAME_RE} from '@mfcp/shared/github.mjs';   // same username rule as the server

export {USERNAME_RE};

/**
 * Registered people who are not a reserved path go to /<login>/; everyone else goes to the profile shell and is looked up by query.
 * @param login GitHub handle
 * @param registered whether the person is already in the participant list
 */
export function profileUrl(login: string, registered = true) {
  const slug = String(login ?? '').trim().toLowerCase();   // GitHub handles are case-insensitive
  // Reserved paths (news, jobs, etc.) cannot be usernames or they would shadow real pages
  if (registered && slug && !reservedRoutes.includes(slug)) return `/${encodeURIComponent(slug)}/`;
  return `/profile/?user=${encodeURIComponent(login)}`;
}
