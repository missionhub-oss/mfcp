// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Gallery type contract: one *.demo.ts file exports one Demo, and the gallery renders its preview from it.
Usage:
  import type {Demo} from '../../gallery/types';
  export const demo: Demo = {component: NewsArticle, group: 'news', summary: {...}, variants: [...]};
*/

import type {Component, VNode} from 'vue';
import type {
  BlogPost,
  EventReplay,
  Job,
  Localized,
  NewsArticle,
  Participant,
  Roadmap,
  SiteData,
  TaskItem,
} from '~~/shared/types';

export interface GallerySite {
  meta: SiteData['meta'];
  projects: SiteData['projects'];
  community: SiteData['community'];
  communityUrl: SiteData['communityUrl'];
  stats: SiteData['program']['stats'];
  rulesUrl: string;
  hallOfFame: SiteData['hallOfFame'];
}

/*
Full response shape of the gallery API. Only prop-based demos read this data;
components that fetch /api/* themselves use real data and skip it.
*/
export interface GalleryData {
  site: GallerySite;
  leaderboard: Participant[];
  tasks: TaskItem[];
  news: NewsArticle[];
  blogs: BlogPost[];
  jobs: Job[];
  projects: Roadmap[];
  events: {collection_url: string; replays: EventReplay[]};
  profile: Participant | null;
}

/*
Variant props can be hard-coded or picked from the gallery data after it loads.
The function form lets a demo declare only which record it needs, without pushing the whole site JSON into the component.
*/
export type DemoProps = Record<string, unknown> | ((data: GalleryData) => Record<string, unknown>);

/* Named slots return VNodes through functions, matching Vue's h() slot contract. */
export type DemoSlots = Record<string, () => VNode[]>;

export interface DemoVariant {
  /* Unique within one component; used as the key for the variant list and preview. */
  id: string;
  label: Localized;
  props?: DemoProps;
  slots?: DemoSlots;
  /* State the preview itself cannot show, such as "dialog closed by default"; shown above the preview. */
  note?: Localized;
}

export interface Demo {
  component: Component;
  /* Left-hand group key, free to add; the gallery shows a localized name from groupLabels. */
  group: string;
  summary: Localized;
  /* True only for components reused across pages; the gallery shows these alone (see sharedDemos in entries.ts). */
  shared?: boolean;
  /* Canvas order; omitted means it is not shown on the canvas. Lower numbers sit higher; gaps leave room for new components. */
  canvasOrder?: number;
  /* Reuses the outer class of the real page, e.g. container news-main. */
  frame?: string;
  variants: DemoVariant[];
}

/* Filled in by entries.ts: file path and component name derived from the file name. */
export interface GalleryDemo extends Demo {
  key: string;
  name: string;
  file: string;
}

/* Components with a .vue file but no demo are listed separately in the gallery. */
export interface MissingDemo {
  group: string;
  name: string;
  file: string;
}
