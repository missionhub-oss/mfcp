<!--
Minimal collapsible task controls: compact inline search + single "Filter" toggle that smoothly slides open
level, year, sort and switches on demand. Keeps #task-year-filter, #tasks-visible-count and .ef-filter-bar__item
in the DOM for URL/calendar checks without cluttering the default view.
Usage:
  <TaskFilters :filters="filters" :items="activeItems" :years="years" :levels="levels"
    :filtered-count="filteredTasks.length" @search="setSearch" @select-level="selectLevel"
    @year="setYear" @sort="setSort" @ready-only="setReadyOnly" @set-view="setView"
    @remove="removeItem" @clear="resetFilters" />
-->
<template>
  <section class="task-controls" :aria-label="localized(taskCopy.filtersAria)">
    <div class="task-controls__row">
      <div class="task-controls__search" :class="{'is-expanded': searchFocused || Boolean(filters.q)}">
        <Crosshair :size="15" class="task-controls__search-icon" aria-hidden="true" />
        <input
          id="task-search"
          type="search"
          autocomplete="off"
          class="task-controls__input"
          :value="filters.q"
          :placeholder="t('tasks.filter.search')"
          :aria-label="t('tasks.filter.search')"
          @focus="searchFocused = true"
          @blur="searchFocused = false"
          @input="emit('search', ($event.target as HTMLInputElement).value)"
        >
      </div>

      <button
        type="button"
        class="task-controls__toggle"
        :class="{'is-open': panelOpen, 'has-active': extraFilterCount > 0}"
        :aria-expanded="panelOpen"
        @click="panelOpen = !panelOpen"
      >
        <span>{{ localized(taskCopy.filterToggle) }}</span>
        <span v-if="extraFilterCount > 0" class="task-controls__badge">{{ extraFilterCount }}</span>
        <ChevronDown :size="14" class="task-controls__chev" />
      </button>

      <span class="task-controls__count" role="status" aria-live="polite">
        <strong id="tasks-visible-count">{{ filteredCount }}</strong>
        <span>{{ t('tasks.filter.unit') }}</span>
      </span>
    </div>

    <!-- Smoothly sliding collapsible drawer panel (v-show keeps #task-year-filter mounted for calendar/URL sync) -->
    <div class="task-controls__collapse" :class="{'is-open': panelOpen}">
      <div class="task-controls__collapse-inner">
        <div v-show="panelOpen" class="task-controls__panel">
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
          <Select
            id="task-sort"
            variant="outline"
            :inline-label="localized(taskCopy.filterSort)"
            :items="sortOptions"
            :model-value="filters.sort"
            @update:model-value="emit('sort', single($event, 'newest'))"
          />
          <div class="task-controls__switches">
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
          </div>
        </div>
      </div>
    </div>

    <!-- Removable active condition chips (only visible when extra filters are active) -->
    <div v-if="items.length" class="task-controls__chips">
      <button
        v-for="item in items"
        :key="item.key"
        type="button"
        class="ef-filter-bar__item task-controls__chip"
        :data-key="item.key"
        :aria-label="`${localized(taskCopy.remove)} ${item.label}`"
        @click="emit('remove', item.key)"
      >
        <span v-if="item.group" class="task-controls__chip-group">{{ item.group }}</span>
        <span>{{ item.label }}</span>
        <Close :size="12" />
      </button>

      <button type="button" class="task-controls__clear" @click="emit('clear')">
        {{ localized(taskCopy.clearAll) }}
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import {computed, ref} from 'vue';
import {ChevronDown, Close, Crosshair, Select, Switch, type FilterBarItem, type SelectOption} from 'endfield-ui';
import type {TaskFilterState} from './useTasksPage';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  filters: TaskFilterState;
  items: FilterBarItem[];
  years: number[];
  levels: number[];
  hasGroups?: boolean;
  hasBlockedTasks?: boolean;
  effectiveView?: 'groups' | 'flat';
  filteredCount: number;
}>();

const emit = defineEmits<{
  search: [value: string];
  selectLevel: [level: string];
  year: [value: string];
  sort: [value: string];
  readyOnly: [value: boolean];
  setView: [view: 'groups' | 'flat'];
  remove: [key: string];
  clear: [];
}>();

const {t, localized} = useI18n();
const panelOpen = ref(false);
const searchFocused = ref(false);

const anyOption = computed<SelectOption>(() => ({value: 'all', label: localized(taskCopy.any)}));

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

const extraFilterCount = computed(() => {
  let count = 0;
  if (props.filters.level !== 'all') count++;
  if (props.filters.sort !== 'newest') count++;
  if (props.filters.readyOnly) count++;
  return count;
});

function single(value: string | string[] | null, fallback: string) {
  return typeof value === 'string' ? value : fallback;
}
</script>

<style scoped lang="scss">
.task-controls {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.task-controls__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem;
}

.task-controls__search {
  position: relative;
  display: flex;
  align-items: center;
  width: 14rem;
  max-width: 100%;
  transition: width 200ms cubic-bezier(0.2, 0, 0, 1);

  &.is-expanded {
    width: 21rem;
  }
}

.task-controls__search-icon {
  position: absolute;
  left: 0.7rem;
  color: var(--ef-ink-tertiary);
  pointer-events: none;
}

.task-controls__input {
  width: 100%;
  height: 2.25rem;
  padding: 0 0.75rem 0 2.1rem;
  border: 1px solid var(--ef-line);
  border-radius: var(--ef-radius-xs);
  background: var(--ef-surface);
  color: var(--ef-ink);
  font: inherit;
  font-size: 0.875rem;
  transition: border-color 140ms ease, background-color 140ms ease;

  &::placeholder {
    color: var(--ef-ink-tertiary);
  }

  &:focus {
    outline: none;
    border-color: var(--ef-action);
    background: var(--ef-surface-raised);
  }
}

.task-controls__toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  height: 2.25rem;
  padding: 0 0.8rem;
  border: 1px solid var(--ef-line);
  border-radius: var(--ef-radius-xs);
  background: var(--ef-surface);
  color: var(--ef-ink-secondary);
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 140ms ease, background-color 140ms ease, color 140ms ease;

  &:hover,
  &.is-open {
    border-color: var(--ef-line-strong);
    background: var(--ef-surface-raised);
    color: var(--ef-ink);
  }

  &.has-active {
    border-color: var(--ef-action);
    color: var(--ef-ink);
  }

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: 2px;
  }
}

.task-controls__chev {
  transition: transform 180ms cubic-bezier(0.2, 0, 0, 1);
}

.task-controls__toggle.is-open .task-controls__chev {
  transform: rotate(180deg);
}

.task-controls__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.15rem;
  height: 1.15rem;
  padding: 0 0.3rem;
  background: var(--ef-action);
  color: var(--ef-on-action);
  font-family: var(--ef-font-tech);
  font-size: 0.75rem;
  font-weight: 700;
}

.task-controls__count {
  margin-left: auto;
  display: inline-flex;
  align-items: baseline;
  gap: 0.25rem;
  font-size: 0.8125rem;
  color: var(--ef-ink-secondary);

  strong {
    font-family: var(--ef-font-tech);
    font-size: 0.9375rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--ef-ink);
  }
}

.task-controls__collapse {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 200ms cubic-bezier(0.2, 0, 0, 1);

  &.is-open {
    grid-template-rows: 1fr;
  }
}

.task-controls__collapse-inner {
  overflow: hidden;
}

.task-controls__panel {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem 0.75rem;
  padding: 0.85rem 1rem;
  border: 1px solid var(--ef-line);
  border-radius: var(--ef-radius-xs);
  background: var(--ef-surface-sunken);
}

.task-controls__switches {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  margin-left: auto;
}

.task-controls__chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
}

.task-controls__chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.6rem;
  border: 1px solid var(--ef-line-strong);
  border-radius: var(--ef-radius-xs);
  background: var(--ef-surface-raised);
  color: var(--ef-ink);
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 140ms ease, background-color 140ms ease;

  &:hover {
    border-color: var(--ef-action);
    background: var(--ef-surface);
  }
}

.task-controls__chip-group {
  color: var(--ef-ink-secondary);
}

.task-controls__clear {
  padding: 0.25rem 0.45rem;
  border: 0;
  background: transparent;
  color: var(--ef-accent-ink);
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

@media (max-width: 639px) {
  .task-controls__search,
  .task-controls__search.is-expanded {
    flex: 1 1 auto;
    width: auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .task-controls__search,
  .task-controls__chev,
  .task-controls__collapse {
    transition: none !important;
  }
}
</style>
