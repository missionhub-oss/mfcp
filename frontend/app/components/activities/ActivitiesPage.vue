<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Standalone Activities & Joint Programs showcase page: highlights partner/co-hosted Groups (category === 'partner')
from the MFCP tasks snapshot, with live KPIs, program cards, dedicated TaskGroupDetail modal, and direct jump to Task Plaza.
-->
<template>
  <div class="activities-shell">
    <section class="activities-hero">
      <div class="activities-hero__inner">
        <div class="activities-hero__eyebrow">
          <Tag variant="accent">{{ localized(copy.eyebrow) }}</Tag>
        </div>
        <h1 class="activities-hero__title">{{ localized(copy.title) }}</h1>
        <p class="activities-hero__desc">{{ localized(copy.description) }}</p>
      </div>
    </section>

    <section class="activities-body">
      <div v-if="partnerGroups.length" class="activities-grid">
        <Panel v-for="group in partnerGroups" :key="group.number" class="activity-card">
          <div class="activity-card__banner">
            <div class="activity-card__badges">
              <Tag variant="accent" size="sm">{{ localized(taskCopy.groupPartnerBadge) }}</Tag>
              <Tag v-for="project in group.projects" :key="project" variant="outline" size="sm">{{ projectName(project) }}</Tag>
              <Tag v-if="group.year" variant="muted" size="sm" numeric>{{ group.year }}</Tag>
            </div>

            <h2 class="activity-card__title">
              <NuxtLink :to="`/activities/${group.number}/`" class="activity-card__title-link">
                {{ groupTitle(group) }}
              </NuxtLink>
            </h2>

            <p v-if="group.host" class="activity-card__host">{{ localized(group.hostI18n) }}</p>
            <p v-else-if="group.summary" class="activity-card__summary">{{ localized(group.summaryI18n) }}</p>
          </div>

          <div class="activity-card__footer">
            <div class="activity-card__status">
              <div class="activity-card__status-row">
                <span class="activity-card__stat activity-card__stat--accent">
                  {{ localized(taskCopy.groupReady) }} <strong>{{ group.stats.ready }}</strong>
                </span>
                <span class="activity-card__sep" aria-hidden="true">·</span>
                <span class="activity-card__stat">
                  {{ localized(taskCopy.groupTotal) }} <strong>{{ group.stats.total }}</strong>
                </span>
                <span class="activity-card__sep" aria-hidden="true">·</span>
                <span class="activity-card__stat">
                  {{ localized(taskCopy.groupCompleted) }} <strong>{{ group.stats.completed }}</strong>
                </span>
              </div>
              <div class="activity-card__bar" role="progressbar" :aria-valuenow="progressPercent(group)" aria-valuemin="0" aria-valuemax="100">
                <span class="activity-card__bar-fill" :style="{width: `${progressPercent(group)}%`}" />
              </div>
            </div>

            <div class="activity-card__actions">
              <Button variant="action" size="sm" :as="NuxtLink" :to="`/activities/${group.number}/`">
                {{ localized(copy.openDetail) }}
              </Button>
              <Button variant="control" size="sm" :as="NuxtLink" :to="`/tasks/?group=${group.number}`">
                {{ localized(copy.openInPlaza) }}
              </Button>
            </div>
          </div>
        </Panel>
      </div>

      <Panel v-else class="activities-empty">
        <PanelHeader variant="line">{{ localized(copy.emptyTitle) }}</PanelHeader>
        <PanelBody>
          <p class="activities-empty__text">{{ localized(copy.emptyBody) }}</p>
          <div class="activities-empty__actions">
            <Button variant="action" size="sm" :as="NuxtLink" to="/tasks/">
              {{ localized(copy.goTasks) }}
            </Button>
            <Button variant="control" size="sm" :href="`${repositoryUrl}/issues`" target="_blank" rel="noopener noreferrer">
              {{ localized(copy.openGithub) }}
            </Button>
          </div>
        </PanelBody>
      </Panel>
    </section>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {NuxtLink} from '#components';
import {Button, Panel, PanelBody, PanelHeader, Tag} from 'endfield-ui';
import type {TaskGroupItem} from '~~/shared/types';
import type {TasksPayload} from '~/components/tasks/useTasksPage';
import {taskCopy} from '~/components/tasks/tasks-copy';
import {repositoryUrl} from '~/utils/content';

const props = defineProps<{
  payload: TasksPayload;
}>();

const {localized} = useI18n();

const copy = {
  eyebrow: {zh: '联合培养与专项活动', en: 'JOINT PROGRAMS'},
  title: {zh: '活动与联合培养', en: 'Activities & Joint Programs'},
  description: {
    zh: '高校开源俱乐部与社区 SIG 联合发起的专项培养活动，任务同步接入任务广场。',
    en: 'Co-hosted open-source programs with university clubs and community SIGs, synced with Task Plaza.',
  },
  openDetail: {zh: '查看活动详情', en: 'View details'},
  openInPlaza: {zh: '前往任务广场', en: 'Task Plaza'},
  emptyTitle: {zh: '暂无进行中的联合培养活动', en: 'No active joint programs yet'},
  emptyBody: {
    zh: '新的高校与社区联合培养专题发布后将自动展示于此。你也可以先前往任务广场浏览全部技术专题与待申领任务。',
    en: 'Upcoming university and community joint programs will appear here automatically once published. Meanwhile, explore all tracks in Task Plaza.',
  },
  goTasks: {zh: '前往任务广场', en: 'Explore Task Plaza'},
  openGithub: {zh: '在 GitHub 查看 Issues', en: 'View on GitHub'},
};

const partnerGroups = computed<TaskGroupItem[]>(() =>
  (props.payload.groups ?? []).filter(group => group.category === 'partner'),
);

const projectMap = computed(() =>
  new Map((props.payload.facets?.projects ?? []).map(project => [project.id, project.name])),
);

const projectName = (id: string) => projectMap.value.get(id) ?? id;

const groupTitle = (group: TaskGroupItem) =>
  group.titleI18n ? localized(group.titleI18n) : group.displayTitle;

const progressPercent = (group: TaskGroupItem) => {
  if (!group.stats.total) return 0;
  return Math.round((group.stats.completed / group.stats.total) * 100);
};
</script>

<style scoped lang="scss">
.activities-shell {
  width: min(100%, 76rem);
  margin: 0 auto;
  padding: 2rem 1.25rem 4rem;
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.activities-hero {
  padding: 1.5rem 1.75rem;
  background: var(--ef-surface);
  border: 1px solid var(--ef-line-strong);
  border-top: 4px solid var(--ef-accent);
}

.activities-hero__inner {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.activities-hero__eyebrow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.activities-hero__title {
  margin: 0;
  font-size: clamp(1.625rem, 2.8vw, 2.15rem);
  font-weight: 800;
  line-height: 1.2;
  color: var(--ef-ink);
}

.activities-hero__desc {
  margin: 0;
  font-size: var(--ef-text-sm);
  line-height: 1.6;
  color: var(--ef-ink-secondary);
}

.activities-grid {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.activity-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-left: 4px solid var(--ef-accent);
}

.activity-card__banner {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 1.375rem 1.5rem 1.25rem;
  background: var(--ef-surface-sunken);
  border-bottom: 1px solid var(--ef-line);
}

.activity-card__badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
}

.activity-card__host {
  margin: 0;
  font-size: var(--ef-text-sm);
  font-weight: 600;
  color: var(--ef-accent-ink);
}

.activity-card__title {
  margin: 0;
  font-size: clamp(1.25rem, 2.2vw, 1.5rem);
  font-weight: 700;
  line-height: 1.3;
}

.activity-card__title-link {
  color: var(--ef-ink);
  text-decoration: none;

  &:hover {
    color: var(--ef-accent-ink);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

.activity-card__summary {
  margin: 0;
  font-size: var(--ef-text-sm);
  line-height: 1.6;
  color: var(--ef-ink-secondary);
}

.activity-card__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem 1.5rem;
  padding: 1rem 1.5rem;
}

.activity-card__status {
  display: flex;
  flex: 1 1 16rem;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;
}

.activity-card__status-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

.activity-card__stat strong {
  font-family: var(--ef-font-tech);
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink);
}

.activity-card__stat--accent strong {
  color: var(--ef-accent-ink);
}

.activity-card__sep {
  color: var(--ef-line-strong);
}

.activity-card__bar {
  height: 0.375rem;
  width: 100%;
  max-width: 24rem;
  background: var(--ef-line);
  overflow: hidden;
}

.activity-card__bar-fill {
  display: block;
  height: 100%;
  background: var(--ef-gain);
}

.activity-card__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.activities-empty__text {
  margin: 0 0 1rem;
  font-size: var(--ef-text-sm);
  line-height: 1.6;
  color: var(--ef-ink-secondary);
}

.activities-empty__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

@media (max-width: 720px) {
  .activities-hero {
    padding: 1.25rem;
  }

  .activity-card__banner,
  .activity-card__footer {
    padding: 1rem 1.125rem;
  }
}
</style>
