// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Component gallery manifest: scans *.demo.ts and *.vue under components to produce the "has demo" and "missing demo" lists.
The gallery shows only sharedDemos (components reused across pages); demos keeps every demo
for coverage checks and future page previews, so do not trim it.
Usage:
  import {demos, sharedDemos, missingDemos, groupLabels} from '~/gallery/entries';
  demos[0].file        // 'app/components/home/HomeHero.vue'
  sharedDemos.length   // number of shared components the gallery actually shows
  missingDemos.length  // components without a demo yet
*/

import type {Localized} from '~~/shared/types';
import type {Demo, GalleryDemo, MissingDemo} from './types';

/* Group display order. Unlisted groups sort last instead of disappearing; adding components does not require editing this. */
const groupOrder = [
  'home', 'layout', 'content', 'news', 'blogs', 'jobs',
  'projects', 'events', 'leaderboard', 'account', 'tasks', 'profile',
];

/* Group titles. An unregistered group falls back to its key and still works. */
export const groupLabels: Record<string, Localized> = {
  home: {zh: '首页', en: 'Home'},
  layout: {zh: '全站框架', en: 'Layout'},
  content: {zh: '正文', en: 'Content'},
  news: {zh: '新闻', en: 'News'},
  blogs: {zh: '博客', en: 'Blogs'},
  jobs: {zh: '招聘', en: 'Jobs'},
  projects: {zh: '项目', en: 'Projects'},
  events: {zh: '活动', en: 'Events'},
  leaderboard: {zh: '排行榜', en: 'Leaderboard'},
  account: {zh: '账号', en: 'Account'},
  tasks: {zh: '任务', en: 'Tasks'},
  profile: {zh: '个人主页', en: 'Profile'},
};

const demoModules = import.meta.glob('../components/**/*.demo.ts', {eager: true}) as Record<string, {demo?: Demo}>;
const componentModules = import.meta.glob('../components/**/*.vue') as Record<string, unknown>;
const componentFiles = Object.keys(componentModules);

const groupRank = (group: string) => {
  const index = groupOrder.indexOf(group);
  return index === -1 ? groupOrder.length : index;
};

const fileOf = (relativePath: string) => `app/${relativePath.replace('../', '')}`;

// --- Collect demos ---
const collected: GalleryDemo[] = [];
for (const [demoPath, module] of Object.entries(demoModules)) {
  const demo = module.demo;
  if (!demo) throw new Error(`${demoPath} 必须导出名为 demo 的 Demo 对象`);

  const componentPath = demoPath.replace(/\.demo\.ts$/, '.vue');   // the demo must share the component's name and directory
  if (!componentFiles.includes(componentPath)) {
    throw new Error(`${demoPath} 找不到对应的组件 ${componentPath}`);
  }
  if (!demo.variants.length) throw new Error(`${demoPath} 至少要有一个 variant`);

  const variantIds = new Set(demo.variants.map(variant => variant.id));
  if (variantIds.size !== demo.variants.length) throw new Error(`${demoPath} 的 variant id 有重复`);

  const relativePath = componentPath.replace('../components/', '');   // e.g. news/NewsArticle.vue
  collected.push({
    ...demo,
    key: relativePath.replace(/\.vue$/, ''),
    name: relativePath.split('/').pop()!.replace(/\.vue$/, ''),
    file: fileOf(componentPath),
  });
}

// --- Find components without a demo ---
const demosByComponent = new Set(
  Object.keys(demoModules).map(demoPath => demoPath.replace(/\.demo\.ts$/, '.vue')),
);
const missing: MissingDemo[] = [];
for (const componentPath of componentFiles) {
  if (demosByComponent.has(componentPath)) continue;
  const relativePath = componentPath.replace('../components/', '');
  missing.push({
    group: relativePath.split('/')[0] ?? 'other',
    name: relativePath.split('/').pop()!.replace(/\.vue$/, ''),
    file: fileOf(componentPath),
  });
}

/* Both lists sort by group order then component name, so positions stay stable across reloads. */
const byGroupAndName = (a: {group: string; name: string}, b: {group: string; name: string}) =>
  groupRank(a.group) - groupRank(b.group) || a.name.localeCompare(b.name, 'en');

export const demos = collected.sort(byGroupAndName);
/* Gallery display set: only cross-page components marked Demo.shared, ordered by the same group and name rules. */
export const sharedDemos = demos.filter(demo => demo.shared);
export const missingDemos = missing.sort(byGroupAndName);
