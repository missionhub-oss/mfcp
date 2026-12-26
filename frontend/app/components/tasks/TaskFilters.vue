<!--
Task filters: search, year, sort, status, project, level, tag and result count, ending with the roadmap note when a project is selected.
Rendered by Tasks.vue; filter state lives in useTasksPage and this component only emits each selection back to the parent.
Usage:
  <TaskFilters :filters="filters" :status-counts="statusCounts" :years="years" :projects="projects"
    :levels="levels" :tag-facets="tagFacets" :filtered-count="filteredTasks.length" :total-count="tasks.length"
    :has-filters="hasFilters" :active-project="activeProject"
    @select-status="selectStatus" @select-project="selectProject" @select-level="selectLevel"
    @select-tag="selectTag" @clear-label="clearLabel" @search="setSearch" @year="setYear"
    @sort="setSort" @reset="resetAllFilters" />
-->
<template>
  <section class="task-filters" :aria-label="localized(taskCopy.filtersAria)">
    <Panel class="task-filter-panel">
      <PanelHeader variant="band">
        {{ localized(taskCopy.filtersTitle) }}
        <template #extra><Tag variant="outline" size="sm" numeric>{{ filteredCount }}</Tag></template>
      </PanelHeader>

      <PanelBody class="task-filter-body">
        <!-- Search, year, sort: search takes the main column, the two selects stay narrow -->
        <div class="task-filter-search">
          <Input variant="outline"
            input-id="task-search"
            type="search"
            autocomplete="off"
            :model-value="filters.q"
            :placeholder="t('tasks.filter.search')"
            :aria-label="t('tasks.filter.search')"
            @update:model-value="onSearchInput"
          >
            <template #start><Crosshair :size="16" /></template>
          </Input>

          <Field :label="t('tasks.filter.year')" control-id="task-year-filter">
            <Select variant="outline"
              id="task-year-filter"
              :items="yearOptions"
              :model-value="filters.year"
              @update:model-value="onYearChange"
            />
          </Field>

          <Field :label="t('tasks.filter.sort')" control-id="task-sort">
            <Select variant="outline"
              id="task-sort"
              :items="sortOptions"
              :model-value="filters.sort"
              @update:model-value="onSortChange"
            />
          </Field>
        </div>

        <!-- Status: filter by claim status within the active project/tag/search scope -->
        <div class="task-filter-row">
          <span id="status-filter-label" class="task-filter-row__label">{{ t('tasks.filter.status') }}</span>
          <div id="status-filter-group" class="task-filter-row__chips" role="group" aria-labelledby="status-filter-label">
            <FilterChip
              v-for="option in statusOptions"
              :key="option.key"
              size="sm"
              :data-status="option.key"
              :selected="filters.status === option.key"
              @selected-change="emit('selectStatus', option.key)"
            >{{ option.label }} <span class="task-filter-row__count">{{ option.count }}</span></FilterChip>
            <FilterChip
              v-if="hasBlockedTasks || filters.readyOnly"
              size="sm"
              data-ready-only="true"
              :selected="filters.readyOnly"
              @selected-change="emit('toggleReadyOnly')"
            >{{ localized(taskCopy.readyOnly) }}</FilterChip>
          </div>
        </div>

        <!-- Projects: counts follow the task list after live sync -->
        <div class="task-filter-row">
          <span id="project-filter-label" class="task-filter-row__label">{{ t('tasks.filter.project') }}</span>
          <div id="project-filter-group" class="task-filter-row__chips" role="group" aria-labelledby="project-filter-label">
            <FilterChip
              size="sm"
              data-project="all"
              :selected="filters.project === 'all'"
              @selected-change="emit('selectProject', 'all')"
            >{{ t('tasks.filter.allProjects') }}</FilterChip>
            <FilterChip
              v-for="project in projects"
              :key="project.id"
              size="sm"
              :data-project="project.id"
              :selected="filters.project === project.id"
              @selected-change="emit('selectProject', project.id)"
            >{{ project.name }} <span class="task-filter-row__count" :data-project-count="project.id">{{ projectCounts[project.id] ?? 0 }}</span></FilterChip>
          </div>
        </div>

        <!-- Groups: shown whenever the active scope contains Group issues -->
        <div v-if="groupFacets?.length" class="task-filter-row">
          <span id="group-filter-label" class="task-filter-row__label">{{ localized(taskCopy.groupLabel) }}</span>
          <div id="group-filter-group" class="task-filter-row__chips" role="group" :aria-labelledby="'group-filter-label'">
            <FilterChip
              size="sm"
              data-group="all"
              :selected="filters.group === 'all'"
              @selected-change="emit('selectGroup', 'all')"
            >{{ localized(taskCopy.allGroups) }}</FilterChip>
            <FilterChip
              v-for="group in groupFacets"
              :key="group.number"
              size="sm"
              :data-group="String(group.number)"
              :data-group-category="group.category || 'track'"
              :title="`#${group.number} ${group.titleI18n ? localized(group.titleI18n) : group.title}`"
              :selected="filters.group === String(group.number)"
              @selected-change="emit('selectGroup', String(group.number))"
            >
              <span v-if="group.category === 'partner'" class="task-filter-row__partner">{{ localized(taskCopy.groupPartnerChip) }}</span>
              <span v-else-if="group.badge" class="task-filter-row__badge" aria-hidden="true">{{ group.badge }}</span>
              {{ group.shortLabelI18n ? localized(group.shortLabelI18n) : (group.titleI18n ? localized(group.titleI18n) : group.title) }}
              <span class="task-filter-row__count">{{ group.count }}</span>
            </FilterChip>
            <FilterChip
              v-if="(standaloneCount ?? 0) > 0"
              size="sm"
              data-group="standalone"
              :selected="filters.group === 'standalone'"
              @selected-change="emit('selectGroup', 'standalone')"
            >{{ localized(taskCopy.standaloneGroup) }} <span class="task-filter-row__count">{{ standaloneCount }}</span></FilterChip>
          </div>
        </div>

        <!-- Level -->
        <div class="task-filter-row">
          <span id="level-filter-label" class="task-filter-row__label">{{ t('tasks.filter.level') }}</span>
          <div id="level-filter-group" class="task-filter-row__chips" role="group" aria-labelledby="level-filter-label">
            <FilterChip
              size="sm"
              data-level="all"
              :selected="filters.level === 'all'"
              @selected-change="emit('selectLevel', 'all')"
            >{{ t('tasks.filter.allLevels') }}</FilterChip>
            <FilterChip
              v-for="level in levels"
              :key="level"
              size="sm"
              :data-level="String(level)"
              :selected="filters.level === String(level)"
              @selected-change="emit('selectLevel', String(level))"
            >L{{ level }}</FilterChip>
          </div>
        </div>

        <!-- Legacy tag/label filter chip: shown only when opened via an existing ?tag= or ?label= URL -->
        <div v-if="filters.tag !== 'all' || filters.label" class="task-filter-row">
          <span id="tag-filter-label" class="task-filter-row__label">{{ t('tasks.filter.tag') }}</span>
          <div id="tag-filter-group" class="task-filter-row__chips" role="group" aria-labelledby="tag-filter-label">
            <FilterChip
              v-if="filters.tag !== 'all'"
              size="sm"
              selected
              :data-tag="filters.tag"
              @selected-change="emit('selectTag', 'all')"
            >{{ activeTagLabel }} ×</FilterChip>
            <FilterChip
              v-if="filters.label"
              size="sm"
              selected
              :data-clear-label="filters.label"
              @selected-change="emit('clearLabel')"
            >{{ t('tasks.filter.labelPrefix') }} {{ filters.label }} ×</FilterChip>
          </div>
        </div>

        <!-- Result count, view toggle and reset entry -->
        <div class="task-filter-meta">
          <p role="status" aria-live="polite">
            {{ t('tasks.filter.showing') }}
            <strong id="tasks-visible-count">{{ filteredCount }}</strong>
            {{ t('tasks.filter.of') }}
            <span id="tasks-total-count">{{ totalCount }}</span>
            {{ t('tasks.filter.unit') }}
          </p>
          <div class="task-filter-meta__actions">
            <div v-if="hasGroups" class="task-filter-view" role="group" :aria-label="localized(taskCopy.groupLabel)">
              <FilterChip
                size="sm"
                data-view-mode="groups"
                :selected="effectiveView === 'groups'"
                @selected-change="emit('setView', 'groups')"
              >{{ localized(taskCopy.viewGroups) }}</FilterChip>
              <FilterChip
                size="sm"
                data-view-mode="flat"
                :selected="effectiveView === 'flat'"
                @selected-change="emit('setView', 'flat')"
              >{{ localized(taskCopy.viewFlat) }}</FilterChip>
            </div>
            <Button
              v-if="hasFilters"
              id="tasks-reset-filters"
              variant="text"
              size="sm"
              @click="emit('reset')"
            >{{ t('tasks.filter.reset') }}</Button>
          </div>
        </div>
      </PanelBody>
    </Panel>

    <!-- Roadmap note added when a project is selected -->
    <div v-if="activeProject" id="tasks-project-banner" class="task-roadmap">
      <Alert tone="info" :title="`${t('tasks.roadmapBanner.prefix')} ${activeProject.name}`">
        {{ t('tasks.roadmapBanner.hint') }}
        <template #action>
          <Button
            id="tasks-project-banner-link"
            variant="text"
            size="sm"
            :as="NuxtLink"
            :to="`/projects/${activeProject.id}/`"
          >{{ t('tasks.roadmapBanner.cta') }}</Button>
        </template>
      </Alert>
    </div>
  </section>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {NuxtLink} from '#components';
import {Alert, Button, Field, FilterChip, Input, Panel, PanelBody, PanelHeader, Select, Tag, Crosshair, type SelectOption} from 'endfield-ui';
import type {GroupFacet, ProjectFacet, TagFacet, TaskFilterState} from './useTasksPage';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  filters: TaskFilterState;
  statusCounts?: {all: number; available: number; claimed: number; completed: number; review: number};
  years: number[];
  projects: ProjectFacet[];
  levels: number[];
  projectCounts: Record<string, number>;
  groupFacets?: GroupFacet[];
  standaloneCount?: number;
  hasGroups?: boolean;
  hasBlockedTasks?: boolean;
  effectiveView?: 'groups' | 'flat';
  tagFacets: TagFacet[];
  filteredCount: number;
  totalCount: number;
  hasFilters: boolean;
  activeProject: ProjectFacet | null;
}>();

const emit = defineEmits<{
  selectStatus: [status: string];
  selectProject: [id: string];
  selectGroup: [id: string];
  toggleReadyOnly: [];
  setView: [view: 'groups' | 'flat'];
  selectLevel: [level: string];
  selectTag: [id: string];
  clearLabel: [];
  reset: [];
  search: [value: string];
  year: [value: string];
  sort: [value: string];
}>();

const {t, localized} = useI18n();

const activeTagLabel = computed(() => {
  const matched = props.tagFacets.find(tag => tag.id === props.filters.tag);
  return matched ? localized(matched.label) : props.filters.tag;
});

const statusOptions = computed(() => [
  {key: 'all', label: t('tasks.status.all'), count: props.statusCounts?.all ?? props.totalCount},
  {key: 'available', label: t('tasks.status.available'), count: props.statusCounts?.available ?? 0},
  {key: 'claimed', label: t('tasks.status.claimed'), count: props.statusCounts?.claimed ?? 0},
  {key: 'needs-review', label: localized(taskCopy.needsReview), count: props.statusCounts?.review ?? 0},
  {key: 'completed', label: t('tasks.status.completed'), count: props.statusCounts?.completed ?? 0},
]);

const yearOptions = computed<SelectOption[]>(() => [
  {value: 'all', label: t('tasks.filter.allYears')},
  ...props.years.map(year => ({value: String(year), label: String(year)})),
]);

const sortOptions = computed<SelectOption[]>(() => [
  {value: 'newest', label: t('tasks.sort.newest')},
  {value: 'updated', label: t('tasks.sort.updated')},
  {value: 'level-asc', label: t('tasks.sort.levelAsc')},
  {value: 'level-desc', label: t('tasks.sort.levelDesc')},
]);

function onSearchInput(value: string | number | undefined) {
  emit('search', String(value ?? ''));
}

function onYearChange(value: string | string[] | null) {
  emit('year', typeof value === 'string' ? value : 'all');
}

function onSortChange(value: string | string[] | null) {
  emit('sort', typeof value === 'string' ? value : 'newest');
}
</script>

<style scoped lang="scss">
.task-filters {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

/* Search takes the main column; each select takes one column, folding into one column on narrow screens */
.task-filter-search {
  display: grid;
  grid-template-columns: minmax(14rem, 1fr) minmax(9rem, 12rem) minmax(9rem, 12rem);
  gap: 0.75rem;
  align-items: end;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--ef-line);
}

.task-filter-row {
  display: grid;
  grid-template-columns: 7rem minmax(0, 1fr);
  gap: 0.75rem;
  align-items: start;
  padding-block: 0.875rem;
  border-bottom: 1px solid var(--ef-line);
}

.task-filter-row__label {
  padding-top: 0.375rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}

.task-filter-row__chips {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.task-filter-row__chips :deep(.ef-chip) {
  max-width: 100%;
  height: auto;
  white-space: normal;
  text-align: left;
  line-height: 1.35;
  padding-block: 0.25rem;
}

.task-filter-row__count {
  margin-left: 0.25rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink-secondary);
}

.task-filter-row__partner,
.task-filter-row__badge {
  display: inline-block;
  margin-right: 0.375rem;
  padding: 0 0.3125rem;
  background: var(--ef-action);
  color: var(--ef-action-ink, #ffffff);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-micro);
  font-weight: 700;
  line-height: 1.45;
  vertical-align: middle;
}

/* Selected FilterChips invert their surface/ink; inherit inverse ink so counts stay legible in light and dark themes */
.task-filter-row__chips :deep(.ef-chip.is-selected) .task-filter-row__count {
  color: inherit;
  opacity: 0.78;
}

.task-filter-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-top: 0.875rem;

  p {
    margin: 0;
    font-size: var(--ef-text-sm);
    color: var(--ef-ink-secondary);
  }

  strong {
    font-family: var(--ef-font-tech);
    font-variant-numeric: tabular-nums;
    color: var(--ef-ink);
  }
}

.task-filter-meta__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.task-filter-view {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
}

.task-roadmap {
  display: flex;
  flex-direction: column;
}

@media (max-width: 900px) {
  .task-filter-search {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }

  .task-filter-search > :first-child {
    grid-column: 1 / -1;
  }
}

@media (max-width: 620px) {
  .task-filter-search {
    grid-template-columns: minmax(0, 1fr);
  }

  .task-filter-row {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.5rem;
  }

  .task-filter-row__label {
    padding-top: 0;
  }
}
</style>
