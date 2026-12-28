/*
Frontend shared types: only the shapes of /api/* and build data, no runtime logic.
When a data field changes, update this file first, then server/api and the pages; type errors show what was missed.
Usage:
  import type {NewsArticle, SiteData} from '~~/shared/types'
  const article: NewsArticle = ...
*/

// One shape for every bilingual field: both languages must always be present
export interface Localized {
  zh: string;
  en: string;
}

// Copy table: keys map one-to-one to t('...') calls in pages
export type Copy = Record<string, Localized>;

export interface Project {
  id: string;   // also used as the route segment and colour class name
  name: string;
  count?: number;
}

// Promotion rules: points maps level → XP, level2/level3 hold the requirements for each level
export interface Rules {
  id: string;
  year: number;
  effective_at: string;
  points: number[];
  level2: Record<string, number>;
  level3: Record<string, number>;
  level4_recommendations: number;
  review_approvals: number;
  upstream_repositories: string[];
  upstream_acceptance: string;
}

// Cumulative participant data; keys grow with the rules, hence the index signature
export interface ParticipantStats {
  experience: number;
  tasks: number;
  pull_requests: number;
  level2_tasks: number;
  level3_tasks: number;
  [key: string]: number;
}

// Participant as shown on the leaderboard and profile pages: display fields are computed at build time, the frontend does not derive them
export interface Participant {
  id: number;
  login: string;
  level: number;
  roles: string[];
  stats: ParticipantStats;
  history: Array<{at: string; href: string; policy: string; title: Localized}>;
  recognitions: Array<{id: string; points: number; reason: string; at: string; href: string}>;
  settledTasks: Array<Record<string, any>>;
  joinedAt: string | null;
  updatedAt: string | null;
  rank: number | null;   // null when not on the leaderboard
  githubUrl: string;
  recordUrl: string;
  avatarUrl: string;
  initials: string;   // letters shown when the avatar fails to load
  nextLevel: number | null;   // null at max level, the page hides the progress bar then
  criteria: Array<{key: string; required: number; current: number; value: number}>;
  mentoring: {total: number; completed: number; projectCount: number};
  contributionsList: Array<Record<string, any>>;
  projects: Array<Record<string, any>>;
  [key: string]: any;
}

// Task tag: id is used for filtering, label is the display name in both languages
export interface TaskTag {
  id: string;
  label: Localized;
  count?: number;
}

export interface TaskDependencyRef {
  number: number;
  title: string;
  titleI18n: Localized;
  status: 'available' | 'claimed' | 'completed' | 'closed';
}

export type BriefSectionKind =
  | 'intro'
  | 'background'
  | 'goals'
  | 'acceptance'
  | 'requirements'
  | 'references'
  | 'contact'
  | 'general';

export interface BriefSection {
  kind: BriefSectionKind;
  html: string;
}

export interface TaskGroupItem {
  number: number;
  title: string;
  displayTitle: string;
  titleI18n?: Localized;
  shortLabelI18n?: Localized;
  category?: 'track' | 'partner';
  badge?: string | null;
  host?: string | null;
  hostI18n?: Localized | null;
  audience?: string | null;
  hardware?: string | null;
  communityLinks?: Array<{label: string; labelEn?: string; href: string}>;
  url: string;
  state: 'open' | 'closed';
  year: number | null;
  projects: string[];
  labels: string[];
  mentors: string[];
  mentorDetails: Array<{id: number | null; login: string; avatarUrl: string; url: string}>;
  author: Record<string, any> | null;
  comments: number;
  createdAt: string | null;
  updatedAt: string | null;
  closedAt: string | null;
  summary: string;
  summaryI18n: Localized;
  bodyHtml: string;
  bodyHtmlEn: string | null;   // null when the issue has no English version
  bodySections?: BriefSection[];
  bodySectionsEn?: BriefSection[] | null;
  taskNumbers: number[];
  levelRange: [number, number] | null;
  stats: {
    total: number;
    ready: number;
    blocked: number;
    claimed: number;
    completed: number;
    closed: number;
  };
}

// A parsed GitHub Task Issue; field sources in shared/task-issue.mjs
export interface TaskItem {
  number: number;
  title: string;
  displayTitle: string;   // title with the "[task]" prefix stripped
  titleI18n: Localized;   // Chinese issue title plus the English one from the mfcp:task comment
  url: string;
  state: string;
  stateReason: string | null;
  status: 'available' | 'claimed' | 'completed' | 'closed';   // drives both filtering and colours on the page
  level: number | null;
  xp: number | null;
  year: number | null;
  projects: string[];
  labels: string[];
  tags: string[];
  tagDetails: TaskTag[];
  assignees: Array<{id: number; login: string; avatarUrl: string; url: string}>;
  mentors: string[];
  mentorDetails: Array<{id: number | null; login: string; avatarUrl: string; url: string}>;
  author: Record<string, any> | null;
  comments: number;
  createdAt: string | null;
  updatedAt: string | null;
  closedAt: string | null;
  summary: string;
  objectives: string[];
  bodyHtml: string;
  bodyHtmlEn: string | null;   // null when the issue has no English version
  bodySections?: BriefSection[];
  bodySectionsEn?: BriefSection[] | null;
  groupNumber?: number | null;
  groupTitle?: string | null;
  groupTitleI18n?: Localized | null;
  groupShortLabelI18n?: Localized | null;
  groupCategory?: 'track' | 'partner' | null;
  groupBadge?: string | null;
  groupOrder?: number | null;
  blockedBy?: TaskDependencyRef[];
  blocking?: TaskDependencyRef[];
  isBlocked?: boolean;
  [key: string]: any;
}

// One-off snapshot of the task board: list, groups, stats and facets all read from here
export interface TaskCatalog {
  items: TaskItem[];
  groups: TaskGroupItem[];
  stats: {total: number; available: number; claimed: number; completed: number; closed: number};
  projectStats: Record<string, {total: number; available: number; claimed: number; completed: number}>;
  facets: {years: number[]; levels: number[]; projects: Array<Project & {count: number}>; tags: TaskTag[]};
}

// Everything about participants, leaderboard, tasks and rules; server/utils/data.ts reads SiteData.program
export interface Program {
  sha: string;
  builtAt: string;
  rules: Rules;
  governance: Record<string, any>;
  participants: Participant[];
  leaderboard: Participant[];
  taskCatalog: TaskCatalog;
  repository: {url: string; stars: number};
  rulesUrl: string;
  stats: {
    participants: number;
    tasks: number;
    inProgressTasks: number;
    completedTasks: number;
    experience: number;
    pullRequests: number;
  };
}

// News: the body stays in Chinese; partner articles also carry a partner slug and join date
export interface NewsArticle {
  title: string;
  summary: string;
  category: 'community' | 'partner';
  date: string;
  published_at: string;
  cover: {src: string; width: number; height: number; alt?: string};
  cover_alt: string;
  featured: boolean;
  partner?: string;
  joined_at?: string;
  source_commit?: string;
  slug: string;
  html: string;
  joinedLabel: Localized | null;
  [key: string]: any;
}

// Blog: the English version may be missing, so en is null; localized* fields are merged at build time
export interface BlogPost {
  title: string;
  summary: string;
  date: string;
  published_at: string;
  author: string;
  tags: string[];
  cover: {src: string; width: number; height: number};
  cover_alt: string;
  featured: boolean;
  video_url?: string;
  slides_path?: string;
  slug: string;
  html: string;
  toc: Array<{id: string; text: string}>;
  en: null | {title: string; summary: string; author: string; html: string; toc: Array<{id: string; text: string}>; minutes: number};
  localizedTitle: Localized;
  localizedSummary: Localized;
  localizedAuthor: Localized;
  readingTime: Localized;
  [key: string]: any;
}

// Job: status controls whether the apply entry point shows; an empty applyMailto falls back to a plain email link
export interface Job {
  title: string;
  company: string;
  industry?: string;
  summary: string;
  location: string;
  employment_type: 'full-time' | 'intern' | 'part-time' | 'contract';
  work_mode?: 'onsite' | 'hybrid' | 'remote';
  salary?: string;
  experience?: string;
  status: 'open' | 'closed';
  published_at: string;
  updated_at?: string;
  tags: string[];
  apply_url?: string;
  apply_email?: string;
  featured: boolean;
  slug: string;
  html: string;
  toc: Array<{id: string; text: string}>;
  applyMailto: Localized | null;
  en: null | Record<string, any>;
  localizedTitle: Localized;
  localizedCompany: Localized;
  localizedIndustry?: Localized | null;
  localizedSummary: Localized;
  localizedLocation: Localized;
  localizedSalary?: Localized | null;
  localizedExperience?: Localized | null;
  [key: string]: any;
}

// Project roadmap: raw keeps the Markdown source, assets are the images inside it, en may be missing
export interface Roadmap {
  id: string;
  name: string;
  title: string;
  subtitle: string;
  summary: string;
  updated_at: string;
  upstream_repos: Array<{label: string; url: string}>;
  quick_links: Array<{label: string; url: string}>;
  task_tags: Array<{label: string; query: string}>;
  stages: Array<{level: string; name: string; focus: string; task_query?: string}>;
  related_blogs: string[];   // slugs only; the page matches them against all blogs
  html: string;
  toc: Array<{id: string; text: string}>;
  assets: Array<{src: string; width: number; height: number}>;
  raw: {zh: string; en: string | null};
  en: null | Record<string, any>;
  localizedTitle: Localized;
  localizedSubtitle: Localized;
  localizedSummary: Localized;
  readingTime: Localized;
  taskStats?: {total: number; available: number; claimed: number; completed: number};
  [key: string]: any;
}

// Event replay: slides is a relative path, the page strips ./ and adds the asset prefix
export interface EventReplay {
  title: Localized;
  url: string;
  date: string;
  duration: string;
  slides?: string;
}

// Hall of fame entry: avatar is optional and falls back to the GitHub avatar
export interface HallOfFameEntry {
  name: Localized;
  github?: string;
  bio: Localized;
  tags: string[];
  since: string;
  avatar?: string;
  zhihu?: string;
}

export interface QqGroup {
  id: string;
  labelKey: string;
  url: string;
}

// Full shape of .data/site.json; only the server build script and API read it
export interface SiteData {
  meta: {
    sha: string;
    builtAt: string;
    siteUrl: string;
    repositoryUrl: string;
    repositorySlug: string;
    rulesUrl: string;
    rules: Rules;
    stars: number;
  };
  copy: Copy;
  projects: Project[];
  communityUrl: string;
  discordUrl?: string;
  qqGroups: QqGroup[];
  community: {members: number; approximate: boolean; observed_at: string};
  hallOfFame: {entries: HallOfFameEntry[]};
  jobs: Job[];
  blogs: BlogPost[];
  roadmaps: Roadmap[];
  projectTaskStats: Record<string, {total: number; available: number; claimed: number; completed: number}>;
  availableByYear: Record<string, number>;   // claimable tasks per program year
  program: Program;
}

// /api/meta response: the slices of SiteData that every page needs
export interface SiteMeta {
  meta: SiteData['meta'];
  projects: Project[];
  communityUrl: string;
  discordUrl?: string;
  qqGroups: QqGroup[];
  community: SiteData['community'];
  rules: Rules;
  rulesUrl: string;
  stats: Program['stats'];
  taskStats: TaskCatalog['stats'];
  availableByYear: SiteData['availableByYear'];
  repository: Program['repository'];
  taskCount: number;
}
