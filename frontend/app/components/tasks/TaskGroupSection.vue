<!--
Collapsible task group section: renders a Group header (title, level range, progress bar, ready/blocked counts, mentors)
and its ordered child TaskCards. Clicking the group title or brief button opens TaskGroupDetail.
Usage:
  <TaskGroupSection :group="section.group" :tasks="section.tasks" :project-name="projectName"
    @open-group="openGroupDetail" @open-task="openTaskDetail" />
-->
<template>
  <Panel
    class="task-group"
    :class="{'task-group--partner': group.category === 'partner'}"
    :id="`group-${group.number}`"
    :data-group-number="group.number"
  >
    <div class="task-group__head">
      <div class="task-group__lead">
        <div class="task-group__badges">
          <Tag variant="accent" size="sm">{{ group.category === 'partner' ? localized(taskCopy.groupPartnerBadge) : (group.badge ? `${group.badge} GROUP` : 'GROUP') }}</Tag>
          <Tag variant="outline" size="sm" numeric>#{{ group.number }}</Tag>
          <Tag v-if="levelRangeLabel" variant="outline" size="sm" numeric>{{ levelRangeLabel }}</Tag>
          <Tag v-for="project in group.projects" :key="project" variant="muted" size="sm">{{ projectName(project) }}</Tag>
        </div>

        <h3 class="task-group__title">
          <a
            :href="group.url"
            target="_blank"
            rel="noopener noreferrer"
            @click="onOpenGroup"
          >{{ group.titleI18n ? localized(group.titleI18n) : group.displayTitle }}</a>
        </h3>

        <p v-if="group.host" class="task-group__host">{{ localized(group.hostI18n) }}</p>
        <p v-if="group.summary" class="task-group__summary">{{ localized(group.summaryI18n) }}</p>
      </div>

      <div class="task-group__aside">
        <div class="task-group__progress">
          <div class="task-group__progress-meta">
            <span>{{ localized(taskCopy.groupProgress) }}</span>
            <strong class="task-group__progress-num">{{ group.stats.completed }} / {{ group.stats.total }}</strong>
          </div>
          <div class="task-group__bar" role="progressbar" :aria-valuenow="progressPercent" aria-valuemin="0" aria-valuemax="100">
            <span class="task-group__bar-fill" :style="{width: `${progressPercent}%`}" />
            <span class="task-group__bar-claimed" :style="{width: `${claimedPercent}%`}" />
          </div>
          <div class="task-group__counts">
            <Tag v-if="group.stats.ready > 0" variant="accent" size="sm" numeric>
              {{ localized(taskCopy.groupReady) }} {{ group.stats.ready }}
            </Tag>
            <Tag v-if="group.stats.blocked > 0" variant="muted" size="sm" numeric>
              {{ localized(taskCopy.groupBlocked) }} {{ group.stats.blocked }}
            </Tag>
            <Tag v-if="group.stats.claimed > 0" variant="outline" size="sm" numeric>
              {{ localized(taskCopy.groupClaimed) }} {{ group.stats.claimed }}
            </Tag>
          </div>
        </div>

        <div class="task-group__actions">
          <Button variant="text" size="sm" :data-open-group="group.number" @click="emit('openGroup', group.number)">
            {{ localized(taskCopy.groupDetail) }}
          </Button>
          <Button variant="control" size="sm" @click="expanded = !expanded">
            {{ expanded ? localized(taskCopy.collapseGroup) : localized(taskCopy.expandGroup) }}
          </Button>
        </div>
      </div>
    </div>

    <div v-if="expanded" class="task-group__list">
      <TaskCard
        v-for="(task, idx) in tasks"
        :key="task.number"
        :task="task"
        :project-name="projectName"
        :rules-points="rulesPoints"
        :step-number="idx + 1"
        :selected="selectedTaskNumber === task.number"
        :muted-when-completed="mutedWhenCompleted"
        hide-group
        @open="emit('openTask', $event)"
        @hover="emit('hoverTask', $event)"
      />
    </div>
  </Panel>
</template>

<script setup lang="ts">
import {computed, ref} from 'vue';
import {Button, Panel, Tag} from 'endfield-ui';
import type {TaskGroupItem} from '~~/shared/types';
import type {SearchTask} from './useTasksPage';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  group: TaskGroupItem;
  tasks: SearchTask[];
  projectName: (id: string) => string;
  rulesPoints?: number[];
  selectedTaskNumber?: number | null;
  mutedWhenCompleted?: boolean;
  defaultExpanded?: boolean;
}>();

const emit = defineEmits<{
  openGroup: [number: number];
  openTask: [number: number];
  hoverTask: [number | null];
}>();

const {localized} = useI18n();
const expanded = ref(props.defaultExpanded ?? true);

const levelRangeLabel = computed(() => {
  const range = props.group.levelRange;
  if (!range) return '';
  return range[0] === range[1] ? `L${range[0]}` : `L${range[0]}–L${range[1]}`;
});

const progressPercent = computed(() => {
  if (!props.group.stats.total) return 0;
  return Math.min(100, Math.round((props.group.stats.completed / props.group.stats.total) * 100));
});

const claimedPercent = computed(() => {
  if (!props.group.stats.total) return 0;
  return Math.max(0, Math.min(100 - progressPercent.value, Math.round((props.group.stats.claimed / props.group.stats.total) * 100)));
});

function onOpenGroup(event: MouseEvent) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  emit('openGroup', props.group.number);
}
</script>

<style scoped lang="scss">
.task-group {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.task-group__head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(14rem, 18rem);
  gap: 1rem 1.5rem;
  padding: 1rem 1.125rem;
  background: var(--ef-surface-sunken);
  border-bottom: 1px solid var(--ef-line);
}

.task-group--partner .task-group__head {
  border-left: 4px solid var(--ef-accent);
}

.task-group__lead {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;
}

.task-group__badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
}

.task-group__title {
  margin: 0;
  font-size: var(--ef-text-xl);
  font-weight: 700;
  line-height: 1.3;
  overflow-wrap: anywhere;

  a {
    color: var(--ef-ink);
    text-decoration: none;

    &:hover {
      color: var(--ef-accent-ink);
      text-decoration: underline;
      text-underline-offset: 0.2em;
    }
  }
}

.task-group__host {
  margin: 0;
  font-size: var(--ef-text-xs);
  font-weight: 600;
  color: var(--ef-accent-ink);
}

.task-group__summary {
  margin: 0;
  font-size: var(--ef-text-sm);
  line-height: 1.55;
  color: var(--ef-ink-secondary);
}

.task-group__aside {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.75rem;
}

.task-group__progress {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.task-group__progress-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.task-group__progress-num {
  font-family: var(--ef-font-tech);
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink);
}

.task-group__bar {
  display: flex;
  height: 0.375rem;
  width: 100%;
  background: var(--ef-line);
  overflow: hidden;
}

.task-group__bar-fill {
  display: block;
  height: 100%;
  background: var(--ef-success);
  transition: width var(--ef-duration-fast) var(--ef-ease-standard);
}

.task-group__bar-claimed {
  display: block;
  height: 100%;
  background: var(--ef-info);
  transition: width var(--ef-duration-fast) var(--ef-ease-standard);
}

.task-group__counts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.task-group__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.5rem;
}

.task-group__list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.75rem;
}

@media (max-width: 780px) {
  .task-group__head {
    grid-template-columns: minmax(0, 1fr);
  }

  .task-group__actions {
    justify-content: flex-start;
  }
}
</style>
