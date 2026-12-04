<!--
Task board: the task item grid, empty state and pagination bar.
Rendered by Tasks.vue; clicks on an item's title, project, tag or detail button are forwarded to the page state handler.
Usage:
  <TaskBoard :visible-tasks="visibleTasks" :filtered-count="filteredTasks.length" :page-count="pageCount"
    :current-page="currentPage" :pagination-status="paginationStatus" :project-name="projectName"
    :project-filter="filters.project" :tag-filter="filters.tag"
    @open-task="openTaskDetail" @quick-tag="toggleTagPill" @quick-project="toggleProjectPill"
    @reset="resetAllFilters" @change-page="changePage" />
-->
<template>
  <section class="task-board" aria-labelledby="tasks-title">
    <Panel class="task-board__panel">
      <PanelHeader variant="band">
        {{ localized(taskCopy.boardTitle) }}
        <template #extra><Tag variant="outline" size="sm" numeric>{{ filteredCount }} {{ t('tasks.filter.unit') }}</Tag></template>
      </PanelHeader>

      <PanelBody class="task-board__body">
        <!-- Item grid: event delegation handles title, project, tag and detail button clicks -->
        <div class="task-board__grid" id="tasks-grid" @click="onGridClick">
          <TaskCard
            v-for="task in visibleTasks"
            :key="task.number"
            :task="task"
            :project-name="projectName"
            :project-filter="projectFilter"
            :tag-filter="tagFilter"
          />
        </div>

        <!-- Empty state: shown when filtering leaves nothing -->
        <div v-if="filteredCount === 0" id="tasks-empty" class="task-board__empty">
          <EmptyState :title="localized(taskCopy.emptyTitle)" :description="t('tasks.empty')">
            <template #action>
              <Button id="tasks-empty-reset" variant="light" @click="emit('reset')">{{ t('tasks.filter.reset') }}</Button>
            </template>
          </EmptyState>
        </div>

        <!-- Pagination: the whole bar is hidden when there is only one page -->
        <div v-if="pageCount > 1" class="task-board__pagination">
          <Pagination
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
      </PanelBody>
    </Panel>
  </section>
</template>

<script setup lang="ts">
import {Button, EmptyState, Pagination, Panel, PanelBody, PanelHeader, Tag} from 'endfield-ui';
import type {SearchTask} from './useTasksPage';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  visibleTasks: SearchTask[];
  filteredCount: number;
  pageCount: number;
  currentPage: number;
  paginationStatus: string;
  projectName: (id: string) => string;
  projectFilter: string;
  tagFilter: string;
}>();

const emit = defineEmits<{
  openTask: [number: number];
  quickTag: [id: string];
  quickProject: [id: string];
  reset: [];
  changePage: [delta: number];
}>();

const {t, localized} = useI18n();

// Card grid: detect tag, project and detail clicks in turn; do not intercept anything else
function onGridClick(event: MouseEvent) {
  const target = event.target as HTMLElement;
  const quickTag = target.closest<HTMLElement>('[data-quick-tag]');
  if (quickTag) {
    event.preventDefault();
    const id = quickTag.getAttribute('data-quick-tag');
    if (id) emit('quickTag', id);
    return;
  }
  const quickProject = target.closest<HTMLElement>('[data-quick-project]');
  if (quickProject) {
    event.preventDefault();
    const id = quickProject.getAttribute('data-quick-project');
    if (id) emit('quickProject', id);
    return;
  }
  const trigger = target.closest<HTMLElement>('[data-open-task]');
  if (!trigger) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // leave modifier clicks to the browser so it can open a new tab
  event.preventDefault();
  emit('openTask', Number(trigger.getAttribute('data-open-task')));
}

function onPageChange(page: number) {
  const delta = page - props.currentPage;
  if (delta !== 0) emit('changePage', delta);
}
</script>

<style scoped lang="scss">
.task-board__body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.task-board__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 21rem), 1fr));
  gap: 1rem;
}

.task-board__empty {
  display: flex;
  flex-direction: column;
}

.task-board__pagination {
  padding-top: 0.25rem;
}
</style>
