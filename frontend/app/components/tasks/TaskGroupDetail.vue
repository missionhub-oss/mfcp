<!--
Group briefing dialog: centered full-scrim Endfield Dialog rendering milestone stats, themed Markdown section cards
(TaskBriefingBody), and ordered subtasks. Supports standalone Dialog mode (default) or embedded body mode.
Usage:
  <TaskGroupDetail :active-group="activeGroup" :subtasks="activeGroupTasks" :project-name="projectName"
    @close="closeDetail" @open-task="openTaskDetail" />
-->
<template>
  <Dialog
    v-if="asDialog"
    id="task-group-detail-dialog"
    class="task-brief-dialog"
    size="lg"
    :initial-focus="false"
    :open="Boolean(activeGroup)"
    :title="activeGroupTitle"
    :close-label="t('tasks.detail.close')"
    @update:open="onOpenChange"
  >
    <template #title><span id="task-group-detail-title" tabindex="-1">{{ activeGroupTitle }}</span></template>

    <div v-if="activeGroup" class="group-detail__content">
      <section v-if="isPartner" class="group-detail__partner">
        <div class="group-detail__partner-top">
          <div class="group-detail__badges group-detail__badges--partner">
            <Tag variant="accent">{{ localized(taskCopy.groupPartnerBadge) }}</Tag>
            <Tag variant="outline" numeric>#{{ activeGroup.number }}</Tag>
            <Tag v-if="levelRangeLabel" variant="outline" numeric>{{ levelRangeLabel }}</Tag>
            <Tag v-if="activeGroup.year" variant="muted" numeric>{{ activeGroup.year }}</Tag>
            <Tag v-for="project in activeGroup.projects" :key="project" variant="outline">{{ projectName(project) }}</Tag>
          </div>

          <div v-if="activeGroup.host" class="group-detail__partner-host">
            <span class="group-detail__partner-eyebrow">{{ localized(taskCopy.groupHostLabel) }}</span>
            <strong class="group-detail__partner-host-name">{{ localized(activeGroup.hostI18n) }}</strong>
          </div>

          <p v-if="activeGroup.summary" class="group-detail__partner-summary">{{ localized(activeGroup.summaryI18n) }}</p>
        </div>

        <div class="group-detail__kpi-grid">
          <div class="group-detail__kpi">
            <span class="group-detail__kpi-label">{{ localized(taskCopy.groupTotal) }}</span>
            <strong class="group-detail__kpi-value">{{ activeGroup.stats.total }}</strong>
          </div>
          <div class="group-detail__kpi group-detail__kpi--accent">
            <span class="group-detail__kpi-label">{{ localized(taskCopy.groupReady) }}</span>
            <strong class="group-detail__kpi-value">{{ activeGroup.stats.ready }}</strong>
          </div>
          <div class="group-detail__kpi">
            <span class="group-detail__kpi-label">{{ localized(taskCopy.groupClaimed) }}</span>
            <strong class="group-detail__kpi-value">{{ activeGroup.stats.claimed }}</strong>
          </div>
          <div class="group-detail__kpi">
            <span class="group-detail__kpi-label">{{ localized(taskCopy.groupCompleted) }}</span>
            <strong class="group-detail__kpi-value">{{ activeGroup.stats.completed }}</strong>
          </div>
        </div>

        <div class="group-detail__partner-progress">
          <div class="group-detail__bar" role="progressbar" :aria-valuenow="progressPercent" aria-valuemin="0" aria-valuemax="100">
            <span class="group-detail__bar-fill" :style="{width: `${progressPercent}%`}" />
          </div>
          <span class="group-detail__bar-label">{{ activeGroup.stats.completed }} / {{ activeGroup.stats.total }} ({{ progressPercent }}%)</span>
          <Tag v-if="activeGroup.stats.blocked > 0" variant="muted" size="sm" numeric>
            {{ localized(taskCopy.groupBlocked) }} {{ activeGroup.stats.blocked }}
          </Tag>
        </div>

        <div v-if="activeGroup.mentorDetails.length || activeGroup.updatedAt" class="group-detail__partner-meta">
          <div v-if="activeGroup.mentorDetails.length" class="group-detail__partner-mentors">
            <span class="group-detail__partner-meta-label">{{ t('tasks.card.mentor') }}</span>
            <TaskPeople :people="activeGroup.mentorDetails" />
          </div>
          <span v-if="activeGroup.updatedAt" class="group-detail__partner-updated">
            {{ t('tasks.card.updated') }} · {{ formatDate(activeGroup.updatedAt) }}
          </span>
        </div>
      </section>

      <template v-else>
        <div class="group-detail__badges">
          <Tag variant="accent">{{ activeGroup.badge ? `${activeGroup.badge} GROUP` : 'GROUP' }}</Tag>
          <Tag variant="outline" numeric>#{{ activeGroup.number }}</Tag>
          <Tag v-if="levelRangeLabel" variant="outline" numeric>{{ levelRangeLabel }}</Tag>
          <Tag v-if="activeGroup.year" variant="muted" numeric>{{ activeGroup.year }}</Tag>
          <Tag v-for="project in activeGroup.projects" :key="project" variant="outline">{{ projectName(project) }}</Tag>
        </div>

        <Panel class="group-detail__record">
          <PanelHeader variant="line">{{ localized(taskCopy.groupRecordTitle) }}</PanelHeader>
          <PanelRows>
            <PanelRow v-if="activeGroup.host" :label="localized(taskCopy.groupHostLabel)">
              <strong>{{ localized(activeGroup.hostI18n) }}</strong>
            </PanelRow>
            <PanelRow :label="localized(taskCopy.groupProgress)">
              <strong>{{ activeGroup.stats.completed }} / {{ activeGroup.stats.total }}</strong>
            </PanelRow>
            <PanelRow :label="localized(taskCopy.groupReady)">
              <strong>{{ activeGroup.stats.ready }}</strong>
            </PanelRow>
            <PanelRow v-if="activeGroup.stats.blocked > 0" :label="localized(taskCopy.groupBlocked)">
              <strong>{{ activeGroup.stats.blocked }}</strong>
            </PanelRow>
            <PanelRow v-if="activeGroup.mentorDetails.length" :label="t('tasks.card.mentor')">
              <TaskPeople :people="activeGroup.mentorDetails" />
            </PanelRow>
            <PanelRow v-if="activeGroup.updatedAt" :label="t('tasks.card.updated')">
              <span>{{ formatDate(activeGroup.updatedAt) }}</span>
            </PanelRow>
          </PanelRows>
        </Panel>
      </template>

      <TaskBriefingBody
        v-if="bodySections.length"
        class="group-detail__body"
        :sections="bodySections"
        :lang="bodyLang"
        :issue-key="activeGroup.number"
      />

      <Panel class="group-detail__subtasks">
        <PanelHeader variant="line">{{ localized(taskCopy.groupSubtasksTitle) }}</PanelHeader>
        <PanelBody>
          <ul v-if="subtasks.length" class="group-detail__list" :class="{'group-detail__list--grid': isPartner}">
            <li v-for="(task, index) in subtasks" :key="task.number" class="group-detail__item">
              <span class="group-detail__step">{{ index + 1 }}</span>
              <div class="group-detail__item-main">
                <button type="button" class="group-detail__link" @click="emit('openTask', task.number)">
                  <span class="group-detail__num">#{{ task.number }}</span>
                  <span>{{ localized(task.titleI18n) }}</span>
                </button>
                <div class="group-detail__item-tags">
                  <Tag :variant="statusVariant(task.status)" size="sm">{{ t(`tasks.status.${task.status}`) }}</Tag>
                  <Tag v-if="task.level !== null" variant="outline" size="sm">L{{ task.level }}</Tag>
                  <template v-if="activeGroup.projects.length > 1">
                    <Tag v-for="project in task.projects" :key="project" variant="muted" size="sm">
                      {{ projectName(project) }}
                    </Tag>
                  </template>
                  <Tag v-if="task.isBlocked" variant="muted" size="sm">
                    {{ localized(taskCopy.blockedBadge) }} {{ blockedRefText(task) }}
                  </Tag>
                </div>
              </div>
            </li>
          </ul>
          <p v-else class="group-detail__empty">{{ localized(taskCopy.groupNoSubtasks) }}</p>
        </PanelBody>
      </Panel>
    </div>

    <template #footer>
      <Button
        variant="action"
        :href="activeGroup?.url || `${repositoryUrl}/issues`"
        target="_blank"
        rel="noopener noreferrer"
      >{{ localized(taskCopy.openGroupGithub) }}</Button>
    </template>
  </Dialog>

  <!-- Embedded body mode when rendered inside Tasks.vue's shared Dialog -->
  <div v-else-if="activeGroup" class="group-detail__content">
    <section v-if="isPartner" class="group-detail__partner">
      <div class="group-detail__partner-top">
        <div class="group-detail__badges group-detail__badges--partner">
          <Tag variant="accent">{{ localized(taskCopy.groupPartnerBadge) }}</Tag>
          <Tag variant="outline" numeric>#{{ activeGroup.number }}</Tag>
          <Tag v-if="levelRangeLabel" variant="outline" numeric>{{ levelRangeLabel }}</Tag>
          <Tag v-if="activeGroup.year" variant="muted" numeric>{{ activeGroup.year }}</Tag>
          <Tag v-for="project in activeGroup.projects" :key="project" variant="outline">{{ projectName(project) }}</Tag>
        </div>

        <div v-if="activeGroup.host" class="group-detail__partner-host">
          <span class="group-detail__partner-eyebrow">{{ localized(taskCopy.groupHostLabel) }}</span>
          <strong class="group-detail__partner-host-name">{{ localized(activeGroup.hostI18n) }}</strong>
        </div>

        <p v-if="activeGroup.summary" class="group-detail__partner-summary">{{ localized(activeGroup.summaryI18n) }}</p>
      </div>

      <div class="group-detail__kpi-grid">
        <div class="group-detail__kpi">
          <span class="group-detail__kpi-label">{{ localized(taskCopy.groupTotal) }}</span>
          <strong class="group-detail__kpi-value">{{ activeGroup.stats.total }}</strong>
        </div>
        <div class="group-detail__kpi group-detail__kpi--accent">
          <span class="group-detail__kpi-label">{{ localized(taskCopy.groupReady) }}</span>
          <strong class="group-detail__kpi-value">{{ activeGroup.stats.ready }}</strong>
        </div>
        <div class="group-detail__kpi">
          <span class="group-detail__kpi-label">{{ localized(taskCopy.groupClaimed) }}</span>
          <strong class="group-detail__kpi-value">{{ activeGroup.stats.claimed }}</strong>
        </div>
        <div class="group-detail__kpi">
          <span class="group-detail__kpi-label">{{ localized(taskCopy.groupCompleted) }}</span>
          <strong class="group-detail__kpi-value">{{ activeGroup.stats.completed }}</strong>
        </div>
      </div>

      <div class="group-detail__partner-progress">
        <div class="group-detail__bar" role="progressbar" :aria-valuenow="progressPercent" aria-valuemin="0" aria-valuemax="100">
          <span class="group-detail__bar-fill" :style="{width: `${progressPercent}%`}" />
        </div>
        <span class="group-detail__bar-label">{{ activeGroup.stats.completed }} / {{ activeGroup.stats.total }} ({{ progressPercent }}%)</span>
        <Tag v-if="activeGroup.stats.blocked > 0" variant="muted" size="sm" numeric>
          {{ localized(taskCopy.groupBlocked) }} {{ activeGroup.stats.blocked }}
        </Tag>
      </div>

      <div v-if="activeGroup.mentorDetails.length || activeGroup.updatedAt" class="group-detail__partner-meta">
        <div v-if="activeGroup.mentorDetails.length" class="group-detail__partner-mentors">
          <span class="group-detail__partner-meta-label">{{ t('tasks.card.mentor') }}</span>
          <TaskPeople :people="activeGroup.mentorDetails" />
        </div>
        <span v-if="activeGroup.updatedAt" class="group-detail__partner-updated">
          {{ t('tasks.card.updated') }} · {{ formatDate(activeGroup.updatedAt) }}
        </span>
      </div>
    </section>

    <template v-else>
      <div class="group-detail__badges">
        <Tag variant="accent">{{ activeGroup.badge ? `${activeGroup.badge} GROUP` : 'GROUP' }}</Tag>
        <Tag variant="outline" numeric>#{{ activeGroup.number }}</Tag>
        <Tag v-if="levelRangeLabel" variant="outline" numeric>{{ levelRangeLabel }}</Tag>
        <Tag v-if="activeGroup.year" variant="muted" numeric>{{ activeGroup.year }}</Tag>
        <Tag v-for="project in activeGroup.projects" :key="project" variant="outline">{{ projectName(project) }}</Tag>
      </div>

      <Panel class="group-detail__record">
        <PanelHeader variant="line">{{ localized(taskCopy.groupRecordTitle) }}</PanelHeader>
        <PanelRows>
          <PanelRow v-if="activeGroup.host" :label="localized(taskCopy.groupHostLabel)">
            <strong>{{ localized(activeGroup.hostI18n) }}</strong>
          </PanelRow>
          <PanelRow :label="localized(taskCopy.groupProgress)">
            <strong>{{ activeGroup.stats.completed }} / {{ activeGroup.stats.total }}</strong>
          </PanelRow>
          <PanelRow :label="localized(taskCopy.groupReady)">
            <strong>{{ activeGroup.stats.ready }}</strong>
          </PanelRow>
          <PanelRow v-if="activeGroup.stats.blocked > 0" :label="localized(taskCopy.groupBlocked)">
            <strong>{{ activeGroup.stats.blocked }}</strong>
          </PanelRow>
          <PanelRow v-if="activeGroup.mentorDetails.length" :label="t('tasks.card.mentor')">
            <TaskPeople :people="activeGroup.mentorDetails" />
          </PanelRow>
          <PanelRow v-if="activeGroup.updatedAt" :label="t('tasks.card.updated')">
            <span>{{ formatDate(activeGroup.updatedAt) }}</span>
          </PanelRow>
        </PanelRows>
      </Panel>
    </template>

    <TaskBriefingBody
      v-if="bodySections.length"
      class="group-detail__body"
      :sections="bodySections"
      :lang="bodyLang"
      :issue-key="activeGroup.number"
    />

    <Panel class="group-detail__subtasks">
      <PanelHeader variant="line">{{ localized(taskCopy.groupSubtasksTitle) }}</PanelHeader>
      <PanelBody>
        <ul v-if="subtasks.length" class="group-detail__list" :class="{'group-detail__list--grid': isPartner}">
          <li v-for="(task, index) in subtasks" :key="task.number" class="group-detail__item">
            <span class="group-detail__step">{{ index + 1 }}</span>
            <div class="group-detail__item-main">
              <button type="button" class="group-detail__link" @click="emit('openTask', task.number)">
                <span class="group-detail__num">#{{ task.number }}</span>
                <span>{{ localized(task.titleI18n) }}</span>
              </button>
              <div class="group-detail__item-tags">
                <Tag :variant="statusVariant(task.status)" size="sm">{{ t(`tasks.status.${task.status}`) }}</Tag>
                <Tag v-if="task.level !== null" variant="outline" size="sm">L{{ task.level }}</Tag>
                <template v-if="activeGroup.projects.length > 1">
                  <Tag v-for="project in task.projects" :key="project" variant="muted" size="sm">
                    {{ projectName(project) }}
                  </Tag>
                </template>
                <Tag v-if="task.isBlocked" variant="muted" size="sm">
                  {{ localized(taskCopy.blockedBadge) }} {{ blockedRefText(task) }}
                </Tag>
              </div>
            </div>
          </li>
        </ul>
        <p v-else class="group-detail__empty">{{ localized(taskCopy.groupNoSubtasks) }}</p>
      </PanelBody>
    </Panel>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {Button, Dialog, Panel, PanelBody, PanelHeader, PanelRow, PanelRows, Tag} from 'endfield-ui';
import type {TaskGroupItem, TaskItem} from '~~/shared/types';
import {repositoryUrl} from '~/utils/content';
import TaskBriefingBody from './TaskBriefingBody.vue';
import TaskPeople from './TaskPeople.vue';
import {statusVariant} from './task-status';
import {taskCopy} from './tasks-copy';

const props = withDefaults(defineProps<{
  activeGroup: TaskGroupItem | null;
  subtasks: TaskItem[];
  projectName: (id: string) => string;
  asDialog?: boolean;
}>(), {
  asDialog: true,
});

const emit = defineEmits<{
  close: [];
  openTask: [number: number];
}>();

const {t, localized, formatDate} = useI18n();
const {sections: bodySections, lang: bodyLang} = useIssueBody(() => props.activeGroup);

const activeGroupTitle = computed(() => {
  if (!props.activeGroup) return '';
  return props.activeGroup.titleI18n ? localized(props.activeGroup.titleI18n) : props.activeGroup.displayTitle;
});

const isPartner = computed(() => props.activeGroup?.category === 'partner');

const progressPercent = computed(() => {
  const stats = props.activeGroup?.stats;
  if (!stats || !stats.total) return 0;
  return Math.round((stats.completed / stats.total) * 100);
});

const levelRangeLabel = computed(() => {
  const range = props.activeGroup?.levelRange;
  if (!range) return '';
  return range[0] === range[1] ? `L${range[0]}` : `L${range[0]}–L${range[1]}`;
});

function blockedRefText(task: TaskItem) {
  const openDeps = (task.blockedBy ?? []).filter(dep => dep.status !== 'completed');
  return openDeps.map(dep => `#${dep.number}`).join(', ');
}

function onOpenChange(open: boolean) {
  if (!open) emit('close');
}
</script>

<style scoped lang="scss">
.group-detail__badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
  margin-bottom: 1rem;
}

.group-detail__badges--partner {
  margin-bottom: 0;
}

.group-detail__partner {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.125rem 1.25rem;
  margin-bottom: 1rem;
  background: var(--ef-surface-sunken);
  border: 1px solid var(--ef-line-strong);
  border-left: 4px solid var(--ef-action);
}

.group-detail__partner-top {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.group-detail__partner-host {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem;
}

.group-detail__partner-eyebrow {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.group-detail__partner-host-name {
  font-size: var(--ef-text-sm);
  font-weight: 700;
  color: var(--ef-accent-ink);
}

.group-detail__partner-summary {
  margin: 0;
  font-size: var(--ef-text-sm);
  line-height: 1.6;
  color: var(--ef-ink-secondary);
}

.group-detail__kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.625rem;
}

.group-detail__kpi {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.625rem 0.75rem;
  background: var(--ef-surface);
  border: 1px solid var(--ef-line);
}

.group-detail__kpi--accent {
  border-color: var(--ef-action);

  .group-detail__kpi-value {
    color: var(--ef-accent-ink);
  }
}

.group-detail__kpi-label {
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.group-detail__kpi-value {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xl);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink);
}

.group-detail__partner-progress {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.group-detail__bar {
  flex: 1;
  height: 0.375rem;
  background: var(--ef-line);
  overflow: hidden;
}

.group-detail__bar-fill {
  display: block;
  height: 100%;
  background: var(--ef-success);
}

.group-detail__bar-label {
  flex: none;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink-secondary);
}

.group-detail__partner-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--ef-line);
}

.group-detail__partner-mentors {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.group-detail__partner-meta-label,
.group-detail__partner-updated {
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.group-detail__list--grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr));
  gap: 0.75rem 1.25rem;

  .group-detail__item {
    padding: 0.625rem 0.75rem;
    border: 1px solid var(--ef-line);
    background: var(--ef-surface-sunken);
  }
}

@media (max-width: 640px) {
  .group-detail__kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.group-detail__record,
.group-detail__body,
.group-detail__subtasks {
  margin-bottom: 1rem;
}

.group-detail__list {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.group-detail__item {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding-bottom: 0.625rem;
  border-bottom: 1px solid var(--ef-line);

  &:last-child {
    padding-bottom: 0;
    border-bottom: 0;
  }
}

.group-detail__step {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  border: 1px solid var(--ef-line-strong);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.group-detail__item-main {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 0.375rem;
}

.group-detail__link {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.375rem;
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
  font: inherit;
  font-weight: 600;
  color: var(--ef-ink);
  cursor: pointer;

  &:hover {
    color: var(--ef-accent-ink);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

.group-detail__num {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.group-detail__item-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.group-detail__empty {
  margin: 0;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}
</style>
