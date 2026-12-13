<!--
Task plaza body: wires page state, filter controls, grouped/flat task board, task detail dialog and group detail dialog.
Usage:
  <Tasks :payload="payload" />
-->
<template>
  <div class="mfcp-container mfcp-stack">
    <!-- Page header -->
    <TaskHero />

    <!-- Prominent Open Source Contribution Guide entry + per-project guides -->
    <TaskGuideEntry :projects="projects" />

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

    <!-- Filters: search, year, sort, status, ready-only, project, group, level, tag and view mode -->
    <TaskFilters
      :filters="filters"
      :status-counts="statusCounts"
      :years="years"
      :projects="projects"
      :levels="levels"
      :project-counts="projectCounts"
      :group-facets="groupFacets"
      :standalone-count="standaloneCount"
      :has-groups="hasGroups"
      :has-blocked-tasks="hasBlockedTasks"
      :effective-view="effectiveView"
      :tag-facets="tagFacets"
      :filtered-count="filteredTasks.length"
      :total-count="tasks.length"
      :has-filters="hasFilters"
      :active-project="activeProject"
      @select-status="selectStatus"
      @select-project="selectProject"
      @select-group="selectGroup"
      @toggle-ready-only="toggleReadyOnly"
      @set-view="setView"
      @select-level="selectLevel"
      @select-tag="selectTag"
      @clear-label="clearLabel"
      @search="setSearch"
      @year="setYear"
      @sort="setSort"
      @reset="resetAllFilters"
    />

    <!-- Task board: grouped sections or flat grid, empty state, pagination -->
    <TaskBoard
      :visible-tasks="visibleTasks"
      :grouped-sections="groupedSections"
      :effective-view="effectiveView"
      :filtered-count="filteredTasks.length"
      :page-count="pageCount"
      :current-page="currentPage"
      :pagination-status="paginationStatus"
      :project-name="projectName"
      :project-filter="filters.project"
      :tag-filter="filters.tag"
      :group-filter="filters.group"
      @open-task="openTaskDetail"
      @open-group="openGroupDetail"
      @quick-tag="toggleTagPill"
      @quick-project="toggleProjectPill"
      @quick-group="toggleGroupPill"
      @reset="resetAllFilters"
      @change-page="changePage"
    />
  </div>

  <!-- Task detail dialog (#task-N) -->
  <TaskDetail
    :active-task="activeTask"
    :project-name="projectName"
    @close="closeTaskDetail"
    @open-task="openTaskDetail"
    @open-group="openGroupDetail"
  />

  <!-- Group detail dialog (#group-N) -->
  <TaskGroupDetail
    :active-group="activeGroup"
    :subtasks="activeGroupTasks"
    :project-name="projectName"
    @close="closeGroupDetail"
    @open-task="openTaskDetail"
  />
</template>

<script setup lang="ts">
import type {TasksPayload} from './useTasksPage';
import {useTasksPage} from './useTasksPage';
import TaskHero from './TaskHero.vue';
import TaskGuideEntry from './TaskGuideEntry.vue';
import TaskKpis from './TaskKpis.vue';
import TaskAccountBanner from './TaskAccountBanner.vue';
import TaskFilters from './TaskFilters.vue';
import TaskBoard from './TaskBoard.vue';
import TaskDetail from './TaskDetail.vue';
import TaskGroupDetail from './TaskGroupDetail.vue';

const props = defineProps<{payload: TasksPayload}>();

const page = useTasksPage(props.payload);
const {
  tasks,
  filters,
  levels,
  stats,
  hasGroups,
  hasBlockedTasks,
  statusCounts,
  years,
  projects,
  projectCounts,
  groupFacets,
  standaloneCount,
  tagFacets,
  myTaskCounts,
  profileHref,
  filteredTasks,
  groupedSections,
  effectiveView,
  visibleTasks,
  pageCount,
  currentPage,
  activeProject,
  hasFilters,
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
  toggleReadyOnly,
  setView,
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
  toggleGroupPill,
  openTaskDetail,
  closeTaskDetail,
  openGroupDetail,
  closeGroupDetail,
} = page;

const {openDialog} = useAccount();
</script>
