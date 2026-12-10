// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Profile page state: folds the person/lookup handed in by the page shell into a single view, then derives the four panels and the level bar.
Usage example:
  const profile = await useProfile(props)
  profile.view.value.person
  profile.taskSlice.value
Four modes:
  - Signed out: view.githubUser is empty and only the sign-in card shows.
  - Owner: view.person comes from the session and view.isOwn is true.
  - Registered other: the /<login>/ page shell passes person in through /api/profile.
  - Unregistered lookup: /profile/?user=... checks profile-index first, then fetches public GitHub data.
*/

import type {Participant, Rules, TaskItem} from '~~/shared/types';
import {myTasks as tasksForViewer, SignInError} from '~/composables/useAccount';
import {profileUrl} from '~/utils/github';

export interface ProfileProps {
  person?: Participant | null;          // registered participant, resolved by the page shell
  leaderboardCount?: number | null;     // leaderboard size, resolved by the page shell; not shown in the hero yet
  rules?: Rules | null;                 // yearly rules, resolved by the page shell; not shown in the hero yet
  lookup?: string;                      // public lookup name from /profile/?user=
}

export interface ProfileView {
  person: Participant | null;           // registered profile; empty for unregistered lookups
  githubUser: Record<string, any> | null; // public GitHub data; from the session cache for the owner
  isOwn: boolean;                       // the viewer is the owner of this profile
}

interface ViewOverride {
  person?: Participant | null;
  githubUser?: Record<string, any> | null;
}

export interface ProfileTaskTab {
  id: string;
  label: string;
  items: TaskItem[];
}

export interface LevelBar {
  progressPct: number;
  rightNote: string;
  steps: Array<{level: number; cls: string}>;
}

// GitHub logins compare lowercase only; local sessions and route params may carry @ or spaces.
const normalizeLogin = (value: unknown) => String(value ?? '').trim().replace(/^@+/, '').toLowerCase();
const sameLogin = (left: unknown, right: unknown) => {
  const first = normalizeLogin(left);    // normalize both sides before comparing
  const second = normalizeLogin(right);  // avoids false mismatches from case and a leading @
  return Boolean(first && second && first === second);
};

// Registered people may not have public data yet; build a minimal user from the profile so the page can render immediately.
const fallbackUser = (person: Participant) => ({
  id: person.id,
  login: person.login,
  name: person.login,
  avatar_url: person.avatarUrl,
  html_url: person.githubUrl,
});

export async function useProfile(props: ProfileProps) {
  const {t, localized} = useI18n();
  const account = useAccount();
  const base = useRuntimeConfig().app.baseURL;       // task anchors and static data share the site prefix
  const {data: siteMeta} = await useSiteMeta();      // read every Nuxt context value before the await
  const override = ref<ViewOverride | null>(null);   // single override entry point for lookup, public data and refresh
  const lookupLogin = computed(() => normalizeLogin(props.lookup));

  // --- assemble the view: page data first, overrides after ---
  const baseView = computed<ProfileView>(() => {
    if (lookupLogin.value) {
      return {person: null, githubUser: null, isOwn: false}; // lookup mode; public data is resolved below
    }
    if (props.person) {
      const sessionUser = account.session.value?.githubUser ?? null;
      const signedInAsPerson = sameLogin(sessionUser?.login, props.person.login);
      return {
        person: props.person,
        githubUser: signedInAsPerson ? sessionUser : fallbackUser(props.person),
        isOwn: signedInAsPerson,
      };
    }
    const sessionUser = account.session.value?.githubUser ?? null; // session data for the owner on /profile/
    return {
      person: account.session.value?.mfcpProfile ?? null,
      githubUser: sessionUser,
      isOwn: Boolean(sessionUser),
    };
  });

  const view = computed<ProfileView>(() => {
    const merged = {...baseView.value, ...(override.value ?? {})};
    return {...merged, isOwn: sameLogin(merged.githubUser?.login, account.session.value?.githubUser?.login)};
  });

  const applyOverride = (patch: ViewOverride) => {
    override.value = {...(override.value ?? {}), ...patch}; // replace only the fields this patch actually carries
  };

  // --- resolve ?user=: registered logins redirect to the profile page, others fetch public GitHub data ---
  let lookupRun = 0;
  const lookupState = ref<'idle' | 'loading' | 'missing' | 'error'>('idle');   // lookup mode exposes an explicit loading / missing / error state to the shell
  const resolveLookup = async () => {
    const login = lookupLogin.value;
    if (!login) return;
    const run = ++lookupRun;
    lookupState.value = 'loading';                       // rapid query changes: only the last run counts
    const index = await account.loadProfileIndex().catch(() => null);
    if (run !== lookupRun) return;
    const participant = (index?.participants ?? []).find((item: Participant) => sameLogin(item.login, login)) ?? null;
    const target = profileUrl(participant?.login ?? login, Boolean(participant));
    if (participant && !target.startsWith('/profile/')) {
      await navigateTo(target, {replace: true});         // registered: switch to the canonical profile URL
      return;
    }
    let githubUser: Record<string, any> | null = null;
    try {
      githubUser = await account.fetchGitHubUser(participant?.login ?? login);
    } catch (error) {
      if (run !== lookupRun) return;
      lookupState.value = error instanceof SignInError && error.code === 'NOT_FOUND' ? 'missing' : 'error';
      return;
    }
    if (run !== lookupRun) return;
    if (!githubUser) {
      lookupState.value = 'missing';
      return;
    }
    const matched = (index?.participants ?? []).find((item: Participant) => item.id === githubUser.id) ?? participant;
    const matchedTarget = profileUrl(matched?.login ?? githubUser.login, Boolean(matched));
    if (matched && !matchedTarget.startsWith('/profile/')) {
      await navigateTo(matchedTarget, {replace: true});  // login mismatch, but the GitHub ID belongs to a registered person
      return;
    }
    applyOverride({person: matched, githubUser});        // null when unregistered; a registered profile still shows when the login collides with a site route
    lookupState.value = 'idle';
  };

  // Registered profile page: public GitHub data only fills in name, avatar and bio.
  const loadPublicUser = async () => {
    if (!props.person) return;                           // the owner's profile comes straight from the session
    const sessionUser = account.session.value?.githubUser ?? null;
    if (sameLogin(sessionUser?.login, props.person.login)) return;
    const user = await account.fetchGitHubUser(props.person.login).catch(() => null);
    if (user) applyOverride({githubUser: user});
  };

  onMounted(() => {
    if (lookupLogin.value) {
      void resolveLookup();
      return;
    }
    void loadPublicUser();
  });

  watch(() => props.lookup, value => {
    if (!import.meta.client) return;
    override.value = null;
    if (normalizeLogin(value)) void resolveLookup();
  });

  watch(() => props.person?.login, () => {
    if (!import.meta.client || lookupLogin.value) return;
    override.value = null;
    void loadPublicUser();
  });

  watch(() => account.session.value?.login, () => {
    if (!props.lookup && !props.person) override.value = null; // drop stale refresh results when the signed-in account changes
  });

  // --- tasks: myTasks rules live in useAccount only; the panels just render ---
  const taskItems = ref<TaskItem[]>([]);
  const myTasks = computed(() => tasksForViewer(view.value.githubUser, taskItems.value));
  watch(() => view.value.githubUser, async user => {
    if (!import.meta.client) return;
    if (!user) {
      taskItems.value = [];
      return;
    }
    const items = await account.loadTasks().catch(() => []);
    taskItems.value = Array.isArray(items) ? items : [];
  }, {immediate: true});

  // --- projects panel: merge declared projects and task-derived projects into one list ---
  const projectItems = computed(() => {
    const person = view.value.person;
    const items: Array<Record<string, any>> = (person?.declaredProjects ?? []).map((item: any) => ({
      ...item,
      declared: true,
      name: localized(item.name),
      ownedTotal: 0,
      ownedCompleted: 0,
      mentoredTotal: 0,
      mentoredCompleted: 0,
      upstreamPrs: 0,
      repositories: [],
    }));
    for (const derived of person?.projects ?? []) {
      const item = items.find(project => project.id === derived.id);
      if (!item) {
        items.push({...derived});
        continue;
      }
      Object.assign(item, {
        ownedTotal: derived.ownedTotal,
        ownedCompleted: derived.ownedCompleted,
        mentoredTotal: derived.mentoredTotal,
        mentoredCompleted: derived.mentoredCompleted,
        upstreamPrs: derived.upstreamPrs,
        repositories: derived.repositories,
      });
    }
    return items;
  });

  const momentCounts = computed(() => {
    const counts = new Map<string, number>();
    for (const moment of view.value.person?.moments ?? []) {
      counts.set(moment.project, (counts.get(moment.project) ?? 0) + 1); // count moments per project
    }
    return counts;
  });

  const projectMomentCount = (project: Record<string, any>) => momentCounts.value.get(project.id) ?? 0;
  const knownIds = computed(() => new Set((siteMeta.value?.projects ?? []).map(project => project.id)));
  const projectPath = (project: Record<string, any>) => knownIds.value.has(project.id)
    ? `/projects/${encodeURIComponent(project.id)}/`
    : `/tasks/?project=${encodeURIComponent(project.id)}`;

  // --- level bar: XP criterion first; fall back to the existing L0/L3 copy when it is missing ---
  const levelBar = computed<LevelBar | null>(() => {
    const person = view.value.person;
    if (!person) return null;
    const xpCriterion = person.criteria?.find(criterion => criterion.key === 'experience');
    let progressPct = 100;
    let rightNote = `${person.stats.experience} XP · ${t('account.levelMax')}`;
    if (xpCriterion) {
      progressPct = Math.min(100, Math.round((xpCriterion.current / xpCriterion.required) * 100));
      rightNote = `${xpCriterion.current} / ${xpCriterion.required} XP → L${person.nextLevel}`;
    } else if (person.level === 0) {
      progressPct = 15;
      rightNote = 'L0 → L1';
    } else if (person.level === 3) {
      progressPct = 85;
      rightNote = `${person.stats.experience} XP · L3 → L4`;
    }
    const steps = [0, 1, 2, 3, 4].map(level => ({
      level,
      cls: level < person.level ? 'is-done' : level === person.level ? 'is-current' : '',
    }));
    return {progressPct, rightNote, steps};
  });

  // --- mentoring metrics: take the larger of the profile stats and the current task snapshot ---
  const mentoredCompletedItems = computed(() => myTasks.value.mentored.filter(task => task.status === 'completed'));
  const mentoredTotal = computed(() => Math.max(view.value.person?.mentoring?.total ?? 0, myTasks.value.mentored.length));
  const mentoredCompleted = computed(() => Math.max(view.value.person?.mentoring?.completed ?? 0, mentoredCompletedItems.value.length));
  const mentoredProjectCount = computed(() => view.value.person?.mentoring?.projectCount
    ?? new Set(myTasks.value.mentored.flatMap(task => task.projects ?? [])).size);

  // --- contributions panel: moments, upstream PRs and recognitions mixed, newest first ---
  const contributions = computed(() => {
    const person = view.value.person;
    return [...(person?.moments ?? []), ...(person?.contributionsList ?? [])]
      .sort((a: any, b: any) => Date.parse(b.at) - Date.parse(a.at));
  });

  const isMomentKind = (item: Record<string, any>) => item.kind === 'maintainer' || item.kind === 'reviewer' || item.kind === 'contributor';
  const contributionProject = (item: Record<string, any>) => {
    const project = projectItems.value.find(entry => entry.id === item.project);
    return project ? localized(project.name) : item.project;
  };

  // --- tasks panel: each tab paginates on its own and the page always stays in range ---
  const TASK_PAGE_SIZE = 6;
  const taskTab = ref('claimed');
  const taskPage = ref(1);
  const taskTabs = computed<ProfileTaskTab[]>(() => [
    {id: 'claimed', label: t('account.tasks.claimed'), items: myTasks.value.claimed},
    {id: 'completed', label: t('account.tasks.completed'), items: myTasks.value.completed},
  ]);
  const activeTaskTab = computed(() => taskTabs.value.find(tab => tab.id === taskTab.value) ?? taskTabs.value[0]!);
  const taskPageCount = computed(() => Math.max(1, Math.ceil(activeTaskTab.value.items.length / TASK_PAGE_SIZE)));
  const taskPageSafe = computed(() => Math.max(1, Math.min(taskPage.value, taskPageCount.value)));
  const taskSlice = computed(() => activeTaskTab.value.items.slice((taskPageSafe.value - 1) * TASK_PAGE_SIZE, taskPageSafe.value * TASK_PAGE_SIZE));

  // --- mentoring panel: same rules as above, only the empty text differs ---
  const mentorTab = ref('all');
  const mentorPage = ref(1);
  const mentorTabs = computed<ProfileTaskTab[]>(() => [
    {id: 'all', label: t('account.tasks.mentoredAll'), items: myTasks.value.mentored},
    {id: 'completed', label: t('account.tasks.mentoredCompleted'), items: mentoredCompletedItems.value},
  ]);
  const activeMentorTab = computed(() => mentorTabs.value.find(tab => tab.id === mentorTab.value) ?? mentorTabs.value[0]!);
  const mentorPageCount = computed(() => Math.max(1, Math.ceil(activeMentorTab.value.items.length / TASK_PAGE_SIZE)));
  const mentorPageSafe = computed(() => Math.max(1, Math.min(mentorPage.value, mentorPageCount.value)));
  const mentorSlice = computed(() => activeMentorTab.value.items.slice((mentorPageSafe.value - 1) * TASK_PAGE_SIZE, mentorPageSafe.value * TASK_PAGE_SIZE));
  const mentorEmptyText = computed(() => myTasks.value.mentored.length ? t('account.tasks.none') : t('account.tasks.noMentoring'));

  // --- contributions pagination ---
  const CONTRIB_PAGE_SIZE = 6;
  const contribPage = ref(1);
  const contribPageCount = computed(() => Math.max(1, Math.ceil(contributions.value.length / CONTRIB_PAGE_SIZE)));
  const contribPageSafe = computed(() => Math.max(1, Math.min(contribPage.value, contribPageCount.value)));
  const contribSlice = computed(() => contributions.value.slice((contribPageSafe.value - 1) * CONTRIB_PAGE_SIZE, contribPageSafe.value * CONTRIB_PAGE_SIZE));

  const selectTaskTab = (id: string) => {
    taskTab.value = id;
    taskPage.value = 1;                                  // back to the first page when switching tabs
  };
  const selectMentorTab = (id: string) => {
    mentorTab.value = id;
    mentorPage.value = 1;
  };
  const goTaskPage = (delta: number) => {
    taskPage.value = Math.max(1, Math.min(taskPageSafe.value + delta, taskPageCount.value));
  };
  const goMentorPage = (delta: number) => {
    mentorPage.value = Math.max(1, Math.min(mentorPageSafe.value + delta, mentorPageCount.value));
  };
  const goContribPage = (delta: number) => {
    contribPage.value = Math.max(1, Math.min(contribPageSafe.value + delta, contribPageCount.value));
  };
  const taskHref = (task: TaskItem) => `${base}tasks/#task-${task.number}`;

  // --- registration hint and share URL ---
  const registrationSnippet = computed(() => JSON.stringify({
    github_login: view.value.githubUser?.login,
    github_id: view.value.githubUser?.id,
  }, null, 2));
  const registerUrl = computed(() => `${siteMeta.value?.meta.repositoryUrl ?? 'https://github.com/missionhub-oss/mfcp'}/blob/main/participants/README.md`);
  const githubLogin = computed(() => String(view.value.githubUser?.login ?? ''));
  const sharePath = computed(() => {
    const login = githubLogin.value;
    return view.value.person
      ? `${encodeURIComponent(login.toLowerCase())}/`
      : `profile/?user=${encodeURIComponent(login)}`;
  });

  // --- refresh and sign out: refresh is the only user action that re-requests the profile ---
  const refreshing = ref(false);
  const refreshProfile = async () => {
    const user = view.value.githubUser;
    if (!user || refreshing.value) return;
    refreshing.value = true;
    try {
      const login = String(user.login);
      // the static site has no /api/profile; re-match from the build-time profile-index.json
      const index = await account.loadProfileIndex().catch(() => null);
      const person = (index?.participants ?? []).find((item: Participant) => sameLogin(item.login, login)) ?? null;
      if (person) {
        const target = profileUrl(person.login, true);
        if (lookupLogin.value && !target.startsWith('/profile/')) {
          await navigateTo(target, {replace: true});     // registered while looking up: switch to the canonical profile page
          return;
        }
        applyOverride({person});
      }
      const freshUser = await account.fetchGitHubUser(login).catch(() => null);
      if (freshUser) applyOverride({githubUser: freshUser});
    } finally {
      refreshing.value = false;
    }
  };

  const signOut = () => {
    override.value = null;
    account.signOut();
  };

  return {
    view,
    signedIn: computed(() => Boolean(view.value.githubUser)),
    lookupState,
    levelBar,
    myTasks,
    mentoredTotal,
    mentoredCompleted,
    mentoredProjectCount,
    projectItems,
    projectMomentCount,
    projectPath,
    contributions,
    isMomentKind,
    contributionProject,
    taskTabs,
    activeTaskTab,
    taskSlice,
    taskPageSafe,
    taskPageCount,
    selectTaskTab,
    goTaskPage,
    mentorTabs,
    activeMentorTab,
    mentorSlice,
    mentorPageSafe,
    mentorPageCount,
    mentorEmptyText,
    selectMentorTab,
    goMentorPage,
    contribSlice,
    contribPageSafe,
    contribPageCount,
    goContribPage,
    taskHref,
    registrationSnippet,
    registerUrl,
    githubLogin,
    sharePath,
    refreshing,
    refreshProfile,
    signOut,
    // data already fetched by the page shell is passed through; the current template does not render it, but ranking and rules panels can use it later.
    leaderboardCount: computed(() => props.leaderboardCount ?? null),
    rules: computed(() => props.rules ?? null),
  };
}
