<!--
Task plaza body: status tabs, filter bar, grouped/flat task board, task detail drawer and group detail drawer.
Usage:
  <Tasks :payload="payload" />
-->
<template>
  <div class="mfcp-container tasks-page">
    <!-- Page header and contribution guide links -->
    <TaskHero :projects="projects" />

    <!-- Signed in only: identity and the "my tasks" shortcuts -->
    <TaskAccountBanner
      v-if="signedIn"
      :account-user="accountUser"
      :account-profile="accountProfile"
      :mine="filters.mine"
      :my-task-counts="myTaskCounts"
      :profile-href="profileHref"
      @select-mine="selectMine"
    />

    <!-- Dedicated entry shelves for Projects and active Groups -->
    <TaskSpotlight
      :projects="projects"
      :total-project-count="totalProjectCount"
      :active-project="filters.project"
      :groups="groupFacets"
      :active-group="filters.group"
      :standalone-count="standaloneCount"
      :project-name="projectName"
      @select-project="selectProject"
      @select-group="selectGroup"
      @open-group="openGroupDetail"
    />

    <Tabs variant="wedge" :model-value="filters.status" @update:model-value="selectStatus">
      <!-- Status first: which tasks can still be claimed is the question most visitors arrive with -->
      <div class="tasks-page__status">
        <TabList id="status-filter-group" class="tasks-page__tabs" :aria-label="t('tasks.filter.status')">
          <Tab
            v-for="option in statusTabs"
            :key="option.value"
            :value="option.value"
            :count="option.count"
            :data-status="option.value"
          >{{ option.label }}</Tab>
        </TabList>
        <FilterChip
          size="sm"
          data-beginner
          :selected="filters.level === '1'"
          @selected-change="toggleBeginner"
        >{{ localized(taskCopy.beginner) }}</FilterChip>
      </div>

      <TaskFilters
        :filters="filters"
        :items="activeItems"
        :years="years"
        :levels="levels"
        :has-groups="hasGroups"
        :has-blocked-tasks="hasBlockedTasks"
        :effective-view="effectiveView"
        :filtered-count="filteredTasks.length"
        @search="setSearch"
        @select-level="selectLevel"
        @year="setYear"
        @sort="setSort"
        @ready-only="setReadyOnly"
        @set-view="setView"
        @remove="removeItem"
        @clear="resetFilters"
      />

      <!-- One panel per tab keeps every aria-controls valid; only the selected one renders the board -->
      <TabPanel v-for="option in statusTabs" :key="option.value" :value="option.value">
        <TaskBoard
          :visible-tasks="visibleTasks"
          :grouped-sections="groupedSections"
          :effective-view="effectiveView"
          :filtered-count="filteredTasks.length"
          :page-count="pageCount"
          :current-page="currentPage"
          :pagination-status="paginationStatus"
          :project-name="projectName"
          @open-task="openTaskDetail"
          @open-group="openGroupDetail"
          @reset="showAllTasks"
          @change-page="changePage"
        />
      </TabPanel>
    </Tabs>
  </div>

  <!-- Task detail drawer (#task-N) -->
  <TaskDetail
    :active-task="activeTask"
    :project-name="projectName"
    @close="closeDetail"
    @open-task="openTaskDetail"
    @open-group="openGroupDetail"
  />

  <!-- Group detail drawer (#group-N) -->
  <TaskGroupDetail
    :active-group="activeGroup"
    :subtasks="activeGroupTasks"
    :project-name="projectName"
    @close="closeDetail"
    @open-task="openTaskDetail"
  />
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {FilterChip, Tab, TabList, TabPanel, Tabs} from 'endfield-ui';
import type {TasksPayload} from './useTasksPage';
import {useTasksPage} from './useTasksPage';
import {taskCopy} from './tasks-copy';
import TaskHero from './TaskHero.vue';
import TaskAccountBanner from './TaskAccountBanner.vue';
import TaskSpotlight from './TaskSpotlight.vue';
import TaskFilters from './TaskFilters.vue';
import TaskBoard from './TaskBoard.vue';
import TaskDetail from './TaskDetail.vue';
import TaskGroupDetail from './TaskGroupDetail.vue';

const props = defineProps<{payload: TasksPayload}>();

const {t, localized} = useI18n();

const {
  filters,
  levels,
  hasGroups,
  hasBlockedTasks,
  statusCounts,
  years,
  projects,
  totalProjectCount,
  groupFacets,
  standaloneCount,
  myTaskCounts,
  profileHref,
  filteredTasks,
  groupedSections,
  effectiveView,
  visibleTasks,
  pageCount,
  currentPage,
  activeItems,
  paginationStatus,
  activeTask,
  activeGroup,
  activeGroupTasks,
  signedIn,
  accountUser,
  accountProfile,
  projectName,
  selectStatus,
  selectProject,
  selectGroup,
  setReadyOnly,
  setView,
  selectLevel,
  toggleBeginner,
  selectMine,
  setSearch,
  setYear,
  setSort,
  removeItem,
  resetFilters,
  showAllTasks,
  changePage,
  openTaskDetail,
  openGroupDetail,
  closeDetail,
} = useTasksPage(props.payload);

const statusTabs = computed(() => [
  {value: 'available', label: t('tasks.status.available'), count: statusCounts.value.available},
  {value: 'claimed', label: t('tasks.status.claimed'), count: statusCounts.value.claimed},
  {value: 'needs-review', label: localized(taskCopy.needsReview), count: statusCounts.value.review},
  {value: 'completed', label: t('tasks.status.completed'), count: statusCounts.value.completed},
  {value: 'all', label: t('tasks.status.all'), count: statusCounts.value.all},
]);
</script>

<style scoped lang="scss">
.tasks-page {
  display: flex;
  flex-direction: column;
  gap: clamp(1rem, 2.4vw, 1.75rem);
}

.tasks-page__status {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
}

/* Narrow screens scroll the tabs sideways instead of squeezing the counts */
.tasks-page__tabs {
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

@media (max-width: 700px) {
  .tasks-page__status {
    flex-direction: column;
    align-items: flex-start;
  }

  .tasks-page__tabs {
    max-width: 100%;
  }
}
</style>
