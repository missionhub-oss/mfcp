<!--
Task plaza body: only wires page state, filter controls, task board and detail dialog together.
Rendered after pages/tasks/index.vue passes the initial payload; data fetching, filtering and syncing live elsewhere.
Usage:
  <Tasks :payload="payload" />
-->
<template>
  <div class="mfcp-container mfcp-stack">
    <!-- Page header and sync bar -->
    <TaskHero
      :syncing="syncing"
      :sync-mode="syncMode"
      :sync-time-iso="syncTimeIso"
      @sync="syncLiveFromGitHub"
    />

    <!-- Status stats; click a number to filter by it -->
    <TaskKpis :stats="stats" :status="filters.status" @select="selectStatus" />

    <!-- Account bar: sign-in entry and the "my tasks" segments -->
    <TaskAccountBanner
      :signed-in="signedIn"
      :account-user="accountUser"
      :account-profile="accountProfile"
      :mine="filters.mine"
      :my-task-counts="myTaskCounts"
      :profile-href="profileHref"
      @login="openDialog"
      @select-mine="selectMine"
    />

    <!-- Filters: search, status, project, level, tag, sort, plus the roadmap note when a project is selected -->
    <TaskFilters
      :filters="filters"
      :status-counts="statusCounts"
      :years="years"
      :projects="projects"
      :levels="levels"
      :project-counts="projectCounts"
      :tag-facets="tagFacets"
      :filtered-count="filteredTasks.length"
      :total-count="tasks.length"
      :has-filters="hasFilters"
      :active-project="activeProject"
      @select-status="selectStatus"
      @select-project="selectProject"
      @select-level="selectLevel"
      @select-tag="selectTag"
      @clear-label="clearLabel"
      @search="setSearch"
      @year="setYear"
      @sort="setSort"
      @reset="resetAllFilters"
    />

    <!-- Task board: item grid, empty state, pagination -->
    <TaskBoard
      :visible-tasks="visibleTasks"
      :filtered-count="filteredTasks.length"
      :page-count="pageCount"
      :current-page="currentPage"
      :pagination-status="paginationStatus"
      :project-name="projectName"
      :project-filter="filters.project"
      :tag-filter="filters.tag"
      @open-task="openTaskDetail"
      @quick-tag="toggleTagPill"
      @quick-project="toggleProjectPill"
      @reset="resetAllFilters"
      @change-page="changePage"
    />
  </div>

  <!-- Detail dialog: the #task-<n> deep link opens here too -->
  <TaskDetail :active-task="activeTask" :project-name="projectName" @close="closeTaskDetail" />
</template>

<script setup lang="ts">
import type {TasksPayload} from './useTasksPage';
import {useTasksPage} from './useTasksPage';
import {useTaskSync} from './useTaskSync';
import TaskHero from './TaskHero.vue';
import TaskKpis from './TaskKpis.vue';
import TaskAccountBanner from './TaskAccountBanner.vue';
import TaskFilters from './TaskFilters.vue';
import TaskBoard from './TaskBoard.vue';
import TaskDetail from './TaskDetail.vue';

const props = defineProps<{payload: TasksPayload}>();

const page = useTasksPage(props.payload);
const {
  tasks,
  filters,
  levels,
  stats,
  statusCounts,
  years,
  projects,
  projectCounts,
  tagFacets,
  myTaskCounts,
  profileHref,
  filteredTasks,
  visibleTasks,
  pageCount,
  currentPage,
  activeProject,
  hasFilters,
  paginationStatus,
  activeTask,
  signedIn,
  accountUser,
  accountProfile,
  projectName,
  selectStatus,
  selectProject,
  selectLevel,
  selectTag,
  clearLabel,
  selectMine,
  setSearch,
  setYear,
  setSort,
  resetAllFilters,
  changePage,
  toggleTagPill,
  toggleProjectPill,
  openTaskDetail,
  closeTaskDetail,
} = page;

const {syncing, syncMode, syncTimeIso, syncLiveFromGitHub} = useTaskSync({
  builtAt: props.payload.builtAt,
  rulesPoints: props.payload.rulesPoints,
  knownUsers: page.knownUsers,
  replaceTasks: page.replaceTasks,
});

const {openDialog} = useAccount();
</script>
