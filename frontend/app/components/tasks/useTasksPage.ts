// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Task page state: initial snapshot, filters (including project -> group -> task hierarchy & ready-only),
URL query and hash (#task-N / #group-N), sorting, grouped/flat views, pagination and counts.
*/

import {computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch} from 'vue';
import type {Localized, Participant, TaskGroupItem, TaskItem, TaskTag} from '~~/shared/types';
import {needsReview, TASK_TOPIC_TAGS} from '@mfcp/shared/task-issue.mjs';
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
  groups?: TaskGroupItem[];
  items: TaskItem[];
}

export interface TaskFilterState {
  status: string;
  project: string;
  group: string;
  level: string;
  tag: string;
  label: string;
  year: string;
  sort: string;
  mine: string;
  readyOnly: boolean;
  view: 'auto' | 'groups' | 'flat';
  q: string;
  page: number;
}

export type SearchTask = TaskItem & {_searchText: string};

export interface ProjectFacet {
  id: string;
  name: string;
  count: number;
}

export interface GroupFacet {
  number: number;
  title: string;
  titleI18n?: Localized;
  shortLabelI18n?: Localized;
  category?: 'track' | 'partner';
  badge?: string | null;
  host?: string | null;
  projects: string[];
  state: 'open' | 'closed';
  count: number;
  ready: number;
}

export interface GroupedTaskSection {
  group: TaskGroupItem;
  tasks: SearchTask[];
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
  review: number;
}

const PAGE_SIZE = 18;

function stripTags(html: string) {
  return String(html ?? '')
    .replace(/<[^>]*>/g, ' ')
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
    _searchText: [
      `#${item.number}`,
      String(item.number),
      item.title,
      item.displayTitle,
      item.summary,
      item.groupNumber ? `#${item.groupNumber} ${item.groupNumber}` : '',
      item.groupTitle ?? '',
      item.groupTitleI18n?.zh ?? '',
      item.groupTitleI18n?.en ?? '',
      item.groupShortLabelI18n?.zh ?? '',
      item.groupShortLabelI18n?.en ?? '',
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
  const {locale} = useI18n();
  const route = useRoute();
  const router = useRouter();
  const {session} = useAccount();

  const baseProjects = payload.facets.projects ?? [];
  const levels = payload.facets.levels ?? [];
  const projectIds = baseProjects.map(project => project.id);
  const projectMap = new Map(baseProjects.map(project => [project.id, project.name]));
  const topicTagMap = new Map(TASK_TOPIC_TAGS.map(tag => [tag.id, tag]));
  const knownMentorAvatars = new Map<string, {id: number | null; login: string; avatarUrl: string; url: string}>();

  const tasks = shallowRef<SearchTask[]>(hydrateSearchIndex(payload.items ?? [], projectMap));
  const groups = shallowRef<TaskGroupItem[]>(payload.groups ?? []);

  for (const item of tasks.value) {
    for (const mentor of item.mentorDetails ?? []) {
      knownMentorAvatars.set(mentor.login.toLowerCase(), mentor);
    }
  }

  const filters = reactive<TaskFilterState>({
    status: 'all',
    project: 'all',
    group: 'all',
    level: 'all',
    tag: 'all',
    label: '',
    year: 'all',
    sort: 'newest',
    mine: 'all',
    readyOnly: false,
    view: 'auto',
    q: '',
    page: 1,
  });

  // --- Account ---

  const signedIn = computed(() => Boolean(session.value?.githubUser));
  const accountUser = computed(() => session.value?.githubUser ?? null);
  const accountProfile = computed<Participant | null>(() => session.value?.mfcpProfile ?? null);

  // --- My tasks ---

  const myTaskNumbers = computed(() => {
    const mine = myTasks(accountUser.value, tasks.value);
    return {
      claimed: new Set(mine.claimed.map(task => task.number)),
      completed: new Set(mine.completed.map(task => task.number)),
      mentored: new Set(mine.mentored.map(task => task.number)),
      review: new Set(mine.mentored.filter(needsReview).map(task => task.number)),
    };
  });

  const myTaskCounts = computed<MyTaskCounts>(() => ({
    claimed: myTaskNumbers.value.claimed.size,
    completed: myTaskNumbers.value.completed.size,
    mentored: myTaskNumbers.value.mentored.size,
    review: myTaskNumbers.value.review.size,
  }));

  const profileHref = computed(() => {
    const login = accountUser.value?.login;
    if (!login) return '/profile/';
    return profileUrl(login, Boolean(accountProfile.value));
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

  const hasBlockedTasks = computed(() => tasks.value.some(task => Boolean(task.isBlocked)));
  const hasGroups = computed(() => groups.value.length > 0);

  const years = computed(() => [...new Set(
    tasks.value.map(task => task.year).filter((year): year is number => year !== null),
  )].sort((a, b) => b - a));

  const searchTokens = computed(() => {
    const query = filters.q.trim().toLowerCase();
    return query ? query.split(/\s+/).filter(Boolean) : [];
  });

  function matchesStatus(task: SearchTask) {
    if (filters.status === 'needs-review') return needsReview(task);
    return filters.status === 'all' || task.status === filters.status;
  }

  function matchesFilters(task: SearchTask, tokens: string[], omit?: 'status' | 'project' | 'group' | 'tag') {
    if (omit !== 'status' && !matchesStatus(task)) return false;
    if (omit !== 'project' && filters.project !== 'all' && !task.projects.includes(filters.project)) return false;
    if (omit !== 'group' && filters.group !== 'all') {
      if (filters.group === 'standalone') {
        if (task.groupNumber !== null && task.groupNumber !== undefined) return false;
      } else if (String(task.groupNumber ?? '') !== filters.group) {
        return false;
      }
    }
    if (filters.readyOnly && !(task.status === 'available' && !task.isBlocked)) return false;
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
      counts[id] = scoped.filter(task => task.projects.includes(id)).length;
    }
    return counts;
  });

  const projects = computed<ProjectFacet[]>(() => baseProjects.map(project => ({
    ...project,
    count: projectCounts.value[project.id] ?? 0,
  })));

  const groupFacets = computed<GroupFacet[]>(() => {
    if (!groups.value.length) return [];
    const tokens = searchTokens.value;
    const scoped = tasks.value.filter(task => matchesFilters(task, tokens, 'group'));
    const matchingByGroup = new Map<number, SearchTask[]>();
    for (const task of scoped) {
      if (!task.groupNumber) continue;
      if (!matchingByGroup.has(task.groupNumber)) matchingByGroup.set(task.groupNumber, []);
      matchingByGroup.get(task.groupNumber)!.push(task);
    }

    return groups.value
      .filter(group => filters.project === 'all' || group.projects.includes(filters.project) || String(group.number) === filters.group)
      .map(group => {
        const list = matchingByGroup.get(group.number) ?? [];
        return {
          number: group.number,
          title: group.displayTitle,
          titleI18n: group.titleI18n,
          shortLabelI18n: group.shortLabelI18n,
          category: group.category ?? 'track',
          badge: group.badge ?? null,
          host: group.host ?? null,
          projects: group.projects,
          state: group.state,
          count: list.length,
          ready: list.filter(task => task.status === 'available' && !task.isBlocked).length,
        };
      });
  });

  const standaloneCount = computed(() => {
    if (!groups.value.length) return 0;
    const tokens = searchTokens.value;
    return tasks.value.filter(task => !task.groupNumber && matchesFilters(task, tokens, 'group')).length;
  });

  const tagFacets = computed<TagFacet[]>(() => {
    const tokens = searchTokens.value;
    const scoped = tasks.value.filter(task => matchesFilters(task, tokens, 'tag'));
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
        count: 0,
      });
    }
    return facets;
  });

  // --- Filter, sort, view mode, pagination ---

  const scopedForStatus = computed(() => {
    const tokens = searchTokens.value;
    return tasks.value.filter(task => matchesFilters(task, tokens, 'status'));
  });

  const statusCounts = computed(() => {
    const list = scopedForStatus.value;
    return {
      all: list.length,
      review: list.filter(needsReview).length,
      available: list.filter(task => task.status === 'available').length,
      claimed: list.filter(task => task.status === 'claimed').length,
      completed: list.filter(task => task.status === 'completed').length,
    };
  });

  const filteredTasks = computed(() => {
    const matches = scopedForStatus.value.filter(matchesStatus);

    if (filters.sort === 'updated') {
      matches.sort((a, b) => (b.updatedAt ? Date.parse(b.updatedAt) : 0) - (a.updatedAt ? Date.parse(a.updatedAt) : 0) || b.number - a.number);
    } else if (filters.sort === 'level-asc') {
      matches.sort((a, b) => (a.level ?? 99) - (b.level ?? 99) || b.number - a.number);
    } else if (filters.sort === 'level-desc') {
      matches.sort((a, b) => (b.level ?? -1) - (a.level ?? -1) || b.number - a.number);
    } else {
      matches.sort((a, b) => b.number - a.number);
    }
    return matches;
  });

  const groupedSections = computed<{sections: GroupedTaskSection[]; standaloneTasks: SearchTask[]}>(() => {
    const byGroup = new Map<number, SearchTask[]>();
    const standaloneTasks: SearchTask[] = [];
    for (const task of filteredTasks.value) {
      if (task.groupNumber) {
        if (!byGroup.has(task.groupNumber)) byGroup.set(task.groupNumber, []);
        byGroup.get(task.groupNumber)!.push(task);
      } else {
        standaloneTasks.push(task);
      }
    }

    const sections: GroupedTaskSection[] = [];
    for (const group of groups.value) {
      const list = byGroup.get(group.number);
      if (!list?.length) continue;
      // Preserve Sub-issues stage ordering under default sort so prerequisites appear before dependents.
      const ordered = filters.sort === 'newest'
        ? [...list].sort((a, b) => (a.groupOrder ?? Number.MAX_SAFE_INTEGER) - (b.groupOrder ?? Number.MAX_SAFE_INTEGER) || a.number - b.number)
        : list;
      sections.push({group, tasks: ordered});
    }
    return {sections, standaloneTasks};
  });

  const effectiveView = computed<'groups' | 'flat'>(() => {
    if (!groups.value.length) return 'flat';
    if (filters.view === 'flat') return 'flat';
    if (filters.view === 'groups') return 'groups';
    if (filters.group !== 'all' && filters.group !== 'standalone') return 'groups';
    if (filters.project !== 'all' && groupedSections.value.sections.length > 0) return 'groups';
    return 'flat';
  });

  const pageCount = computed(() => Math.max(1, Math.ceil(filteredTasks.value.length / PAGE_SIZE)));
  const currentPage = computed(() => Math.max(1, Math.min(filters.page, pageCount.value)));

  const visibleTasks = computed(() => {
    const page = currentPage.value;
    return filteredTasks.value.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  });

  const activeProject = computed(() => projects.value.find(project => project.id === filters.project) ?? null);

  const hasFilters = computed(() => filters.status !== 'all' || filters.project !== 'all'
    || filters.group !== 'all' || filters.readyOnly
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
    if (filters.group !== 'all' && filters.group !== 'standalone') {
      const selectedGroup = groups.value.find(g => String(g.number) === filters.group);
      if (selectedGroup && filters.project !== 'all' && !selectedGroup.projects.includes(filters.project)) {
        filters.group = 'all';
      }
    }
    filters.page = 1;
  }

  function selectGroup(group: string) {
    filters.group = group !== 'all' && filters.group === group ? 'all' : group;
    filters.page = 1;
  }

  function toggleReadyOnly() {
    filters.readyOnly = !filters.readyOnly;
    filters.page = 1;
  }

  function setView(view: 'groups' | 'flat') {
    filters.view = view;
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
    if (mine === 'review') {
      filters.status = 'all';
      filters.readyOnly = false;
    }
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
    filters.group = 'all';
    filters.level = 'all';
    filters.tag = 'all';
    filters.label = '';
    filters.year = 'all';
    filters.mine = 'all';
    filters.readyOnly = false;
    filters.q = '';
    filters.page = 1;
  }

  function changePage(delta: number) {
    filters.page = Math.max(1, Math.min(currentPage.value + delta, pageCount.value));
    if (!import.meta.client) return;
    const title = document.getElementById('tasks-title');
    title?.scrollIntoView({block: 'start'});
    title?.focus({preventScroll: true});
  }

  function toggleTagPill(id: string) {
    filters.tag = filters.tag === id ? 'all' : id;
    filters.page = 1;
    if (import.meta.client) {
      nextTick(() => {
        const target = document.querySelector<HTMLElement>(`#tag-filter-group [data-tag="${CSS.escape(filters.tag)}"]`);
        target?.focus({preventScroll: true});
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

  function toggleGroupPill(groupNumber: number) {
    const key = String(groupNumber);
    filters.group = filters.group === key ? 'all' : key;
    filters.page = 1;
    if (import.meta.client) {
      nextTick(() => {
        const target = document.querySelector<HTMLElement>(`#group-filter-group [data-group="${CSS.escape(filters.group)}"]`);
        target?.focus({preventScroll: true});
      });
    }
  }

  // --- Detail dialogs (#task-N and #group-N) ---

  const activeDetailNumber = ref<number | null>(null);
  const activeGroupNumber = ref<number | null>(null);

  const activeTask = computed(() => activeDetailNumber.value === null
    ? null
    : tasks.value.find(task => task.number === activeDetailNumber.value) ?? null);

  const activeGroup = computed(() => activeGroupNumber.value === null
    ? null
    : groups.value.find(group => group.number === activeGroupNumber.value) ?? null);

  const activeGroupTasks = computed(() => {
    if (!activeGroup.value) return [];
    const byNumber = new Map(tasks.value.map(task => [task.number, task]));
    return activeGroup.value.taskNumbers
      .map(num => byNumber.get(num))
      .filter((task): task is SearchTask => Boolean(task));
  });

  function replaceHash(hash: string) {
    if (!import.meta.client) return;
    try {
      history.replaceState(null, '', `${location.pathname}${location.search}${hash}`);
    } catch {}
  }

  function openTaskDetail(number: number) {
    if (!tasks.value.some(task => task.number === number)) return;
    activeGroupNumber.value = null;
    activeDetailNumber.value = number;
    replaceHash(`#task-${number}`);
  }

  function closeTaskDetail() {
    activeDetailNumber.value = null;
    if (import.meta.client && location.hash.startsWith('#task-')) replaceHash('');
  }

  function openGroupDetail(number: number) {
    if (!groups.value.some(group => group.number === number)) return;
    activeDetailNumber.value = null;
    activeGroupNumber.value = number;
    replaceHash(`#group-${number}`);
  }

  function closeGroupDetail() {
    activeGroupNumber.value = null;
    if (import.meta.client && location.hash.startsWith('#group-')) replaceHash('');
  }

  function checkHashDeepLink(hash = '') {
    if (!import.meta.client) return;
    const target = hash || location.hash;
    const taskMatch = /^#task-(\d+)$/.exec(target);
    if (taskMatch) {
      openTaskDetail(Number(taskMatch[1]));
      return;
    }
    const groupMatch = /^#group-(\d+)$/.exec(target);
    if (groupMatch) openGroupDetail(Number(groupMatch[1]));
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
      filters.group = 'all';
      filters.level = 'all';
      filters.tag = 'all';
      filters.label = '';
      filters.year = 'all';
      filters.sort = 'newest';
      filters.mine = 'all';
      filters.readyOnly = false;
      filters.view = 'auto';
      filters.q = '';
      filters.page = 1;
    }
    const status = params.get('status')?.trim().toLowerCase();
    if (status && ['all', 'available', 'claimed', 'completed', 'needs-review'].includes(status)) filters.status = status;
    const project = params.get('project')?.trim().toLowerCase();
    if (project && (project === 'all' || projectIds.includes(project))) filters.project = project;
    const group = params.get('group')?.trim().toLowerCase();
    if (group && (group === 'all' || group === 'standalone' || groups.value.some(g => String(g.number) === group))) {
      filters.group = group;
    }
    const ready = params.get('ready')?.trim().toLowerCase();
    if (ready === '1' || ready === 'true') filters.readyOnly = true;
    const view = params.get('view')?.trim().toLowerCase();
    if (view === 'groups' || view === 'flat') filters.view = view;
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
    if (mine && signedIn.value && ['all', 'claimed', 'completed', 'mentored', 'review'].includes(mine)) filters.mine = mine;
    const q = params.get('q');
    if (q) filters.q = q;
  }

  function syncUrlFromFilters() {
    if (!import.meta.client) return;
    const params = new URLSearchParams(location.search);
    for (const key of ['status', 'project', 'group', 'ready', 'view', 'level', 'tag', 'label', 'year', 'sort', 'mine', 'q', 'page']) {
      params.delete(key);
    }
    if (filters.status !== 'all') params.set('status', filters.status);
    if (filters.project !== 'all') params.set('project', filters.project);
    if (filters.group !== 'all') params.set('group', filters.group);
    if (filters.readyOnly) params.set('ready', '1');
    if (filters.view !== 'auto') params.set('view', filters.view);
    if (filters.level !== 'all') params.set('level', filters.level);
    if (filters.tag !== 'all') params.set('tag', filters.tag);
    if (filters.label) params.set('label', filters.label);
    if (filters.year !== 'all') params.set('year', filters.year);
    if (filters.sort !== 'newest') params.set('sort', filters.sort);
    if (filters.mine !== 'all') params.set('mine', filters.mine);
    if (filters.q.trim()) params.set('q', filters.q.trim());
    const qs = params.toString();
    try {
      history.replaceState(history.state, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`);
    } catch {}
  }

  // --- Replacement after live sync ---

  function knownUsers() {
    return new Map([...knownMentorAvatars.entries()].map(([login, mentor]) => [login, {id: mentor.id, login: mentor.login}]));
  }

  function replaceTasks(items: TaskItem[], nextGroups?: TaskGroupItem[]) {
    tasks.value = hydrateSearchIndex(items, projectMap);
    if (nextGroups) groups.value = nextGroups;
    for (const item of tasks.value) {
      for (const mentor of item.mentorDetails ?? []) {
        knownMentorAvatars.set(mentor.login.toLowerCase(), mentor);
      }
    }
    filters.page = Math.min(filters.page, pageCount.value);
    if (activeDetailNumber.value !== null && !tasks.value.some(task => task.number === activeDetailNumber.value)) {
      closeTaskDetail();
    }
    if (activeGroupNumber.value !== null && !groups.value.some(group => group.number === activeGroupNumber.value)) {
      closeGroupDetail();
    }
  }

  watch(years, list => {
    if (filters.year !== 'all' && !list.map(String).includes(filters.year)) filters.year = 'all';
  });

  watch(signedIn, value => {
    if (!value && filters.mine !== 'all') filters.mine = 'all';
  });

  watch(filters, () => {
    if (urlReady) syncUrlFromFilters();
  });

  watch(() => route.query, query => {
    if (!urlReady || !import.meta.client) return;
    readFiltersFromUrl(queryToParams(query), true);
  }, {deep: true});

  watch(() => route.hash, hash => {
    if (!urlReady || !import.meta.client) return;
    if (hash.startsWith('#task-') || hash.startsWith('#group-')) checkHashDeepLink(hash);
  });

  function handleHashChange() {
    if (location.hash.startsWith('#task-') || location.hash.startsWith('#group-')) checkHashDeepLink();
  }

  onMounted(async () => {
    await router.isReady();
    readFiltersFromUrl(queryToParams(route.query));
    filters.page = Math.max(1, filters.page);
    await nextTick();
    urlReady = true;
    syncUrlFromFilters();
    checkHashDeepLink(route.hash);
    window.addEventListener('hashchange', handleHashChange);
  });

  onNuxtReady(() => {
    if (urlReady) syncUrlFromFilters();
  });
  const stopAfterEach = import.meta.client
    ? router.afterEach(to => {
      if (to.query.page === undefined) return;
      const query = {...to.query};
      delete query.page;
      void router.replace({path: to.path, query, hash: to.hash});
    })
    : null;

  onBeforeUnmount(() => {
    if (import.meta.client) window.removeEventListener('hashchange', handleHashChange);
    stopAfterEach?.();
  });

  return {
    tasks,
    groups,
    filters,
    levels,
    stats,
    hasGroups,
    hasBlockedTasks,
    statusCounts,
    years,
    projects,
    projectCounts,
    groupFacets,
    standaloneCount,
    tagFacets,
    myTaskCounts,
    profileHref,
    filteredTasks,
    groupedSections,
    effectiveView,
    visibleTasks,
    pageCount,
    currentPage,
    activeProject,
    hasFilters,
    paginationStatus,
    activeTask,
    activeGroup,
    activeGroupTasks,
    signedIn,
    accountUser,
    accountProfile,
    projectName,
    selectStatus,
    selectProject,
    selectGroup,
    toggleReadyOnly,
    setView,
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
    toggleGroupPill,
    openTaskDetail,
    closeTaskDetail,
    openGroupDetail,
    closeGroupDetail,
    knownUsers,
    replaceTasks,
  };
}
