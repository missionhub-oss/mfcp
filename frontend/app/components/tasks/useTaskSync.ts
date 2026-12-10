// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
GitHub live sync: clicking "Sync" fetches every Task Issue in the repository, parses them with the same rules as
shared/task-issue.mjs, then hands them to the page to replace the list.
Browser only, triggered by the TaskHero button. It updates this page's tasks only; the account task snapshot in
useAccount does not change, and the profile page reads fresh data on its next load.
Usage example:
  const sync = useTaskSync({builtAt, rulesPoints, knownUsers: page.knownUsers, replaceTasks: page.replaceTasks})
  await sync.syncLiveFromGitHub()
*/

import {ref} from 'vue';
import type {TaskItem} from '~~/shared/types';
import {parseTaskIssue} from '@mfcp/shared/task-issue.mjs';
import {marked} from 'marked';
import {repositorySlug, repositoryUrl} from '~/utils/content';
import {sanitizeLiveHtml} from './task-html';

export type SyncMode = 'snapshot' | 'live' | 'error';

export interface TaskSyncOptions {
  builtAt: string;
  rulesPoints: number[];
  knownUsers: () => Map<string, {id: number | null; login: string}>;
  replaceTasks: (items: TaskItem[]) => void;
}

export function useTaskSync(options: TaskSyncOptions) {
  const syncing = ref(false);
  const syncMode = ref<SyncMode>('snapshot');
  const syncTimeIso = ref(options.builtAt);

  // --- Fetching ---

  async function fetchTaskIssues() {
    const headers = {
      Accept: 'application/vnd.github.full+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    const collected: any[] = [];
    for (let page = 1; page <= 10; page += 1) {               // 100 per call, at most 10 pages
      const url = new URL(`https://api.github.com/repos/${repositorySlug}/issues`);
      url.search = new URLSearchParams({
        state: 'all',
        type: 'Task',
        sort: 'created',
        direction: 'asc',
        per_page: '100',
        page: String(page),
      }).toString();
      const response = await fetch(url, {headers});
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const batch = await response.json();
      if (!Array.isArray(batch)) throw new Error('Invalid response');
      collected.push(...batch.filter((item: any) => !item.pull_request && item.type?.name === 'Task'));
      if (batch.length < 100) break;                          // a short page means we reached the end
    }
    return collected;
  }

  // --- Parse into page tasks ---

  function parseLiveIssue(issue: any, knownUsers: Map<string, {id: number | null; login: string}>): TaskItem {
    const fields = parseTaskIssue(issue, {rulesPoints: options.rulesPoints, repositoryUrl, knownUsers});
    return {...fields, bodyHtml: sanitizeLiveHtml(marked.parse(issue.body ?? '') as string)} as TaskItem;
  }

  // --- Full sync button flow ---

  async function syncLiveFromGitHub() {
    if (syncing.value || !import.meta.client) return;          // one run at a time in the browser
    syncing.value = true;
    syncMode.value = 'snapshot';
    try {
      const collected = await fetchTaskIssues();
      if (!collected.length) throw new Error('No tasks');
      const knownUsers = options.knownUsers();                 // freeze the mentor avatar map first, shared by the whole parse
      const parsed = collected.map(issue => parseLiveIssue(issue, knownUsers)).sort((a, b) => b.number - a.number);
      options.replaceTasks(parsed);
      useTaskCount().value = parsed.filter(task => task.status === 'available').length;   // header badge stays in step with the list
      syncMode.value = 'live';
      syncTimeIso.value = new Date().toISOString();
    } catch {
      syncMode.value = 'error';                                // status bar shows the failure, old list stays as is
    } finally {
      syncing.value = false;
    }
  }

  return {syncing, syncMode, syncTimeIso, syncLiveFromGitHub};
}
