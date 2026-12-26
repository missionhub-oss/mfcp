<!--
A single task card: status, number, level, project, tags, title, assignee, mentor and action buttons.
Rendered by TaskBoard in a v-for; the card handles no clicks itself, the grid does all event delegation.
Usage:
  <TaskCard :task="task" :project-name="projectName" project-filter="all" tag-filter="all" />
-->
<template>
  <Panel
    class="task-entry"
    :id="`task-${task.number}`"
    :data-number="task.number"
    :data-status="task.status"
    :data-level="task.level !== null ? task.level : ''"
    :data-year="task.year ?? ''"
    :data-projects="task.projects.join(',')"
    :data-tags="task.tags.join(',')"
    :data-assignees="task.assignees.map(person => person.login.toLowerCase()).join(',')"
    :data-mentors="task.mentors.join(',').toLowerCase()"
    :data-updated="task.updatedAt || ''"
  >
    <!-- Panel owns the 1px frame and surface; the inner article keeps the card's own padding and rhythm -->
    <article class="task-entry__body">
      <!-- Top: status, number, level, year -->
      <div class="task-entry__badges">
        <Tag :variant="statusVariant(task.status)" size="sm">{{ t(`tasks.status.${task.status}`) }}</Tag>
        <Tag v-if="needsReview(task)" variant="accent" size="sm">{{ localized(taskCopy.needsReview) }}</Tag>
        <Tag variant="outline" size="sm" numeric>#{{ task.number }}</Tag>
        <Tag v-if="task.level !== null" variant="outline" size="sm">L{{ task.level }}</Tag>
        <Tag v-else variant="muted" size="sm">{{ t('tasks.filter.pendingLevel') }}</Tag>
        <Tag v-if="task.year" variant="muted" size="sm" numeric>{{ task.year }}</Tag>
        <Tag v-if="task.isBlocked" variant="muted" size="sm">{{ localized(taskCopy.blockedBadge) }} {{ openBlockerLabel }}</Tag>
        <Tag v-else-if="task.blocking?.length" variant="muted" size="sm">{{ localized(taskCopy.unlocksBadge) }} {{ task.blocking.length }}</Tag>
      </div>

      <!-- Title: GitHub Issue link; a plain click is intercepted by the grid and opens the detail -->
      <h4 class="task-entry__title">
        <a :href="task.url" target="_blank" rel="noopener noreferrer" :data-open-task="task.number">{{ task.displayTitle }}</a>
      </h4>

      <!-- Projects and parent group: one click returns to the filter bar -->
      <div class="task-entry__chips">
        <FilterChip
          v-if="task.groupNumber && !hideGroupChip"
          size="sm"
          :data-quick-group="task.groupNumber"
          :title="`#${task.groupNumber} ${task.groupTitleI18n ? localized(task.groupTitleI18n) : task.groupTitle}`"
          :selected="groupFilter === String(task.groupNumber)"
        ><span v-if="task.groupBadge" aria-hidden="true">{{ task.groupBadge }} </span>{{ task.groupShortLabelI18n ? localized(task.groupShortLabelI18n) : (task.groupTitleI18n ? localized(task.groupTitleI18n) : task.groupTitle) }}</FilterChip>
        <FilterChip
          v-for="project in task.projects"
          :key="project"
          size="sm"
          :data-quick-project="project"
          :selected="projectFilter === project"
        >{{ projectName(project) }}</FilterChip>
      </div>

      <!-- People and dates -->
      <div class="task-entry__meta">
        <div class="task-entry__people">
          <template v-if="task.assignees.length">
            <span class="task-entry__meta-label">{{ t('tasks.card.assignee') }}</span>
            <a
              v-for="person in task.assignees"
              :key="person.login"
              class="task-entry__person"
              :href="person.url"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Avatar :name="person.login" :src="person.avatarUrl" size="sm" alt="" />
              <span>@{{ person.login }}</span>
            </a>
          </template>
          <span v-else class="task-entry__open">{{ t('tasks.card.unassigned') }}</span>

          <template v-if="task.mentorDetails.length">
            <span class="task-entry__meta-label">{{ t('tasks.card.mentor') }}</span>
            <a
              v-for="mentor in task.mentorDetails"
              :key="mentor.login"
              class="task-entry__person"
              :href="mentor.url"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Avatar :name="mentor.login" :src="mentor.avatarUrl" size="sm" alt="" />
              <span>@{{ mentor.login }}</span>
            </a>
          </template>
        </div>

        <div class="task-entry__stats">
          <span v-if="task.updatedAt">{{ t('tasks.card.updated') }} <time :datetime="task.updatedAt" :data-date="task.updatedAt">{{ formatDate(task.updatedAt) }}</time></span>
          <span>{{ task.comments }} {{ t('tasks.card.comments') }}</span>
        </div>
      </div>

      <!-- Actions: detail stays in the page, claim or view goes to GitHub -->
      <div class="task-entry__actions">
        <Button
          variant="text"
          size="sm"
          :data-open-task="task.number"
        >{{ t('tasks.card.details') }}<template #icon-end /></Button>
        <Button
          size="sm"
          :variant="task.status === 'available' ? 'action' : 'control'"
          :href="task.url"
          target="_blank"
          rel="noopener noreferrer"
        >{{ task.status === 'available' ? t('tasks.card.claim') : t('tasks.card.openGithub') }}</Button>
      </div>
    </article>
  </Panel>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {needsReview} from '@mfcp/shared/task-issue.mjs';
import {Avatar, Button, FilterChip, Panel, Tag} from 'endfield-ui';
import type {SearchTask} from './useTasksPage';
import {statusVariant} from './task-status';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  task: SearchTask;
  projectName: (id: string) => string;
  projectFilter: string;
  tagFilter: string;
  groupFilter?: string;
  hideGroupChip?: boolean;
}>();

const {t, localized, formatDate} = useI18n();

const openBlockerLabel = computed(() => {
  const openDeps = (props.task.blockedBy ?? []).filter(dep => dep.status !== 'completed');
  if (openDeps.length === 1) return `#${openDeps[0]!.number}`;
  return openDeps.length > 1 ? `${openDeps.length}` : '';
});
</script>

<style scoped lang="scss">
/* Panel supplies the 1px frame and surface; the card only adds the 3px status edge and hover state */
.task-entry {
  display: flex;
  flex-direction: column;
  min-width: 0;
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard);
}

/* The attribute selector also outranks Panel's own 1px border, so the status edge keeps its width */
.task-entry[data-status] {
  border-left: 3px solid var(--ef-line-strong);
}

.task-entry:hover,
.task-entry:focus-within {
  border-color: var(--ef-line-strong);
  background: var(--ef-surface);
}

.task-entry[data-status="available"] { border-left-color: var(--ef-action); }
.task-entry[data-status="claimed"] { border-left-color: var(--ef-data); }
.task-entry[data-status="completed"] { border-left-color: var(--ef-gain); }
.task-entry[data-status="closed"] { border-left-color: var(--ef-line-strong); }

.task-entry__body {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem;
}

.task-entry__badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
}

.task-entry__title {
  margin: 0;
  font-size: var(--ef-text-lg);
  font-weight: 700;
  line-height: 1.35;
  overflow-wrap: anywhere;

  a {
    color: var(--ef-ink);
    text-decoration: none;
  }

  a:hover {
    color: var(--ef-accent-ink);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  a:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: 2px;
  }
}

.task-entry__chips {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.task-entry__chips :deep(.ef-chip) {
  max-width: 100%;
  height: auto;
  white-space: normal;
  text-align: left;
  line-height: 1.35;
  padding-block: 0.25rem;
}

.task-entry__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.5rem 0.75rem;
  margin-top: auto;
  border-top: 1px solid var(--ef-line);
  padding-top: 0.75rem;
}

.task-entry__people {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem 0.5rem;
}

.task-entry__meta-label {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-micro);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-tertiary);
}

.task-entry__person {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
  text-decoration: none;

  :deep(.ef-avatar) {
    border: 1px solid var(--ef-line);
  }

  &:hover {
    color: var(--ef-ink);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: 2px;
  }
}

.task-entry__open {
  font-size: var(--ef-text-xs);
  line-height: 1.4;
  color: var(--ef-accent-ink);
}

.task-entry__stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem 0.75rem;
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);

  time {
    font-family: var(--ef-font-tech);
    font-variant-numeric: tabular-nums;
  }
}

.task-entry__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
</style>
