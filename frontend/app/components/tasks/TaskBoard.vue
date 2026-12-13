<!--
Task board: renders either grouped TaskGroupSection blocks + standalone tasks (when effectiveView === 'groups')
or the flat paginated TaskCard grid, plus empty state and event delegation.
-->
<template>
  <section class="task-board" aria-labelledby="tasks-title">
    <Panel class="task-board__panel">
      <PanelHeader variant="band">
        {{ localized(taskCopy.boardTitle) }}
        <template #extra><Tag variant="outline" size="sm" numeric>{{ filteredCount }} {{ t('tasks.filter.unit') }}</Tag></template>
      </PanelHeader>

      <PanelBody class="task-board__body">
        <div v-if="effectiveView === 'groups' && filteredCount > 0" id="tasks-groups" class="task-board__groups" @click="onGridClick">
          <TaskGroupSection
            v-for="section in groupedSections?.sections ?? []"
            :key="section.group.number"
            :group="section.group"
            :tasks="section.tasks"
            :project-name="projectName"
            :project-filter="projectFilter"
            :tag-filter="tagFilter"
            @open-group="emit('openGroup', $event)"
          />

          <div v-if="groupedSections?.standaloneTasks.length" class="task-board__standalone">
            <h3 class="task-board__standalone-title">
              {{ localized(taskCopy.standaloneGroup) }}
              <Tag variant="outline" size="sm" numeric>{{ groupedSections.standaloneTasks.length }}</Tag>
            </h3>
            <div class="task-board__grid" id="tasks-grid">
              <TaskCard
                v-for="task in groupedSections.standaloneTasks"
                :key="task.number"
                :task="task"
                :project-name="projectName"
                :project-filter="projectFilter"
                :tag-filter="tagFilter"
                :group-filter="groupFilter"
              />
            </div>
          </div>
        </div>

        <template v-else>
          <!-- Flat item grid: event delegation handles title, project, group, tag and detail button clicks -->
          <div class="task-board__grid" id="tasks-grid" @click="onGridClick">
            <TaskCard
              v-for="task in visibleTasks"
              :key="task.number"
              :task="task"
              :project-name="projectName"
              :project-filter="projectFilter"
              :tag-filter="tagFilter"
              :group-filter="groupFilter"
            />
          </div>

          <!-- Pagination: only shown in flat view when there is more than one page -->
          <div v-if="pageCount > 1 && filteredCount > 0" class="task-board__pagination">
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
        </template>

        <!-- Empty state: shown when filtering leaves nothing -->
        <div v-if="filteredCount === 0" id="tasks-empty" class="task-board__empty">
          <EmptyState :title="localized(taskCopy.emptyTitle)" :description="t('tasks.empty')">
            <template #action>
              <Button id="tasks-empty-reset" variant="light" @click="emit('reset')">{{ t('tasks.filter.reset') }}</Button>
            </template>
          </EmptyState>
        </div>
      </PanelBody>
    </Panel>
  </section>
</template>

<script setup lang="ts">
import {Button, EmptyState, Pagination, Panel, PanelBody, PanelHeader, Tag} from 'endfield-ui';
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
  projectFilter: string;
  tagFilter: string;
  groupFilter?: string;
}>();

const emit = defineEmits<{
  openTask: [number: number];
  openGroup: [number: number];
  quickTag: [id: string];
  quickProject: [id: string];
  quickGroup: [number: number];
  reset: [];
  changePage: [delta: number];
}>();

const {t, localized} = useI18n();

function onGridClick(event: MouseEvent) {
  const target = event.target as HTMLElement;
  const quickGroup = target.closest<HTMLElement>('[data-quick-group]');
  if (quickGroup) {
    event.preventDefault();
    const id = Number(quickGroup.getAttribute('data-quick-group'));
    if (Number.isFinite(id) && id > 0) emit('quickGroup', id);
    return;
  }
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
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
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
