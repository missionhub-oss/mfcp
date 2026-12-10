<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Single project roadmap index card: project name, track description, task stats, update date and link entry.
Rendered by ProjectsIndex in a v-for; sorting and the page header stay with the list.
Usage:
  <ProjectCard v-for="item in roadmaps" :key="item.id" :item="item" />
-->
<template>
  <Panel class="project-card" :class="`project-card--${item.id}`">
    <article class="project-card__body">
      <div class="project-card__top">
        <span class="project-card__code">// {{ item.id.toUpperCase() }}</span>
        <Tag variant="outline" size="sm" numeric>{{ formatDate(item.updated_at) }}</Tag>
      </div>

      <h2 class="project-card__title">
        <NuxtLink :to="`/projects/${item.id}/`">{{ item.name }}</NuxtLink>
      </h2>
      <p class="project-card__summary">{{ t('tracks.' + item.id) }}</p>

      <div class="project-card__stats">
        <Tag :variant="stats.available > 0 ? 'accent' : 'muted'" size="sm" numeric>{{ stats.available }} {{ t('tracks.openTasks') }}</Tag>
        <Tag variant="muted" size="sm" numeric>{{ stats.total }} {{ localCopy.tasks[locale] }}</Tag>
        <Tag v-if="stats.completed" variant="outline" size="sm" numeric>{{ stats.completed }} {{ localCopy.completed[locale] }}</Tag>
      </div>

      <div class="project-card__foot">
        <span class="project-card__cta">{{ t('tracks.roadmapCta') }}</span>
        <span class="project-card__arrow" aria-hidden="true"><ArrowRight :size="18" /></span>
      </div>
    </article>
  </Panel>
</template>

<script setup lang="ts">
import {ArrowRight, Panel, Tag} from 'endfield-ui';
import type {Roadmap} from '~~/shared/types';

const props = defineProps<{item: Roadmap}>();

const {t, formatDate, locale} = useI18n();

// --- Local microcopy: two counters needed by the task total and completed count but missing from the i18n table ---
const localCopy = {
  tasks: {zh: '个任务', en: 'tasks'},
  completed: {zh: '项已完成', en: 'done'},
};

const stats = computed(() => props.item.taskStats ?? {total: 0, available: 0, claimed: 0, completed: 0});
</script>

<style scoped lang="scss">
.project-card {
  position: relative;
  min-width: 0;
  border-top: 3px solid var(--ef-action);
}

.project-card__body {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 0.75rem;
  padding: clamp(1.15rem, 2vw, 1.5rem);
}

.project-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.project-card__code {
  overflow: hidden;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.project-card__title {
  margin: 0;
  font-size: var(--ef-text-2xl);
  font-weight: 700;
  line-height: 1.15;
  overflow-wrap: anywhere;
}

.project-card__title a {
  color: var(--ef-ink);
  text-decoration: none;
  outline: none;
}

.project-card__title a::after {
  position: absolute;
  inset: 0;
  content: "";
}

.project-card__summary {
  margin: 0;
  font-size: var(--ef-text-sm);
  line-height: 1.65;
  color: var(--ef-ink-secondary);
  overflow-wrap: anywhere;
}

.project-card__stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin-top: auto;
}

.project-card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-top: 0.85rem;
  border-top: 1px solid var(--ef-line);
}

.project-card__cta {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.project-card__arrow {
  display: flex;
  color: var(--ef-accent-ink);
  line-height: 1;
}

.project-card:hover {
  border-color: var(--ef-line-strong);
  border-top-color: var(--ef-action);
}

.project-card:has(.project-card__title a:focus-visible) {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}
</style>
