<!--
Task filters: one FilterBar with search, project, group, level and year, the rarely used switches under "More", and sorting.
Rendered by Tasks.vue; filter state lives in useTasksPage and this component only emits each selection back to the parent.
Usage:
  <TaskFilters :filters="filters" :items="activeItems" :years="years" :projects="projects" :levels="levels"
    :filtered-count="filteredTasks.length" :active-project="activeProject"
    @search="setSearch" @select-project="selectProject" @select-level="selectLevel" @year="setYear"
    @sort="setSort" @remove="removeItem" @clear="resetFilters" />
-->
<template>
  <FilterBar
    class="task-filters"
    sticky
    :items="items"
    :aria-label="localized(taskCopy.filtersAria)"
    :filters-label="localized(taskCopy.filters)"
    :more-label="hasMore ? localized(taskCopy.more) : undefined"
    :apply-label="localized(taskCopy.showResults)"
    :clear-label="localized(taskCopy.clearAll)"
    :remove-label="localized(taskCopy.remove)"
    :close-label="localized(taskCopy.closeFilters)"
    @remove="emit('remove', $event)"
    @clear="emit('clear')"
  >
    <template #search>
      <Input
        variant="outline"
        input-id="task-search"
        type="search"
        autocomplete="off"
        :model-value="filters.q"
        :placeholder="t('tasks.filter.search')"
        :aria-label="t('tasks.filter.search')"
        @update:model-value="emit('search', String($event ?? ''))"
      >
        <template #start><Crosshair :size="16" /></template>
      </Input>
    </template>

    <Select
      id="task-project-filter"
      variant="outline"
      :inline-label="localized(taskCopy.filterProject)"
      :items="projectOptions"
      :model-value="filters.project"
      @update:model-value="emit('selectProject', single($event, 'all'))"
    />
    <Select
      v-if="groupOptions.length > 1"
      id="task-group-filter"
      variant="outline"
      :inline-label="localized(taskCopy.filterGroup)"
      :items="groupOptions"
      :model-value="filters.group"
      @update:model-value="emit('selectGroup', single($event, 'all'))"
    />
    <Select
      id="task-level-filter"
      variant="outline"
      :inline-label="localized(taskCopy.filterLevel)"
      :items="levelOptions"
      :model-value="filters.level"
      @update:model-value="emit('selectLevel', single($event, 'all'))"
    />
    <Select
      id="task-year-filter"
      variant="outline"
      :inline-label="localized(taskCopy.filterYear)"
      :items="yearOptions"
      :model-value="filters.year"
      @update:model-value="emit('year', single($event, 'all'))"
    />

    <template #more>
      <Switch
        v-if="hasBlockedTasks || filters.readyOnly"
        data-ready-only
        :model-value="filters.readyOnly"
        @update:model-value="emit('readyOnly', $event)"
      >{{ localized(taskCopy.readyOnly) }}</Switch>
      <Switch
        v-if="hasGroups"
        data-view-mode="groups"
        :model-value="effectiveView === 'groups'"
        @update:model-value="emit('setView', $event ? 'groups' : 'flat')"
      >{{ localized(taskCopy.viewGroups) }}</Switch>
    </template>

    <template #end>
      <Select
        id="task-sort"
        variant="outline"
        :inline-label="localized(taskCopy.filterSort)"
        :items="sortOptions"
        :model-value="filters.sort"
        @update:model-value="emit('sort', single($event, 'newest'))"
      />
    </template>

    <template #summary>
      <span class="task-filters__summary">
        <span role="status" aria-live="polite">
          {{ yearSummary }} ·
          <strong id="tasks-visible-count">{{ filteredCount }}</strong>
          {{ t('tasks.filter.unit') }}
        </span>
        <NuxtLink
          v-if="activeProject"
          id="tasks-project-banner-link"
          class="task-filters__guide"
          :to="`/projects/${activeProject.id}/`"
        >{{ activeProject.name }} · {{ t('tasks.roadmapBanner.cta') }}</NuxtLink>
      </span>
    </template>
  </FilterBar>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {Crosshair, FilterBar, Input, Select, Switch, type FilterBarItem, type SelectOption} from 'endfield-ui';
import type {GroupFacet, ProjectFacet, TaskFilterState} from './useTasksPage';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  filters: TaskFilterState;
  items: FilterBarItem[];
  years: number[];
  projects: ProjectFacet[];
  levels: number[];
  groupFacets?: GroupFacet[];
  standaloneCount?: number;
  hasGroups?: boolean;
  hasBlockedTasks?: boolean;
  effectiveView?: 'groups' | 'flat';
  filteredCount: number;
  activeProject: ProjectFacet | null;
}>();

const emit = defineEmits<{
  search: [value: string];
  selectProject: [id: string];
  selectGroup: [id: string];
  selectLevel: [level: string];
  year: [value: string];
  sort: [value: string];
  readyOnly: [value: boolean];
  setView: [view: 'groups' | 'flat'];
  remove: [key: string];
  clear: [];
}>();

const {t, localized} = useI18n();

const hasMore = computed(() => props.hasGroups || props.hasBlockedTasks || props.filters.readyOnly);

const anyOption = computed<SelectOption>(() => ({value: 'all', label: localized(taskCopy.any)}));

const projectOptions = computed<SelectOption[]>(() => [
  anyOption.value,
  ...props.projects.map(project => ({value: project.id, label: `${project.name} (${project.count})`})),
]);

const groupOptions = computed<SelectOption[]>(() => [
  anyOption.value,
  ...(props.groupFacets ?? []).map(group => {
    const name = localized(group.shortLabelI18n ?? group.titleI18n) || group.title;
    const prefix = group.category === 'partner' ? localized(taskCopy.groupPartnerChip) : group.badge;
    return {value: String(group.number), label: `${prefix ? `${prefix} ` : ''}${name} (${group.count})`};
  }),
  ...(props.standaloneCount || props.filters.group === 'standalone'
    ? [{value: 'standalone', label: `${localized(taskCopy.standaloneGroup)} (${props.standaloneCount ?? 0})`}]
    : []),
]);

const levelOptions = computed<SelectOption[]>(() => [
  anyOption.value,
  ...props.levels.map(level => ({value: String(level), label: `L${level}`})),
]);

const yearOptions = computed<SelectOption[]>(() => [
  ...props.years.map(year => ({value: String(year), label: String(year)})),
  anyOption.value,
]);

const sortOptions = computed<SelectOption[]>(() => [
  {value: 'newest', label: t('tasks.sort.newest')},
  {value: 'updated', label: t('tasks.sort.updated')},
  {value: 'level-asc', label: t('tasks.sort.levelAsc')},
  {value: 'level-desc', label: t('tasks.sort.levelDesc')},
]);

const yearSummary = computed(() => props.filters.year === 'all' ? t('tasks.filter.allYears') : props.filters.year);

function single(value: string | string[] | null, fallback: string) {
  return typeof value === 'string' ? value : fallback;
}
</script>

<style scoped lang="scss">
/* Stop below the sticky site header */
.task-filters {
  --ef-filter-bar-top: 3.5rem;
  margin-block: 0.75rem 1rem;
}

.task-filters__summary {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;

  strong {
    font-family: var(--ef-font-tech);
    font-variant-numeric: tabular-nums;
    color: var(--ef-ink);
  }
}

.task-filters__guide {
  color: var(--ef-accent-ink);
  text-decoration: underline;
  text-underline-offset: 0.2em;

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: 2px;
  }
}
</style>
