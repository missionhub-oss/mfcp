<!--
Task board: renders single-column horizontal TaskCard rows (grouped or flat with pagination) plus the empty state.
When a single group is already focused in TaskContextHeader, renders its ordered subtasks directly with stage numbers.
Usage:
  <TaskBoard :visible-tasks="visibleTasks" :filtered-count="filteredTasks.length" :page-count="pageCount"
    :current-page="currentPage" :pagination-status="paginationStatus" :project-name="projectName"
    @open-task="openTaskDetail" @reset="showAllTasks" @change-page="changePage" />
-->
<template>
  <section id="tasks-board" class="task-board" tabindex="-1" aria-labelledby="tasks-title">
    <div v-if="filteredCount === 0" id="tasks-empty">
      <EmptyState :title="localized(taskCopy.emptyTitle)" :description="t('tasks.empty')">
        <template #action>
          <Button id="tasks-empty-reset" variant="light" @click="emit('reset')">{{ localized(taskCopy.showAll) }}</Button>
        </template>
      </EmptyState>
    </div>

    <!-- Single focused group: render ordered subtasks directly with stage numbers -->
    <div v-else-if="singleFocusedSection" id="tasks-grid" class="task-board__list">
      <TaskCard
        v-for="(task, idx) in singleFocusedSection.tasks"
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

    <!-- Multi-group view -->
    <div v-else-if="effectiveView === 'groups'" id="tasks-groups" class="task-board__groups">
      <TaskGroupSection
        v-for="section in groupedSections?.sections ?? []"
        :key="section.group.number"
        :group="section.group"
        :tasks="section.tasks"
        :project-name="projectName"
        :rules-points="rulesPoints"
        :selected-task-number="selectedTaskNumber"
        :muted-when-completed="mutedWhenCompleted"
        @open-group="emit('openGroup', $event)"
        @open-task="emit('openTask', $event)"
        @hover-task="emit('hoverTask', $event)"
      />

      <div v-if="groupedSections?.standaloneTasks.length" class="task-board__standalone">
        <h3 class="task-board__standalone-title">
          {{ localized(taskCopy.standaloneGroup) }}
          <Tag variant="outline" size="sm" numeric>{{ groupedSections.standaloneTasks.length }}</Tag>
        </h3>
        <div id="tasks-grid" class="task-board__list">
          <TaskCard
            v-for="task in groupedSections.standaloneTasks"
            :key="task.number"
            :task="task"
            :project-name="projectName"
            :rules-points="rulesPoints"
            :selected="selectedTaskNumber === task.number"
            :muted-when-completed="mutedWhenCompleted"
            @open="emit('openTask', $event)"
            @hover="emit('hoverTask', $event)"
          />
        </div>
      </div>
    </div>

    <!-- Flat paginated list -->
    <div v-else class="task-board__flat">
      <div id="tasks-grid" class="task-board__list">
        <TaskCard
          v-for="task in visibleTasks"
          :key="task.number"
          :task="task"
          :project-name="projectName"
          :rules-points="rulesPoints"
          :selected="selectedTaskNumber === task.number"
          :muted-when-completed="mutedWhenCompleted"
          @open="emit('openTask', $event)"
          @hover="emit('hoverTask', $event)"
        />
      </div>

      <Pagination
        v-if="pageCount > 1"
        id="tasks-pagination"
        :page="currentPage"
        :page-count="pageCount"
        :aria-label="t('tasks.pagination.label')"
        :prev-label="t('pagination.previous')"
        :next-label="t('pagination.next')"
        :jump-label="localized(taskCopy.jumpLabel)"
        :page-label="() => paginationStatus"
        @change="onPageChange"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {Button, EmptyState, Pagination, Tag} from 'endfield-ui';
import type {GroupedTaskSection, SearchTask} from './useTasksPage';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  visibleTasks: SearchTask[];
  groupedSections?: {sections: GroupedTaskSection[]; standaloneTasks: SearchTask[]};
  effectiveView?: 'groups' | 'flat';
  /** Active group filter value ('all', 'standalone', or numeric group string). */
  activeGroupKey?: string;
  selectedTaskNumber?: number | null;
  /** Stable transition key excluding search text so channel switches animate smoothly while typing stays instant. */
  transitionKey?: string;
  /** Tone down completed rows only in mixed-status lists. */
  mutedWhenCompleted?: boolean;
  rulesPoints?: number[];
  filteredCount: number;
  pageCount: number;
  currentPage: number;
  paginationStatus: string;
  projectName: (id: string) => string;
}>();

const emit = defineEmits<{
  openTask: [number: number];
  openGroup: [number: number];
  hoverTask: [number | null];
  reset: [];
  changePage: [delta: number];
}>();

const {t, localized} = useI18n();

const singleFocusedSection = computed<GroupedTaskSection | null>(() => {
  if (props.effectiveView !== 'groups') return null;
  if (!props.activeGroupKey || props.activeGroupKey === 'all' || props.activeGroupKey === 'standalone') return null;
  const sections = props.groupedSections?.sections ?? [];
  if (sections.length === 1 && !props.groupedSections?.standaloneTasks.length) return sections[0]!;
  return null;
});

function onPageChange(page: number) {
  const delta = page - props.currentPage;
  if (delta !== 0) emit('changePage', delta);
}
</script>

<style scoped lang="scss">
.task-board {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  outline: none;
  scroll-margin-top: 11rem;
}

.task-board__flat,
.task-board__groups {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.task-board__list {
  display: flex;
  flex-direction: column;
  gap: 0.6875rem;
}

.task-board__standalone {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.task-board__standalone-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  font-size: var(--ef-text-sm);
  font-weight: 700;
  color: var(--ef-ink);
}

/* Smooth single-pass transition on channel/status/page switch */
.board-swap-enter-active,
.board-swap-leave-active {
  transition: opacity 150ms cubic-bezier(0.2, 0, 0, 1), transform 150ms cubic-bezier(0.2, 0, 0, 1);
}

.board-swap-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.board-swap-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (prefers-reduced-motion: reduce) {
  .board-swap-enter-active,
  .board-swap-leave-active {
    transition: none !important;
  }

  .board-swap-enter-from,
  .board-swap-leave-to {
    transform: none;
  }
}
</style>
