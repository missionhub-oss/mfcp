// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Task page state: initial snapshot, filters, URL query and hash, sorting, pagination and all counts.
Called once by Tasks.vue during setup; child components only read the results computed here and no longer fetch or parse tasks themselves.
Usage example:
  const page = useTasksPage(payload)
  page.filters.status              // current status filter
  page.visibleTasks.value          // the 18 tasks to render on the current page
  page.openTaskDetail(42)          // open #task-42 and write it to the address bar
*/

import {computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch} from 'vue';
import type {Localized, Participant, TaskItem, TaskTag} from '~~/shared/types';
import {TASK_TOPIC_TAGS} from '@mfcp/shared/task-issue.mjs';
import {myTasks, useAccount} from '~/composables/useAccount';
import {profileUrl} from '~/utils/github';

export interface TasksPayload {
  builtAt: string;
  rulesPoints: number[];
  stats: {total: number; available: number; claimed: number; completed: number; closed: number};
  facets: {
    years: number[];
    levels: number[];
    projects: Array<{id: string; name: string; count: number}>;
    tags: TaskTag[];
  };
  items: TaskItem[];
}

export interface TaskFilterState {
  status: string;
  project: string;
  level: string;
  tag: string;
  label: string;
  year: string;
  sort: string;
  mine: string;
  q: string;
  page: number;
}

export type SearchTask = TaskItem & {_searchText: string};

export interface ProjectFacet {
  id: string;
  name: string;
  count: number;
}

export interface TagFacet {
  id: string;
  label: Localized;
  count: number;
}

export interface MyTaskCounts {
  claimed: number;
  completed: number;
  mentored: number;
}

const PAGE_SIZE = 18;                                        // 18 cards per page, same as the old site

// --- Search index ---

function stripTags(html: string) {
  return String(html ?? '')
    .replace(/<[^>]*>/g, ' ')                                // strip tags, keep the text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function hydrateSearchIndex(items: TaskItem[], projectMap: Map<string, string>): SearchTask[] {
  return items.map(item => ({
    ...item,
    _searchText: [                                          // build one lowercase blob up front, then match every input word
      `#${item.number}`,
      String(item.number),
      item.title,
      item.displayTitle,
      item.summary,
      ...(item.projects ?? []).map(id => `${id} ${projectMap.get(id) ?? ''}`),
      ...(item.labels ?? []),
      ...(item.tagDetails ?? []).map(tag => `${tag.id} ${tag.label?.zh ?? ''} ${tag.label?.en ?? ''}`),
      ...(item.assignees ?? []).map(person => person.login),
      ...(item.mentors ?? []),
      item.level !== null ? `l${item.level}` : '',
      item.year ? String(item.year) : '',
      stripTags(item.bodyHtml),
    ].join(' ').toLowerCase(),
  }));
}

export function useTasksPage(payload: TasksPayload) {
  const {locale} = useI18n();                                // pagination copy follows the current language
  const route = useRoute();
  const router = useRouter();
  const {session} = useAccount();

  // --- Fixed parts of the snapshot ---

  const baseProjects = payload.facets.projects ?? [];        // project facets; counts are recomputed from current tasks below
  const levels = payload.facets.levels ?? [];                // difficulty level facets
  const projectIds = baseProjects.map(project => project.id);
  const projectMap = new Map(baseProjects.map(project => [project.id, project.name]));
  const topicTagMap = new Map(TASK_TOPIC_TAGS.map(tag => [tag.id, tag]));
  const knownMentorAvatars = new Map<string, {id: number | null; login: string; avatarUrl: string; url: string}>();

  const tasks = shallowRef<SearchTask[]>(hydrateSearchIndex(payload.items ?? [], projectMap));
  for (const item of tasks.value) {
    for (const mentor of item.mentorDetails ?? []) {
      knownMentorAvatars.set(mentor.login.toLowerCase(), mentor); // remember mentor avatars so live sync can reuse them first
    }
  }

  const filters = reactive<TaskFilterState>({
    status: 'all',
    project: 'all',
    level: 'all',
    tag: 'all',
    label: '',
    year: 'all',
    sort: 'newest',
    mine: 'all',
    q: '',
    page: 1,
  });

  // --- Account ---

  const signedIn = computed(() => Boolean(session.value?.githubUser));
  const accountUser = computed(() => session.value?.githubUser ?? null);
  const accountProfile = computed<Participant | null>(() => session.value?.mfcpProfile ?? null);

  // --- My tasks ---

  const myTaskNumbers = computed(() => {
    const mine = myTasks(accountUser.value, tasks.value);     // ownership rules come from useAccount only, the page no longer decides
    return {
      claimed: new Set(mine.claimed.map(task => task.number)),
      completed: new Set(mine.completed.map(task => task.number)),
      mentored: new Set(mine.mentored.map(task => task.number)),
    };
  });

  const myTaskCounts = computed<MyTaskCounts>(() => ({
    claimed: myTaskNumbers.value.claimed.size,
    completed: myTaskNumbers.value.completed.size,
    mentored: myTaskNumbers.value.mentored.size,
  }));

  const profileHref = computed(() => {
    const login = accountUser.value?.login;
    if (!login) return '/profile/';
    return profileUrl(login, Boolean(accountProfile.value));  // registered users go to their profile, others to the profile record
  });

  // --- Stats and filter options ---

  const stats = computed(() => {
    const list = tasks.value;
    return {
      total: list.length,
      available: list.filter(task => task.status === 'available').length,
      claimed: list.filter(task => task.status === 'claimed').length,
      completed: list.filter(task => task.status === 'completed').length,
    };
  });

  const years = computed(() => [...new Set(
    tasks.value.map(task => task.year).filter((year): year is number => year !== null),
  )].sort((a, b) => b - a));                                 // newest year first

  const searchTokens = computed(() => {
    const query = filters.q.trim().toLowerCase();
    return query ? query.split(/\s+/).filter(Boolean) : [];
  });

  function matchesFilters(task: SearchTask, tokens: string[], omit?: 'status' | 'project' | 'tag') {
    if (omit !== 'status' && filters.status !== 'all' && task.status !== filters.status) return false;
    if (omit !== 'project' && filters.project !== 'all' && !task.projects.includes(filters.project)) return false;
    if (filters.level !== 'all' && String(task.level ?? '') !== filters.level) return false;
    if (omit !== 'tag' && filters.tag !== 'all' && !(task.tags ?? []).includes(filters.tag)) return false;
    if (filters.label && !(task.labels ?? []).some(label => label.toLowerCase() === filters.label)) return false;
    if (filters.year !== 'all' && String(task.year ?? '') !== filters.year) return false;
    if (filters.mine !== 'all' && signedIn.value) {
      const mine = myTaskNumbers.value[filters.mine as keyof typeof myTaskNumbers.value];
      if (!mine.has(task.number)) return false;
    }
    if (tokens.length && !tokens.every(token => task._searchText.includes(token))) return false;
    return true;
  }

  const projectCounts = computed(() => {
    const tokens = searchTokens.value;
    const scoped = tasks.value.filter(task => matchesFilters(task, tokens, 'project'));
    const counts: Record<string, number> = {};
    for (const id of projectIds) {
      counts[id] = scoped.filter(task => task.projects.includes(id)).length; // project counts follow status, tag and other active filters
    }
    return counts;
  });

  const projects = computed<ProjectFacet[]>(() => baseProjects.map(project => ({
    ...project,
    count: projectCounts.value[project.id] ?? 0,
  })));

  const tagFacets = computed<TagFacet[]>(() => {
    const tokens = searchTokens.value;
    const scoped = tasks.value.filter(task => matchesFilters(task, tokens, 'tag')); // tag counts follow status, project and other active filters
    const map = new Map<string, TagFacet>();
    for (const task of scoped) {
      for (const tag of task.tagDetails ?? []) {
        if (!map.has(tag.id)) map.set(tag.id, {id: tag.id, label: tag.label, count: 0});
        map.get(tag.id)!.count += 1;
      }
    }
    const facets = [...map.values()].sort((a, b) => b.count - a.count || a.id.localeCompare(b.id, 'en'));
    if (filters.tag !== 'all' && !facets.some(facet => facet.id === filters.tag)) {
      const known = topicTagMap.get(filters.tag);
      facets.push({
        id: filters.tag,
        label: known ? known.label : {zh: filters.tag, en: filters.tag},
        count: 0,                                             // active tag with 0 matches still shows as a removable entry
      });
    }
    return facets;
  });

  // --- Filter, sort, pagination ---

  const scopedForStatus = computed(() => {
    const tokens = searchTokens.value;
    return tasks.value.filter(task => matchesFilters(task, tokens, 'status'));
  });

  const statusCounts = computed(() => {
    const list = scopedForStatus.value;
    return {
      all: list.length,
      available: list.filter(task => task.status === 'available').length,
      claimed: list.filter(task => task.status === 'claimed').length,
      completed: list.filter(task => task.status === 'completed').length,
    };
  });

  const filteredTasks = computed(() => {
    const matches = filters.status === 'all'
      ? [...scopedForStatus.value]
      : scopedForStatus.value.filter(task => task.status === filters.status);

    if (filters.sort === 'updated') {
      matches.sort((a, b) => (b.updatedAt ? Date.parse(b.updatedAt) : 0) - (a.updatedAt ? Date.parse(a.updatedAt) : 0) || b.number - a.number);
    } else if (filters.sort === 'level-asc') {
      matches.sort((a, b) => (a.level ?? 99) - (b.level ?? 99) || b.number - a.number);
    } else if (filters.sort === 'level-desc') {
      matches.sort((a, b) => (b.level ?? -1) - (a.level ?? -1) || b.number - a.number);
    } else {
      matches.sort((a, b) => b.number - a.number);           // default order: newest task number first
    }
    return matches;
  });

  const pageCount = computed(() => Math.max(1, Math.ceil(filteredTasks.value.length / PAGE_SIZE)));
  const currentPage = computed(() => Math.max(1, Math.min(filters.page, pageCount.value)));

  const visibleTasks = computed(() => {
    const page = currentPage.value;
    return filteredTasks.value.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  });

  const activeProject = computed(() => projects.value.find(project => project.id === filters.project) ?? null);

  const hasFilters = computed(() => filters.status !== 'all' || filters.project !== 'all'
    || filters.level !== 'all' || filters.tag !== 'all' || Boolean(filters.label)
    || filters.year !== 'all' || filters.mine !== 'all' || Boolean(filters.q.trim()));

  const paginationStatus = computed(() => locale.value === 'en'
    ? `Page ${currentPage.value} of ${pageCount.value}`
    : `第 ${currentPage.value} / ${pageCount.value} 页`);

  function projectName(id: string) {
    return projectMap.get(id) ?? id;
  }

  // --- Filter actions ---

  function selectStatus(status: string) {
    filters.status = status !== 'all' && filters.status === status ? 'all' : status;
    filters.page = 1;
  }

  function selectProject(project: string) {
    filters.project = project !== 'all' && filters.project === project ? 'all' : project;
    filters.page = 1;
  }

  function selectLevel(level: string) {
    filters.level = level !== 'all' && filters.level === level ? 'all' : level;
    filters.page = 1;
  }

  function selectTag(tag: string) {
    filters.tag = tag !== 'all' && filters.tag === tag ? 'all' : tag;
    if (tag === 'all') filters.label = '';
    filters.page = 1;
  }

  function clearLabel() {
    filters.label = '';
    filters.page = 1;
  }

  function selectMine(mine: string) {
    filters.mine = mine !== 'all' && filters.mine === mine ? 'all' : mine;
    filters.page = 1;
  }

  function setSearch(value: string) {
    filters.q = value;
    filters.page = 1;
  }

  function setYear(value: string) {
    filters.year = value;
    filters.page = 1;
  }

  function setSort(value: string) {
    filters.sort = value;
    filters.page = 1;
  }

  function resetAllFilters() {
    filters.status = 'all';
    filters.project = 'all';
    filters.level = 'all';
    filters.tag = 'all';
    filters.label = '';
    filters.year = 'all';
    filters.mine = 'all';
    filters.q = '';
    filters.page = 1;
  }

  function changePage(delta: number) {
    filters.page = Math.max(1, Math.min(currentPage.value + delta, pageCount.value));
    if (!import.meta.client) return;
    const title = document.getElementById('tasks-title');
    title?.scrollIntoView({block: 'start'});
    title?.focus({preventScroll: true});   // after paging, screen readers hear the current list title first
  }

  function toggleTagPill(id: string) {
    filters.tag = filters.tag === id ? 'all' : id;
    filters.page = 1;
    if (import.meta.client) {
      nextTick(() => {
        const target = document.querySelector<HTMLElement>(`#tag-filter-group [data-tag="${CSS.escape(filters.tag)}"]`);
        target?.focus({preventScroll: true});                // after a card tag click, return focus to the filter bar so keyboard users keep their place
      });
    }
  }

  function toggleProjectPill(id: string) {
    filters.project = filters.project === id ? 'all' : id;
    filters.page = 1;
    if (import.meta.client) {
      nextTick(() => {
        const target = document.querySelector<HTMLElement>(`#project-filter-group [data-project="${CSS.escape(filters.project)}"]`);
        target?.focus({preventScroll: true});
      });
    }
  }

  // --- Detail dialog and hash ---

  const activeDetailNumber = ref<number | null>(null);
  const activeTask = computed(() => activeDetailNumber.value === null
    ? null
    : tasks.value.find(task => task.number === activeDetailNumber.value) ?? null);

  function replaceHash(hash: string) {
    if (!import.meta.client) return;
    try {
      history.replaceState(null, '', `${location.pathname}${location.search}${hash}`);
    } catch {}
  }

  function openTaskDetail(number: number) {
    if (!tasks.value.some(task => task.number === number)) return; // only open tasks that exist in the current list
    activeDetailNumber.value = number;
    replaceHash(`#task-${number}`);                          // put the deep link in the address bar so a refresh returns to this card
  }

  function closeTaskDetail() {
    activeDetailNumber.value = null;
    if (import.meta.client && location.hash.startsWith('#task-')) replaceHash('');
  }

  function checkHashDeepLink(hash = '') {
    if (!import.meta.client) return;
    const target = hash || location.hash;
    const match = /^#task-(\d+)$/.exec(target);
    if (match) openTaskDetail(Number(match[1]));
  }

  // --- Address bar query params ---

  let urlReady = false;

  function queryToParams(query: Record<string, unknown>) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      const first = Array.isArray(value) ? value[0] : value;
      if (typeof first === 'string') params.set(key, first);
    }
    return params;
  }

  function readFiltersFromUrl(params = new URLSearchParams(), reset = false) {
    if (!import.meta.client) return;
    if (reset) {
      filters.status = 'all';
      filters.project = 'all';
      filters.level = 'all';
      filters.tag = 'all';
      filters.label = '';
      filters.year = 'all';
      filters.sort = 'newest';
      filters.mine = 'all';
      filters.q = '';
      filters.page = 1;
    }
    const status = params.get('status')?.trim().toLowerCase();
    if (status && ['all', 'available', 'claimed', 'completed'].includes(status)) filters.status = status;
    const project = params.get('project')?.trim().toLowerCase();
    if (project && (project === 'all' || projectIds.includes(project))) filters.project = project;
    const level = params.get('level')?.trim().toLowerCase() ?? null;
    if (level !== null && (level === 'all' || levels.includes(Number(level)))) filters.level = level;
    const tag = params.get('tag');
    if (tag) filters.tag = tag.trim().toLowerCase();
    const label = params.get('label');
    if (label) filters.label = label.trim().toLowerCase();
    const year = params.get('year')?.trim().toLowerCase();
    if (year && (year === 'all' || years.value.includes(Number(year)))) filters.year = year;
    const sort = params.get('sort')?.trim().toLowerCase();
    if (sort && ['newest', 'updated', 'level-asc', 'level-desc'].includes(sort)) filters.sort = sort;
    const mine = params.get('mine')?.trim().toLowerCase();
    if (mine && signedIn.value && ['all', 'claimed', 'completed', 'mentored'].includes(mine)) filters.mine = mine;
    const q = params.get('q');
    if (q) filters.q = q;
  }

  function syncUrlFromFilters() {
    if (!import.meta.client) return;
    // start from the current query string and overwrite only known filter keys; keep external params such as brand and utm_*
    const params = new URLSearchParams(location.search);
    for (const key of ['status', 'project', 'level', 'tag', 'label', 'year', 'sort', 'mine', 'q', 'page']) {
      params.delete(key);
    }
    if (filters.status !== 'all') params.set('status', filters.status);
    if (filters.project !== 'all') params.set('project', filters.project);
    if (filters.level !== 'all') params.set('level', filters.level);
    if (filters.tag !== 'all') params.set('tag', filters.tag);
    if (filters.label) params.set('label', filters.label);
    if (filters.year !== 'all') params.set('year', filters.year);
    if (filters.sort !== 'newest') params.set('sort', filters.sort);
    if (filters.mine !== 'all') params.set('mine', filters.mine);
    if (filters.q.trim()) params.set('q', filters.q.trim());
    // pagination is not written to the URL: the old site kept it in page state too, so a refresh returns to page 1
    const qs = params.toString();
    try {
      history.replaceState(history.state, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`);
    } catch {}
  }

  // --- Replacement after live sync ---

  function knownUsers() {
    return new Map([...knownMentorAvatars.entries()].map(([login, mentor]) => [login, {id: mentor.id, login: mentor.login}]));
  }

  function replaceTasks(items: TaskItem[]) {
    tasks.value = hydrateSearchIndex(items, projectMap);
    for (const item of tasks.value) {
      for (const mentor of item.mentorDetails ?? []) {
        knownMentorAvatars.set(mentor.login.toLowerCase(), mentor); // remember avatars of mentors coming back from sync too
      }
    }
    filters.page = Math.min(filters.page, pageCount.value);   // pull the page number back into range when the list shrinks
    if (activeDetailNumber.value !== null && !tasks.value.some(task => task.number === activeDetailNumber.value)) {
      closeTaskDetail();                                      // close the dialog when the task being viewed is closed or removed
    }
  }

  // --- React to data changes ---

  watch(years, list => {
    if (filters.year !== 'all' && !list.map(String).includes(filters.year)) filters.year = 'all';
  });

  watch(signedIn, value => {
    if (!value && filters.mine !== 'all') filters.mine = 'all'; // drop the "my tasks" filter after signing out
  });

  watch(filters, () => {
    if (urlReady) syncUrlFromFilters();
  });

  // Client-side navigation to /tasks/?... (e.g. header link or roadmap quick views) updates filters from route.query
  watch(() => route.query, query => {
    if (!urlReady || !import.meta.client) return;
    readFiltersFromUrl(queryToParams(query), true);
  }, {deep: true});

  watch(() => route.hash, hash => {
    if (!urlReady || !import.meta.client) return;
    if (hash.startsWith('#task-')) checkHashDeepLink(hash);
  });

  function handleHashChange() {
    if (location.hash.startsWith('#task-')) checkHashDeepLink();
  }

  // --- First render mount ---

  onMounted(async () => {
    await router.isReady();                                   // wait for route params before reading the address bar
    readFiltersFromUrl(queryToParams(route.query));
    filters.page = Math.max(1, filters.page);
    await nextTick();
    urlReady = true;                                          // start writing back only after the first read, so params are not cleared on arrival
    syncUrlFromFilters();                                     // clear params the old site does not understand, such as page
    checkHashDeepLink(route.hash);
    window.addEventListener('hashchange', handleHashChange);
  });

  onNuxtReady(() => {
    if (urlReady) syncUrlFromFilters();                       // only clean up page, do not rewrite filters before the first read
  });
  const stopAfterEach = import.meta.client
    ? router.afterEach(to => {
      if (to.query.page === undefined) return;
      const query = {...to.query};
      delete query.page;
      void router.replace({path: to.path, query, hash: to.hash});   // the old site keeps pagination out of the URL, so clear it on route restore too
    })
    : null;

  onBeforeUnmount(() => {
    if (import.meta.client) window.removeEventListener('hashchange', handleHashChange);
    stopAfterEach?.();
  });

  return {
    tasks,
    filters,
    levels,
    stats,
    statusCounts,
    years,
    projects,
    projectCounts,
    tagFacets,
    myTaskCounts,
    profileHref,
    filteredTasks,
    visibleTasks,
    pageCount,
    currentPage,
    activeProject,
    hasFilters,
    paginationStatus,
    activeTask,
    signedIn,
    accountUser,
    accountProfile,
    projectName,
    selectStatus,
    selectProject,
    selectLevel,
    selectTag,
    clearLabel,
    selectMine,
    setSearch,
    setYear,
    setSort,
    resetAllFilters,
    changePage,
    toggleTagPill,
    toggleProjectPill,
    openTaskDetail,
    closeTaskDetail,
    knownUsers,
    replaceTasks,
  };
}
