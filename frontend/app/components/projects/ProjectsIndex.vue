<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Project index: page header, project/task stats, and roadmap entries in a fixed business order.
Rendered by pages/projects/index.vue; each card links to /projects/<id>/.
Usage: <ProjectsIndex />
-->
<template>
  <PageHeader
    class="projects-header"
    :title="t('projects.title')"
    :description="t('projects.description')"
    divider
  >
    <template #actions>
      <Button variant="control" :as="NuxtLink" to="/tasks/">{{ t('projects.browseAllTasks') }}</Button>
    </template>

    <div class="projects-stats">
      <Stat :label="localCopy.tracks[locale]" :value="roadmaps.length" />
      <Stat :label="localCopy.openTasks[locale]" :value="totals.available" />
      <Stat :label="localCopy.completed[locale]" :value="totals.completed" />
    </div>
  </PageHeader>

  <div v-if="roadmaps.length" class="projects-grid">
    <ProjectCard v-for="item in roadmaps" :key="item.id" :item="item" />
  </div>

  <EmptyState
    v-else
    class="projects-empty"
    :title="localCopy.emptyTitle[locale]"
    :description="localCopy.empty[locale]"
    :level="2"
  >
    <template #action>
      <Button variant="action" :as="NuxtLink" to="/tasks/">{{ t('projects.browseAllTasks') }}</Button>
    </template>
  </EmptyState>
</template>

<script setup lang="ts">
import {NuxtLink} from '#components';
import {Button, EmptyState, PageHeader, Stat} from 'endfield-ui';
import type {Roadmap} from '~~/shared/types';

// --- API shape: matches the return value of server/api/projects.get.ts ---
interface ProjectsPayload {
  roadmaps: Roadmap[];
  projectTaskStats: Record<string, {total: number; available: number; claimed: number; completed: number}>;
  blogs: unknown[];
}

// Display order is a business decision, not the data file order; unlisted projects go last
const projectOrder = ['zephyr', 'linux', 'yocto', 'humanize', 'qemu'];

// --- Local microcopy: words the stats block and empty state need but the i18n table lacks ---
const localCopy = {
  tracks: {zh: '项目指南', en: 'Project guides'},
  openTasks: {zh: '待申领任务', en: 'Open tasks'},
  completed: {zh: '已完成任务', en: 'Completed tasks'},
  emptyTitle: {zh: '暂无贡献指南', en: 'No contribution guides yet'},
  empty: {zh: '当前没有可展示的开源贡献指南。', en: 'No contribution guides to show right now.'},
};

const {t, locale} = useI18n();
const {data} = await useAsyncData<ProjectsPayload>('mfcp-projects', () => $fetch('/api/projects'));

// Copy before sorting so the array cached by useAsyncData is not mutated
const roadmaps = computed(() => {
  const items = [...(data.value?.roadmaps ?? [])];
  return items.sort((a, b) => {
    const aIndex = projectOrder.indexOf(a.id);
    const bIndex = projectOrder.indexOf(b.id);
    return (aIndex === -1 ? projectOrder.length : aIndex) - (bIndex === -1 ? projectOrder.length : bIndex);   // unknown projects always go last
  });
});

// Task totals across all projects; the roadmap API already includes taskStats, missing values count as 0
const totals = computed(() => roadmaps.value.reduce((sum, item) => {
  const stats = item.taskStats;
  return {
    total: sum.total + (stats?.total ?? 0),
    available: sum.available + (stats?.available ?? 0),
    completed: sum.completed + (stats?.completed ?? 0),
  };
}, {total: 0, available: 0, completed: 0}));
</script>

<style scoped lang="scss">
.projects-header {
  margin-bottom: clamp(1.75rem, 4vw, 2.75rem);
}

.projects-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 1.25rem 2rem;
  margin-top: 0.75rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--ef-line);
}

.projects-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(1rem, 2vw, 1.5rem);
}

.projects-empty {
  margin-top: 0.5rem;
}

@media (max-width: 1040px) {
  .projects-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 680px) {
  .projects-grid {
    grid-template-columns: 1fr;
  }

  /* with 3 stats in a 2-column grid, let the last item span both columns so the bottom right is not empty */
  .projects-stats > :last-child:nth-child(odd) {
    grid-column: span 2;
  }
}
</style>
