<!--
Task board: renders either grouped TaskGroupSection blocks + standalone tasks (when effectiveView === 'groups')
or the flat paginated TaskCard grid, plus the empty state.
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

    <div v-else-if="effectiveView === 'groups'" id="tasks-groups" class="task-board__groups">
      <TaskGroupSection
        v-for="section in groupedSections?.sections ?? []"
        :key="section.group.number"
        :group="section.group"
        :tasks="section.tasks"
        :project-name="projectName"
        @open-group="emit('openGroup', $event)"
        @open-task="emit('openTask', $event)"
      />

      <div v-if="groupedSections?.standaloneTasks.length" class="task-board__standalone">
        <h3 class="task-board__standalone-title">
          {{ localized(taskCopy.standaloneGroup) }}
          <Tag variant="outline" size="sm" numeric>{{ groupedSections.standaloneTasks.length }}</Tag>
        </h3>
        <div id="tasks-grid" class="task-board__grid">
          <TaskCard
            v-for="task in groupedSections.standaloneTasks"
            :key="task.number"
            :task="task"
            :project-name="projectName"
            @open="emit('openTask', $event)"
          />
        </div>
      </div>
    </div>

    <template v-else>
      <div id="tasks-grid" class="task-board__grid">
        <TaskCard
          v-for="task in visibleTasks"
          :key="task.number"
          :task="task"
          :project-name="projectName"
          @open="emit('openTask', $event)"
        />
      </div>

      <!-- Only the flat view is paged -->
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
    </template>
  </section>
</template>

<script setup lang="ts">
import {Button, EmptyState, Pagination, Tag} from 'endfield-ui';
import type {GroupedTaskSection, SearchTask} from './useTasksPage';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  visibleTasks: SearchTask[];
  groupedSections?: {sections: GroupedTaskSection[]; standaloneTasks: SearchTask[]};
  effectiveView?: 'groups' | 'flat';
  filteredCount: number;
  pageCount: number;
  currentPage: number;
  paginationStatus: string;
  projectName: (id: string) => string;
}>();

const emit = defineEmits<{
  openTask: [number: number];
  openGroup: [number: number];
  reset: [];
  changePage: [delta: number];
}>();

const {t, localized} = useI18n();

function onPageChange(page: number) {
  const delta = page - props.currentPage;
  if (delta !== 0) emit('changePage', delta);
}
</script>

<style scoped lang="scss">
.task-board {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  outline: none;
  scroll-margin-top: 11rem;   /* site header plus the sticky filter bar */
}

.task-board__groups {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.task-board__standalone {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.task-board__standalone-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  font-size: var(--ef-text-base);
  font-weight: 700;
  color: var(--ef-ink);
}

.task-board__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 21rem), 1fr));
  gap: 0.75rem;
}
</style>
