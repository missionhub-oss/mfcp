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
          <Tag variant="outline" numeric>{{ partnerGroups.length }} {{ localized(copy.programsUnit) }}</Tag>
        </div>
        <h1 class="activities-hero__title">{{ localized(copy.title) }}</h1>
        <p class="activities-hero__desc">{{ localized(copy.description) }}</p>

        <div class="activities-hero__kpis">
          <div class="activities-kpi">
            <span class="activities-kpi__label">{{ localized(copy.kpiPrograms) }}</span>
            <strong class="activities-kpi__value">{{ partnerGroups.length }}</strong>
          </div>
          <div class="activities-kpi">
            <span class="activities-kpi__label">{{ localized(copy.kpiTasks) }}</span>
            <strong class="activities-kpi__value">{{ summaryStats.total }}</strong>
          </div>
          <div class="activities-kpi activities-kpi--accent">
            <span class="activities-kpi__label">{{ localized(copy.kpiReady) }}</span>
            <strong class="activities-kpi__value">{{ summaryStats.ready }}</strong>
          </div>
          <div class="activities-kpi">
            <span class="activities-kpi__label">{{ localized(copy.kpiCompleted) }}</span>
            <strong class="activities-kpi__value">{{ summaryStats.completed }}</strong>
          </div>
        </div>
      </div>
    </section>

    <section class="activities-body">
      <div v-if="partnerGroups.length" class="activities-grid">
        <Panel v-for="group in partnerGroups" :key="group.number" class="activity-card">
          <div class="activity-card__banner">
            <div class="activity-card__badges">
              <Tag variant="accent">{{ localized(taskCopy.groupPartnerBadge) }}</Tag>
              <Tag variant="outline" numeric>#{{ group.number }}</Tag>
              <Tag v-if="levelRange(group)" variant="outline" numeric>{{ levelRange(group) }}</Tag>
              <Tag v-if="group.year" variant="muted" numeric>{{ group.year }}</Tag>
              <Tag v-for="project in group.projects" :key="project" variant="outline">{{ projectName(project) }}</Tag>
            </div>

            <div v-if="group.host" class="activity-card__host">
              <span class="activity-card__host-label">{{ localized(taskCopy.groupHostLabel) }}</span>
              <strong>{{ group.host }}</strong>
            </div>

            <h2 class="activity-card__title">
              <button type="button" class="activity-card__title-btn" @click="openGroup(group.number)">
                {{ groupTitle(group) }}
              </button>
            </h2>

            <p v-if="group.summary" class="activity-card__summary">{{ group.summary }}</p>
          </div>

          <div class="activity-card__metrics">
            <div class="activity-card__metric">
              <span>{{ localized(taskCopy.groupTotal) }}</span>
              <strong>{{ group.stats.total }}</strong>
            </div>
            <div class="activity-card__metric activity-card__metric--accent">
              <span>{{ localized(taskCopy.groupReady) }}</span>
              <strong>{{ group.stats.ready }}</strong>
            </div>
            <div class="activity-card__metric">
              <span>{{ localized(taskCopy.groupClaimed) }}</span>
              <strong>{{ group.stats.claimed }}</strong>
            </div>
            <div class="activity-card__metric">
              <span>{{ localized(taskCopy.groupCompleted) }}</span>
              <strong>{{ group.stats.completed }}</strong>
            </div>
          </div>

          <div class="activity-card__progress">
            <div class="activity-card__bar" role="progressbar" :aria-valuenow="progressPercent(group)" aria-valuemin="0" aria-valuemax="100">
              <span class="activity-card__bar-fill" :style="{width: `${progressPercent(group)}%`}" />
            </div>
            <span class="activity-card__bar-text">{{ group.stats.completed }} / {{ group.stats.total }} ({{ progressPercent(group) }}%)</span>
            <Tag v-if="group.stats.blocked > 0" variant="muted" size="sm" numeric>
              {{ localized(taskCopy.groupBlocked) }} {{ group.stats.blocked }}
            </Tag>
          </div>

          <div class="activity-card__footer">
            <div v-if="group.mentorDetails.length" class="activity-card__mentors">
              <span class="activity-card__meta-label">{{ t('tasks.card.mentor') }}</span>
              <a
                v-for="mentor in group.mentorDetails"
                :key="mentor.login"
                :href="mentor.url"
                target="_blank"
                rel="noopener noreferrer"
                class="activity-card__mentor"
              >
                <Avatar :name="mentor.login" :src="mentor.avatarUrl" size="sm" alt="" />
                <span>@{{ mentor.login }}</span>
              </a>
            </div>

            <div class="activity-card__actions">
              <Button variant="action" size="sm" @click="openGroup(group.number)">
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

    <TaskGroupDetail
      :active-group="activeGroup"
      :subtasks="activeGroupTasks"
      :project-name="projectName"
      @close="activeGroupNumber = null"
      @open-task="openTask"
    />

    <TaskDetail
      :active-task="activeTask"
      :project-name="projectName"
      @close="activeTaskNumber = null"
      @open-group="openGroup"
      @open-task="openTask"
    />
  </div>
</template>

<script setup lang="ts">
import {computed, ref} from 'vue';
import {NuxtLink} from '#components';
import {Avatar, Button, Panel, PanelBody, PanelHeader, Tag} from 'endfield-ui';
import type {TaskGroupItem, TaskItem} from '~~/shared/types';
import type {TasksPayload} from '~/components/tasks/useTasksPage';
import TaskGroupDetail from '~/components/tasks/TaskGroupDetail.vue';
import TaskDetail from '~/components/tasks/TaskDetail.vue';
import {taskCopy} from '~/components/tasks/tasks-copy';
import {repositoryUrl} from '~/utils/content';

const props = defineProps<{
  payload: TasksPayload;
}>();

const {t, localized} = useI18n();

const copy = {
  eyebrow: {zh: '联合培养与专项活动', en: 'JOINT PROGRAMS & ACTIVITIES'},
  programsUnit: {zh: '个专项', en: 'Programs'},
  title: {zh: '活动与联合培养专题', en: 'Activities & Joint Programs'},
  description: {
    zh: '汇聚高校开源俱乐部、社区 SIG 与 MFCP 联合发起的专项培养活动。所有任务同步展示于任务广场，按统一规则认领、评审与结算。',
    en: 'Co-hosted open-source joint programs with university clubs and community SIGs. Every task stays synced with Task Plaza for claiming, review and XP settlement.',
  },
  kpiPrograms: {zh: '进行中专题', en: 'Active programs'},
  kpiTasks: {zh: '专题任务总数', en: 'Total tasks'},
  kpiReady: {zh: '当前可认领', en: 'Ready to claim'},
  kpiCompleted: {zh: '已完成任务', en: 'Completed'},
  openDetail: {zh: '查看活动详情', en: 'View program brief'},
  openInPlaza: {zh: '前往任务广场', en: 'Open in Task Plaza'},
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

const summaryStats = computed(() =>
  partnerGroups.value.reduce(
    (acc, group) => {
      acc.total += group.stats.total;
      acc.ready += group.stats.ready;
      acc.completed += group.stats.completed;
      return acc;
    },
    {total: 0, ready: 0, completed: 0},
  ),
);

const projectMap = computed(() =>
  new Map((props.payload.facets?.projects ?? []).map(project => [project.id, project.name])),
);

const projectName = (id: string) => projectMap.value.get(id) ?? id;

const groupTitle = (group: TaskGroupItem) =>
  group.titleI18n ? localized(group.titleI18n) : group.displayTitle;

const levelRange = (group: TaskGroupItem) => {
  if (!group.levelRange) return '';
  return group.levelRange[0] === group.levelRange[1]
    ? `L${group.levelRange[0]}`
    : `L${group.levelRange[0]}–L${group.levelRange[1]}`;
};

const progressPercent = (group: TaskGroupItem) => {
  if (!group.stats.total) return 0;
  return Math.round((group.stats.completed / group.stats.total) * 100);
};

const activeGroupNumber = ref<number | null>(null);
const activeTaskNumber = ref<number | null>(null);

const activeGroup = computed<TaskGroupItem | null>(() =>
  activeGroupNumber.value === null
    ? null
    : (props.payload.groups ?? []).find(group => group.number === activeGroupNumber.value) ?? null,
);

const activeGroupTasks = computed<TaskItem[]>(() => {
  if (activeGroupNumber.value === null) return [];
  return (props.payload.items ?? [])
    .filter(item => item.groupNumber === activeGroupNumber.value)
    .sort((left, right) => {
      const lo = left.groupOrder ?? Number.MAX_SAFE_INTEGER;
      const ro = right.groupOrder ?? Number.MAX_SAFE_INTEGER;
      return lo !== ro ? lo - ro : left.number - right.number;
    });
});

const activeTask = computed<TaskItem | null>(() =>
  activeTaskNumber.value === null
    ? null
    : (props.payload.items ?? []).find(item => item.number === activeTaskNumber.value) ?? null,
);

function openGroup(number: number) {
  activeTaskNumber.value = null;
  activeGroupNumber.value = number;
}

function openTask(number: number) {
  activeGroupNumber.value = null;
  activeTaskNumber.value = number;
}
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
  padding: 1.75rem 1.75rem 1.5rem;
  background: var(--ef-surface);
  border: 1px solid var(--ef-line-strong);
  border-top: 4px solid var(--ef-accent);
}

.activities-hero__inner {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.activities-hero__eyebrow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.activities-hero__title {
  margin: 0;
  font-size: clamp(1.75rem, 3vw, 2.35rem);
  font-weight: 800;
  line-height: 1.2;
  color: var(--ef-ink);
}

.activities-hero__desc {
  margin: 0;
  max-width: 56rem;
  font-size: var(--ef-text-base);
  line-height: 1.65;
  color: var(--ef-ink-secondary);
}

.activities-hero__kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
  margin-top: 0.5rem;
}

.activities-kpi {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.75rem 1rem;
  background: var(--ef-surface-sunken);
  border: 1px solid var(--ef-line);
}

.activities-kpi--accent {
  border-color: var(--ef-accent);

  .activities-kpi__value {
    color: var(--ef-accent-ink);
  }
}

.activities-kpi__label {
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.activities-kpi__value {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-2xl);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink);
}

.activities-grid {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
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
  gap: 0.625rem;
  padding: 1.25rem 1.5rem;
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
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-accent-ink);
}

.activity-card__host-label {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.activity-card__title {
  margin: 0;
  font-size: var(--ef-text-2xl);
  font-weight: 700;
  line-height: 1.3;
}

.activity-card__title-btn {
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
  font: inherit;
  color: var(--ef-ink);
  cursor: pointer;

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

.activity-card__metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-bottom: 1px solid var(--ef-line);
}

.activity-card__metric {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  padding: 0.875rem 1.5rem;
  border-right: 1px solid var(--ef-line);

  &:last-child {
    border-right: 0;
  }

  span {
    font-size: var(--ef-text-xs);
    color: var(--ef-ink-secondary);
  }

  strong {
    font-family: var(--ef-font-tech);
    font-size: var(--ef-text-xl);
    font-variant-numeric: tabular-nums;
    color: var(--ef-ink);
  }
}

.activity-card__metric--accent strong {
  color: var(--ef-accent-ink);
}

.activity-card__progress {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1.5rem;
  border-bottom: 1px solid var(--ef-line);
}

.activity-card__bar {
  flex: 1;
  height: 0.375rem;
  background: var(--ef-line);
  overflow: hidden;
}

.activity-card__bar-fill {
  display: block;
  height: 100%;
  background: var(--ef-gain);
}

.activity-card__bar-text {
  flex: none;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink-secondary);
}

.activity-card__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.875rem 1.25rem;
  padding: 1rem 1.5rem;
}

.activity-card__mentors {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.activity-card__meta-label {
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.activity-card__mentor {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink);
  text-decoration: none;

  &:hover {
    color: var(--ef-accent-ink);
    text-decoration: underline;
  }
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

  .activities-hero__kpis,
  .activity-card__metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .activity-card__metric {
    padding: 0.75rem 1rem;
    border-bottom: 1px solid var(--ef-line);
  }
}
</style>
