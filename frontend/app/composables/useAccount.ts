// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Visitor account: local session, public GitHub data, MFCP profile matching and the sign-in action.
Usage:
  const account = useAccount()
  await account.signIn('zevorn')
  account.session.value?.mfcpProfile?.level
*/

import {computed} from 'vue';
import type {Participant, TaskItem} from '~~/shared/types';
import {USERNAME_RE, profileUrl} from '~/utils/github';

export interface AccountSession {
  login: string;
  githubUser: Record<string, any>;
  mfcpProfile: Participant | null;
  leaderboardCount: number | null;
  cachedAt: string;
}

export interface MyTasks {
  claimed: TaskItem[];
  completed: TaskItem[];
  mentored: TaskItem[];
}

export type SignInErrorCode = 'EMPTY' | 'INVALID' | 'NOT_FOUND' | 'RATE_LIMIT' | 'NETWORK';

export class SignInError extends Error {
  code: SignInErrorCode;

  constructor(code: SignInErrorCode) {
    super(code);
    this.name = 'SignInError';
    this.code = code;
  }
}

export function signInErrorKey(error: unknown): string {
  const code = error instanceof SignInError ? error.code : 'NETWORK';
  return ({
    EMPTY: 'account.error.empty',
    INVALID: 'account.error.invalidFormat',
    NOT_FOUND: 'account.error.notFound',
    RATE_LIMIT: 'account.error.rate',
    NETWORK: 'account.error.network',
  } as const)[code];
}

const SESSION_KEY = 'mfcp.github.session.v1';

const session = () => useState<AccountSession | null>('mfcp-account-session', () => null);
const dialogOpen = () => useState<boolean>('mfcp-account-dialog', () => false);
const profileIndex = () => useState<Record<string, any> | null>('mfcp-profile-index', () => null);
const tasksData = () => useState<TaskItem[] | null>('mfcp-tasks-data', () => null);
// One-shot focus request between the header account button and the /profile/ sign-in card, replacing direct DOM lookups.
const profileSignInFocus = () => useState<boolean>('mfcp-profile-sign-in-focus', () => false);

function readCache(): AccountSession | null {
  if (!import.meta.client) return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.githubUser?.login) return null;
    return {
      login: parsed.githubUser.login,
      githubUser: parsed.githubUser,
      mfcpProfile: parsed.mfcpProfile ?? null,
      leaderboardCount: parsed.leaderboardCount ?? null,
      cachedAt: parsed.cachedAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function saveCache(value: AccountSession | null) {
  if (!import.meta.client) return;
  try {
    if (!value) {
      localStorage.removeItem(SESSION_KEY);
      return;
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify({
      login: value.githubUser.login,
      githubUser: value.githubUser,
      mfcpProfile: value.mfcpProfile,
      leaderboardCount: value.leaderboardCount,
      cachedAt: value.cachedAt,
    }));
  } catch {}
}

export function myTasks(user: Record<string, any> | null | undefined, tasks: TaskItem[]): MyTasks {
  if (!user) return {claimed: [], completed: [], mentored: []};
  const id = user.id;
  const login = String(user.login ?? '').toLowerCase();
  const isAssignee = (task: TaskItem) => (task.assignees ?? []).some(person =>
    (id && person.id === id) || person.login?.toLowerCase() === login);
  const isMentor = (task: TaskItem) => (task.mentors ?? []).some(mentor => mentor.toLowerCase() === login);
  return {
    claimed: tasks.filter(task => task.status === 'claimed' && isAssignee(task)),
    completed: tasks.filter(task => task.status === 'completed' && isAssignee(task)),
    mentored: tasks.filter(isMentor),
  };
}

export function useAccount() {
  const current = session();
  const open = dialogOpen();
  const index = profileIndex();
  const tasks = tasksData();

  const isSignedIn = computed(() => Boolean(current.value?.githubUser));

  const loadProfileIndex = async (): Promise<Record<string, any>> => {
    if (index.value) return index.value;
    const response = await fetch(`${useRuntimeConfig().app.baseURL}data/profile-index.json`, {cache: 'no-cache'});
    if (!response.ok) throw new Error(`Profile index HTTP ${response.status}`);
    index.value = await response.json();
    return index.value!;
  };

  const loadTasks = async () => {
    if (tasks.value) return tasks.value;
    const response = await fetch(`${useRuntimeConfig().app.baseURL}data/tasks-data.json`, {cache: 'no-cache'});
    if (!response.ok) throw new Error(`Task snapshot HTTP ${response.status}`);
    const data = await response.json();
    tasks.value = Array.isArray(data.items) ? data.items : [];
    return tasks.value;
  };

  const fetchGitHubUser = async (login: string) => {
    const response = await fetch(`https://api.github.com/users/${encodeURIComponent(login)}`, {
      headers: {Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28'},
    });
    if (response.status === 404) throw new SignInError('NOT_FOUND');
    if (response.status === 403) throw new SignInError('RATE_LIMIT');
    if (!response.ok) throw new SignInError('NETWORK');
    return response.json();
  };

  const resolveSession = async (rawLogin: string): Promise<AccountSession> => {
    const login = rawLogin.trim().replace(/^@/, '');
    if (!login) throw new SignInError('EMPTY');
    if (!USERNAME_RE.test(login)) throw new SignInError('INVALID');
    const profile = await loadProfileIndex();
    let githubUser: Record<string, any>;
    try {
      githubUser = await fetchGitHubUser(login);
    } catch (error) {
      const registered = (profile.participants ?? []).find(
        (item: Participant) => item.login.toLowerCase() === login.toLowerCase(),
      );
      if (!registered) throw error;   // GitHub is down and this person is not in the local index, so fail
      githubUser = {id: registered.id, login: registered.login, avatar_url: registered.avatarUrl, html_url: registered.githubUrl};
    }
    const mfcpProfile = (profile.participants ?? []).find((item: Participant) => item.id === githubUser.id) ?? null;
    return {
      login: githubUser.login,
      githubUser,
      mfcpProfile,
      leaderboardCount: profile.leaderboardCount ?? null,
      cachedAt: new Date().toISOString(),
    };
  };

  const init = () => {
    if (!import.meta.client || current.value) return;
    current.value = readCache();
  };

  const signIn = async (rawLogin: string) => {
    const next = await resolveSession(rawLogin);
    current.value = next;
    saveCache(next);
    open.value = false;
    await navigateTo(profileUrl(next.githubUser.login, Boolean(next.mfcpProfile)));
    if (import.meta.client) (document.activeElement as HTMLElement | null)?.blur();   // the legacy site did a full page load, leaving focus at the document root
    return next;
  };

  const signOut = () => {
    current.value = null;
    tasks.value = null;
    saveCache(null);
  };

  const openDialog = () => {
    open.value = true;
  };
  const closeDialog = () => {
    open.value = false;
  };
  const requestProfileSignInFocus = () => {
    profileSignInFocus().value = true;   // the sign-in card resets it to false as soon as it consumes the request
  };

  return {
    session: current,
    isSignedIn,
    dialogOpen: open,
    profileIndex: index,
    tasksData: tasks,
    profileSignInFocus: profileSignInFocus(),
    init,
    signIn,
    signOut,
    openDialog,
    closeDialog,
    requestProfileSignInFocus,
    loadProfileIndex,
    loadTasks,
    fetchGitHubUser,
    resolveSession,
  };
}
