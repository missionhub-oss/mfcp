<!--
A single task card: status, level and number, title, then the group or project, the person to talk to and the last update.
The whole card opens the detail; claiming happens there. Rendered by TaskBoard and TaskGroupSection.
Usage:
  <TaskCard :task="task" :project-name="projectName" @open="openTaskDetail" />
-->
<template>
  <EntryCard
    :id="`task-${task.number}`"
    class="task-entry"
    :title="localized(task.titleI18n)"
    :href="task.url"
    :tone="TONES[task.status]"
    :data-number="task.number"
    :data-status="task.status"
    :data-open-task="task.number"
    @select="onSelect"
  >
    <template #tags>
      <Tag :variant="statusVariant(task.status)" size="sm">{{ t(`tasks.status.${task.status}`) }}</Tag>
      <Tag v-if="needsReview(task)" variant="accent" size="sm">{{ localized(taskCopy.needsReview) }}</Tag>
      <Tag v-if="task.level !== null" variant="outline" size="sm">L{{ task.level }}</Tag>
      <Tag v-else variant="muted" size="sm">{{ t('tasks.filter.pendingLevel') }}</Tag>
      <Tag v-if="task.isBlocked" variant="muted" size="sm">{{ localized(taskCopy.blockedBadge) }} {{ openBlockerLabel }}</Tag>
      <span class="task-entry__number">#{{ task.number }}</span>
    </template>

    <template #footer>
      <span v-if="scopeLabel" class="task-entry__scope" :class="{'task-entry__scope--line': contact}">{{ scopeLabel }}</span>
      <span v-if="contact" class="task-entry__person">
        <Avatar :name="contact.login" :src="contact.avatarUrl" size="sm" alt="" />
        <span>{{ contactRole }} @{{ contact.login }}</span>
      </span>
      <time v-if="task.updatedAt" class="task-entry__updated" :datetime="task.updatedAt">{{ formatDate(task.updatedAt) }}</time>
    </template>
  </EntryCard>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {needsReview} from '@mfcp/shared/task-issue.mjs';
import {Avatar, EntryCard, Tag, type EntryCardTone} from 'endfield-ui';
import type {TaskItem} from '~~/shared/types';
import type {SearchTask} from './useTasksPage';
import {statusVariant} from './task-status';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  task: SearchTask;
  projectName: (id: string) => string;
  /** Inside a group section the group name is already in the header. */
  hideGroup?: boolean;
}>();

const emit = defineEmits<{
  open: [number: number];
}>();

const TONES: Record<TaskItem['status'], EntryCardTone> = {
  available: 'action',
  claimed: 'data',
  completed: 'gain',
  closed: 'neutral',
};

const {t, localized, formatDate} = useI18n();

const scopeLabel = computed(() => {
  const {task} = props;
  if (task.groupNumber && !props.hideGroup) {
    const name = localized(task.groupShortLabelI18n ?? task.groupTitleI18n ?? task.groupTitle);
    return task.groupBadge ? `${task.groupBadge} ${name}` : name;
  }
  return task.projects.map(props.projectName).join(' · ');
});

/** Once someone has claimed the task they are the person to follow; until then it is the mentor. */
const contact = computed(() => props.task.assignees[0] ?? props.task.mentorDetails[0] ?? null);
const contactRole = computed(() => props.task.assignees.length ? t('tasks.card.assignee') : t('tasks.card.mentor'));

const openBlockerLabel = computed(() => {
  const openDeps = (props.task.blockedBy ?? []).filter(dep => dep.status !== 'completed');
  if (openDeps.length === 1) return `#${openDeps[0]!.number}`;
  return openDeps.length > 1 ? `${openDeps.length}` : '';
});

function onSelect(event: MouseEvent) {
  event.preventDefault();
  emit('open', props.task.number);
}
</script>

<style scoped lang="scss">
.task-entry {
  scroll-margin-top: 11rem;   /* site header plus the sticky filter bar */
}

.task-entry__number {
  margin-left: auto;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink-secondary);
}

.task-entry__scope {
  flex: 1 1 0;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* With a person to show, the group name takes its own line above them */
.task-entry__scope--line {
  flex: 1 0 100%;
}

.task-entry__person {
  display: inline-flex;
  min-width: 0;
  align-items: center;
  gap: 0.375rem;

  span {
    overflow-wrap: anywhere;
  }
}

.task-entry__updated {
  margin-left: auto;
  font-family: var(--ef-font-tech);
  font-variant-numeric: tabular-nums;
}
</style>
