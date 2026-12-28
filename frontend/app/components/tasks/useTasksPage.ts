// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Task page state: initial snapshot, filters (including project -> group -> task hierarchy & ready-only),
URL query and hash (#task-N / #group-N), sorting, grouped/flat views, pagination and counts.

Default view: tasks available to claim in the current program year. "/tasks/" always means that view, so it moves to
the next year by itself; as soon as any condition is set, the URL states status and year explicitly, and a link that
names a condition without them (e.g. ?group=469) covers every status and every year.
*/

import {computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch} from 'vue';
import type {FilterBarItem} from 'endfield-ui';
import type {Localized, Participant, TaskGroupItem, TaskItem, TaskTag} from '~~/shared/types';
import {needsReview, TASK_TOPIC_TAGS} from '@mfcp/shared/task-issue.mjs';
import {programYearAt} from '@mfcp/shared/time.mjs';
import {myTasks, useAccount} from '~/composables/useAccount';
import {profileUrl} from '~/utils/github';
import {taskCopy} from './tasks-copy';

export interface TasksPayload {
  builtAt: string;
  rulesPoints: number[];
  stats: {total: number; available: number; claimed: number; completed: number; closed: number};
  projectStats?: Record<string, {total: number; available: number; claimed: number; completed: number}>;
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
  total: number;
  ready: number;
  claimed: number;
  completed: number;
}

export interface GroupedTaskSection {
  group: TaskGroupItem;
  tasks: SearchTask[];
}

export interface MyTaskCounts {
  claimed: number;
  completed: number;
  mentored: number;
  review: number;
}

export interface StatusCounts {
  all: number;
  available: number;
  claimed: number;
  review: number;
  completed: number;
}

const PAGE_SIZE = 18;

const DEFAULT_STATUS = 'available';
const STATUSES = ['all', 'available', 'claimed', 'completed', 'needs-review'];
const CONDITION_KEYS = ['status', 'project', 'group', 'ready', 'level', 'tag', 'label', 'year', 'mine', 'q'];
const VIEW_KEYS = ['view', 'sort', 'page'];

/** Marks the history entry added when a detail opens, so closing it can go back instead of adding another entry. */
const DETAIL_ENTRY = 'mfcpTaskDetail';

function stripTags(html: string | null) {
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
      item.titleI18n.zh,
      item.titleI18n.en,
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
      stripTags(item.bodyHtmlEn),
    ].join(' ').toLowerCase(),
  }));
}

export function useTasksPage(payload: TasksPayload) {
  const {t, locale, localized} = useI18n();
  const route = useRoute();
  const router = useRouter();
  const {session} = useAccount();

  const baseProjects = payload.facets.projects ?? [];
  const levels = payload.facets.levels ?? [];
  const rulesPoints = payload.rulesPoints ?? [0, 10, 30, 60, 100];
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

  const programYear = useProgramYear(() => payload.builtAt);
  const currentYear = computed(() => programYear.value ?? programYearAt(payload.builtAt));

  function defaultFilters(): TaskFilterState {
    return {
      status: DEFAULT_STATUS,
      project: 'all',
      group: 'all',
      level: 'all',
      tag: 'all',
      label: '',
      year: String(currentYear.value),
      sort: 'newest',
      mine: 'all',
      readyOnly: false,
      view: 'auto',
      q: '',
      page: 1,
    };
  }

  const filters = reactive<TaskFilterState>(defaultFilters());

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

  // --- Filter options ---

  const hasBlockedTasks = computed(() => tasks.value.some(task => Boolean(task.isBlocked)));
  const hasGroups = computed(() => groups.value.length > 0);

  // The current year stays selectable even before its first task is published.
  const years = computed(() => [...new Set([
    currentYear.value,
    ...tasks.value.map(task => task.year).filter((year): year is number => year !== null),
  ])].sort((a, b) => b - a));

  const searchTokens = computed(() => {
    const query = filters.q.trim().toLowerCase();
    return query ? query.split(/\s+/).filter(Boolean) : [];
  });

  function matchesStatus(task: SearchTask) {
    if (filters.status === 'needs-review') return needsReview(task);
    return filters.status === 'all' || task.status === filters.status;
  }

  function matchesFilters(task: SearchTask, tokens: string[], omit?: 'status' | 'project' | 'group') {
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
    if (filters.tag !== 'all' && !(task.tags ?? []).includes(filters.tag)) return false;
    if (filters.label && !(task.labels ?? []).some(label => label.toLowerCase() === filters.label)) return false;
    if (filters.year !== 'all' && String(task.year ?? '') !== filters.year) return false;
    if (filters.mine !== 'all' && signedIn.value) {
      const mine = myTaskNumbers.value[filters.mine as keyof typeof myTaskNumbers.value];
      if (!mine.has(task.number)) return false;
    }
    if (tokens.length && !tokens.every(token => task._searchText.includes(token))) return false;
    return true;
  }

  const scopedForOverview = computed(() => {
    const tokens = searchTokens.value;
    return tasks.value.filter(task => {
      if (!matchesStatus(task)) return false;
      if (filters.readyOnly && !(task.status === 'available' && !task.isBlocked)) return false;
      if (filters.level !== 'all' && String(task.level ?? '') !== filters.level) return false;
      if (filters.tag !== 'all' && !(task.tags ?? []).includes(filters.tag)) return false;
      if (filters.label && !(task.labels ?? []).some(label => label.toLowerCase() === filters.label)) return false;
      if (filters.year !== 'all' && String(task.year ?? '') !== filters.year) return false;
      if (tokens.length && !tokens.every(token => task._searchText.includes(token))) return false;
      return true;
    });
  });

  const totalOverviewCount = computed(() => scopedForOverview.value.length);

  const scopedForProject = computed(() => {
    const tokens = searchTokens.value;
    return tasks.value.filter(task => matchesFilters(task, tokens, 'project'));
  });

  const totalProjectCount = computed(() => scopedForProject.value.length);

  const projectCounts = computed(() => {
    const scoped = scopedForProject.value;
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

  const projectStats = computed<Record<string, {total: number; available: number; claimed: number; completed: number}>>(() => {
    if (payload.projectStats) return payload.projectStats;
    const derived: Record<string, {total: number; available: number; claimed: number; completed: number}> = {};
    for (const id of projectIds) {
      const list = tasks.value.filter(task => task.projects.includes(id));
      derived[id] = {
        total: list.length,
        available: list.filter(task => task.status === 'available').length,
        claimed: list.filter(task => task.status === 'claimed').length,
        completed: list.filter(task => task.status === 'completed').length,
      };
    }
    return derived;
  });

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
      .filter(group => (group.state === 'open' || String(group.number) === filters.group)
        && (filters.project === 'all' || group.projects.includes(filters.project) || String(group.number) === filters.group))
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
          total: group.stats.total,
          ready: group.stats.ready,
          claimed: group.stats.claimed,
          completed: group.stats.completed,
        };
      })
      .filter(facet => facet.total > 0 || facet.count > 0 || String(facet.number) === filters.group);
  });

  const standaloneCount = computed(() => {
    if (!groups.value.length) return 0;
    const tokens = searchTokens.value;
    return tasks.value.filter(task => !task.groupNumber && matchesFilters(task, tokens, 'group')).length;
  });

  // --- Filter, sort, view mode, pagination ---

  const scopedForStatus = computed(() => {
    const tokens = searchTokens.value;
    return tasks.value.filter(task => matchesFilters(task, tokens, 'status'));
  });

  const statusCounts = computed<StatusCounts>(() => {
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

  const selectedGroup = computed<TaskGroupItem | null>(() => {
    if (filters.group === 'all' || filters.group === 'standalone') return null;
    return groups.value.find(group => String(group.number) === filters.group) ?? null;
  });

  const selectedGroupTasks = computed<SearchTask[]>(() => {
    if (!selectedGroup.value) return [];
    const byNumber = new Map(tasks.value.map(task => [task.number, task]));
    return selectedGroup.value.taskNumbers
      .map(num => byNumber.get(num))
      .filter((task): task is SearchTask => Boolean(task));
  });

  /** Stable key for smooth list/header transitions; excludes search text so typing never flickers. */
  const channelTransitionKey = computed(() => [
    filters.mine,
    filters.group,
    filters.project,
    filters.status,
    filters.year,
    filters.level,
    filters.readyOnly ? 'ready' : 'any',
    currentPage.value,
  ].join('|'));

  // --- Active conditions, shown as removable chips ---

  const MINE_LABELS: Record<string, () => string> = {
    claimed: () => t('tasks.mine.claimed'),
    completed: () => t('tasks.mine.completed'),
    mentored: () => t('tasks.mine.mentored'),
    review: () => localized(taskCopy.myReviews),
  };

  function groupLabel(value: string) {
    if (value === 'standalone') return localized(taskCopy.standaloneGroup);
    const group = groups.value.find(item => String(item.number) === value);
    if (!group) return `#${value}`;
    return localized(group.shortLabelI18n ?? group.titleI18n) || group.displayTitle;
  }

  // Status, search text and the current year already have a visible control, so they get no chip.
  const activeItems = computed<FilterBarItem[]>(() => {
    const items: FilterBarItem[] = [];
    if (filters.year !== 'all' && filters.year !== String(currentYear.value)) {
      items.push({key: 'year', group: localized(taskCopy.filterYear), label: filters.year});
    }
    if (filters.project !== 'all') {
      items.push({key: 'project', group: localized(taskCopy.filterProject), label: projectName(filters.project)});
    }
    if (filters.group !== 'all') {
      items.push({key: 'group', group: localized(taskCopy.filterGroup), label: groupLabel(filters.group)});
    }
    if (filters.level !== 'all') {
      items.push({key: 'level', group: localized(taskCopy.filterLevel), label: `L${filters.level}`});
    }
    if (filters.tag !== 'all') {
      items.push({key: 'tag', group: t('tasks.filter.tag'), label: localized(topicTagMap.get(filters.tag)?.label) || filters.tag});
    }
    if (filters.label) items.push({key: 'label', group: 'GitHub', label: filters.label});
    if (filters.readyOnly) items.push({key: 'ready', label: localized(taskCopy.readyOnly)});
    if (filters.mine !== 'all') items.push({key: 'mine', label: MINE_LABELS[filters.mine]?.() ?? filters.mine});
    return items;
  });

  function removeItem(key: string) {
    const defaults = defaultFilters();
    if (key === 'ready') filters.readyOnly = false;
    else if (key === 'mine') selectMine('all');
    else if (key === 'year' || key === 'project' || key === 'group' || key === 'level' || key === 'tag' || key === 'label') {
      filters[key] = defaults[key];
    }
    filters.page = 1;
  }

  const paginationStatus = computed(() => locale.value === 'en'
    ? `Page ${currentPage.value} of ${pageCount.value}`
    : `第 ${currentPage.value} / ${pageCount.value} 页`);

  function projectName(id: string) {
    return projectMap.get(id) ?? id;
  }

  // --- Filter actions ---

  function selectStatus(status: string) {
    filters.status = status;
    filters.page = 1;
  }

  function selectProject(project: string) {
    if (filters.mine !== 'all') selectMine('all');
    filters.project = project;
    if (filters.group !== 'all' && filters.group !== 'standalone') {
      const selected = groups.value.find(g => String(g.number) === filters.group);
      if (selected && filters.project !== 'all' && !selected.projects.includes(filters.project)) {
        filters.group = 'all';
      }
    }
    filters.page = 1;
  }

  function selectGroup(group: string) {
    if (filters.mine !== 'all') selectMine('all');
    filters.group = group;
    if (group !== 'all' && group !== 'standalone') {
      const targetGroup = groups.value.find(g => String(g.number) === group);
      if (targetGroup && filters.project !== 'all' && !targetGroup.projects.includes(filters.project)) {
        filters.project = 'all';
      }
      const groupTasks = tasks.value.filter(task => String(task.groupNumber ?? '') === group);
      if (groupTasks.length) {
        // Widen year/status automatically when a spotlight group lives in another year (e.g. 2027) or has no unclaimed tasks left.
        if (filters.year !== 'all' && !groupTasks.some(task => String(task.year ?? '') === filters.year)) {
          filters.year = 'all';
        }
        const yearScoped = filters.year === 'all'
          ? groupTasks
          : groupTasks.filter(task => String(task.year ?? '') === filters.year);
        if (filters.status !== 'all' && !yearScoped.some(matchesStatus)) {
          filters.status = 'all';
          filters.readyOnly = false;
        }
      }
    }
    filters.page = 1;
  }

  function selectAllChannel() {
    if (filters.mine !== 'all') selectMine('all');
    filters.project = 'all';
    filters.group = 'all';
    filters.page = 1;
  }

  function setReadyOnly(value: boolean) {
    filters.readyOnly = value;
    if (value) filters.status = 'available';   // only available tasks can be ready to claim
    filters.page = 1;
  }

  function setView(view: 'groups' | 'flat') {
    filters.view = view;
    filters.page = 1;
  }

  function selectLevel(level: string) {
    filters.level = level;
    filters.page = 1;
  }

  /** L1 tasks open to newcomers; selecting it again clears the level. */
  function toggleBeginner() {
    if (filters.level === '1') {
      selectLevel('all');
      return;
    }
    filters.status = 'available';
    selectLevel('1');
  }

  /** My tasks span every status and year, matching the counts on the buttons; leaving them restores the default view. */
  function selectMine(mine: string) {
    const next = filters.mine === mine ? 'all' : mine;
    if (next === filters.mine) return;
    const defaults = defaultFilters();
    filters.status = next === 'all' ? defaults.status : 'all';
    filters.year = next === 'all' ? defaults.year : 'all';
    if (next !== 'all') filters.readyOnly = false;
    filters.mine = next;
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

  /** Clears every condition; the selected status tab, sorting and view stay as they are. */
  function resetFilters() {
    const {status, sort, view} = filters;
    Object.assign(filters, defaultFilters(), {status, sort, view});
  }

  /** Way out of an empty result: every task, whatever its status or year. */
  function showAllTasks() {
    resetFilters();
    filters.status = 'all';
    filters.year = 'all';
  }

  async function changePage(delta: number) {
    filters.page = Math.max(1, Math.min(currentPage.value + delta, pageCount.value));
    if (!import.meta.client) return;
    await nextTick();
    const board = document.getElementById('tasks-board');
    board?.scrollIntoView({block: 'start'});
    board?.focus({preventScroll: true});
  }

  // --- Detail drawers (#task-N and #group-N) ---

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

  function detailOpen() {
    return activeDetailNumber.value !== null || activeGroupNumber.value !== null;
  }

  /** Opening from the list adds one history entry, so the browser's Back closes the detail; moving between details reuses it. */
  function showDetailHash(hash: string, wasOpen: boolean) {
    if (!import.meta.client || location.hash === hash) return;
    const url = `${location.pathname}${location.search}${hash}`;
    try {
      if (wasOpen) history.replaceState(history.state, '', url);
      else history.pushState({...history.state, [DETAIL_ENTRY]: true}, '', url);
    } catch {}
  }

  function openTaskDetail(number: number) {
    if (!tasks.value.some(task => task.number === number)) return;
    const wasOpen = detailOpen();
    activeGroupNumber.value = null;
    activeDetailNumber.value = number;
    showDetailHash(`#task-${number}`, wasOpen);
  }

  function openGroupDetail(number: number) {
    if (!groups.value.some(group => group.number === number)) return;
    const wasOpen = detailOpen();
    activeDetailNumber.value = null;
    activeGroupNumber.value = number;
    showDetailHash(`#group-${number}`, wasOpen);
  }

  function closeDetail() {
    if (!detailOpen()) return;
    activeDetailNumber.value = null;
    activeGroupNumber.value = null;
    if (!import.meta.client || !/^#(?:task|group)-/.test(location.hash)) return;
    if (history.state?.[DETAIL_ENTRY]) {
      history.back();
      return;
    }
    try {
      history.replaceState(history.state, '', `${location.pathname}${location.search}`);
    } catch {}
  }

  /** Makes the open detail follow the address bar: deep links, in-page links and Back / Forward. */
  function followHash(hash: string) {
    const match = /^#(task|group)-(\d+)$/.exec(hash);
    if (match?.[1] === 'task') openTaskDetail(Number(match[2]));
    else if (match) openGroupDetail(Number(match[2]));
    else {
      activeDetailNumber.value = null;
      activeGroupNumber.value = null;
    }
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

  function readFiltersFromUrl(params = new URLSearchParams()) {
    if (!import.meta.client) return;
    Object.assign(filters, defaultFilters());
    if (CONDITION_KEYS.some(key => params.get(key)?.trim())) {
      filters.status = 'all';
      filters.year = 'all';
    }
    const status = params.get('status')?.trim().toLowerCase();
    if (status && STATUSES.includes(status)) filters.status = status;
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
    const page = Number(params.get('page'));
    if (Number.isInteger(page) && page > 1) filters.page = page;
  }

  function isDefaultScope() {
    const defaults = defaultFilters();
    return !filters.q.trim() && !filters.readyOnly
      && (['status', 'year', 'project', 'group', 'level', 'tag', 'label', 'mine'] as const)
        .every(key => filters[key] === defaults[key]);
  }

  function syncUrlFromFilters() {
    if (!import.meta.client) return;
    const params = new URLSearchParams(location.search);
    for (const key of [...CONDITION_KEYS, ...VIEW_KEYS]) params.delete(key);
    if (!isDefaultScope()) {
      params.set('status', filters.status);
      params.set('year', filters.year);
    }
    if (filters.project !== 'all') params.set('project', filters.project);
    if (filters.group !== 'all') params.set('group', filters.group);
    if (filters.readyOnly) params.set('ready', '1');
    if (filters.view !== 'auto') params.set('view', filters.view);
    if (filters.level !== 'all') params.set('level', filters.level);
    if (filters.tag !== 'all') params.set('tag', filters.tag);
    if (filters.label) params.set('label', filters.label);
    if (filters.sort !== 'newest') params.set('sort', filters.sort);
    if (filters.mine !== 'all') params.set('mine', filters.mine);
    if (filters.q.trim()) params.set('q', filters.q.trim());
    if (currentPage.value > 1) params.set('page', String(currentPage.value));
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
    if (detailOpen() && !activeTask.value && !activeGroup.value) closeDetail();
  }

  watch(years, list => {
    if (filters.year !== 'all' && !list.map(String).includes(filters.year)) filters.year = String(currentYear.value);
  });

  watch(signedIn, value => {
    if (!value) selectMine('all');
  });

  watch(filters, () => {
    if (urlReady) syncUrlFromFilters();
  });

  watch(() => route.query, query => {
    if (!urlReady || !import.meta.client) return;
    readFiltersFromUrl(queryToParams(query));
  }, {deep: true});

  watch(() => route.hash, hash => {
    if (urlReady && import.meta.client && hash) followHash(hash);
  });

  function handleHashChange() {
    followHash(location.hash);
  }

  onMounted(async () => {
    await router.isReady();
    readFiltersFromUrl(queryToParams(route.query));
    await nextTick();
    urlReady = true;
    syncUrlFromFilters();
    followHash(route.hash || location.hash);
    window.addEventListener('hashchange', handleHashChange);
  });

  onNuxtReady(() => {
    if (urlReady) syncUrlFromFilters();
  });

  onBeforeUnmount(() => {
    if (import.meta.client) window.removeEventListener('hashchange', handleHashChange);
  });

  return {
    tasks,
    groups,
    filters,
    levels,
    rulesPoints,
    hasGroups,
    hasBlockedTasks,
    statusCounts,
    years,
    projects,
    projectStats,
    totalOverviewCount,
    totalProjectCount,
    groupFacets,
    standaloneCount,
    myTaskCounts,
    profileHref,
    filteredTasks,
    groupedSections,
    effectiveView,
    visibleTasks,
    pageCount,
    currentPage,
    activeProject,
    selectedGroup,
    selectedGroupTasks,
    channelTransitionKey,
    activeItems,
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
    selectAllChannel,
    setReadyOnly,
    setView,
    selectLevel,
    toggleBeginner,
    selectMine,
    setSearch,
    setYear,
    setSort,
    removeItem,
    resetFilters,
    showAllTasks,
    changePage,
    openTaskDetail,
    openGroupDetail,
    closeDetail,
    knownUsers,
    replaceTasks,
  };
}
