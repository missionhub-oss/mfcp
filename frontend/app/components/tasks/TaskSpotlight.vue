<!--
Task spotlight: dedicated first-class navigation shelves for Projects and active Groups above the task board.
Selecting a project narrows the group shelf and task list; selecting a group focuses the board on that track.
Usage:
  <TaskSpotlight :projects="projects" :total-project-count="totalProjectCount" :active-project="filters.project"
    :groups="groupFacets" :active-group="filters.group" :standalone-count="standaloneCount"
    :project-name="projectName" @select-project="selectProject" @select-group="selectGroup" @open-group="openGroupDetail" />
-->
<template>
  <section class="task-spotlight" :aria-label="localized(taskCopy.spotlightAria)">
    <!-- Project shelf: single compact row of clickable project chips -->
    <div id="tasks-project-shelf" class="task-spotlight__row">
      <div class="task-spotlight__head">
        <span class="task-spotlight__label">{{ localized(taskCopy.spotlightProjects) }}</span>
        <NuxtLink
          v-if="selectedProject"
          id="tasks-project-banner-link"
          class="task-spotlight__roadmap"
          :to="`/projects/${selectedProject.id}/`"
        >{{ selectedProject.name }} · {{ t('tasks.roadmapBanner.cta') }} →</NuxtLink>
      </div>

      <div class="task-spotlight__chips" role="group" :aria-label="localized(taskCopy.spotlightProjects)">
        <FilterChip
          size="sm"
          data-project-chip="all"
          :selected="activeProject === 'all'"
          @selected-change="emit('selectProject', 'all')"
        >
          <span>{{ localized(taskCopy.any) }}</span>
          <span class="task-spotlight__chip-count">{{ totalProjectCount }}</span>
        </FilterChip>

        <FilterChip
          v-for="project in projects"
          :key="project.id"
          size="sm"
          :data-project-chip="project.id"
          :selected="activeProject === project.id"
          @selected-change="toggleProject(project.id)"
        >
          <span>{{ project.name }}</span>
          <span class="task-spotlight__chip-count">{{ project.count }}</span>
        </FilterChip>
      </div>
    </div>

    <!-- Group shelf: focused tracks and partner programs -->
    <div v-if="groups.length" id="tasks-group-shelf" class="task-spotlight__groups-block">
      <div class="task-spotlight__head">
        <div class="task-spotlight__head-main">
          <span class="task-spotlight__label">{{ localized(taskCopy.spotlightGroups) }}</span>
          <Tag variant="muted" size="sm" numeric>{{ groups.length }}</Tag>
          <span class="task-spotlight__hint">{{ localized(taskCopy.spotlightGroupHint) }}</span>
        </div>

        <div class="task-spotlight__group-toggles" role="group" :aria-label="localized(taskCopy.spotlightGroups)">
          <FilterChip
            size="sm"
            data-group-chip="all"
            :selected="activeGroup === 'all'"
            @selected-change="emit('selectGroup', 'all')"
          >{{ localized(taskCopy.spotlightAllGroups) }}</FilterChip>

          <FilterChip
            v-if="standaloneCount > 0 || activeGroup === 'standalone'"
            size="sm"
            data-group-chip="standalone"
            :selected="activeGroup === 'standalone'"
            @selected-change="toggleGroup('standalone')"
          >
            <span>{{ localized(taskCopy.standaloneGroup) }}</span>
            <span class="task-spotlight__chip-count">{{ standaloneCount }}</span>
          </FilterChip>
        </div>
      </div>

      <div class="task-spotlight__cards">
        <div
          v-for="group in groups"
          :key="group.number"
          class="spotlight-card"
          :class="{
            'spotlight-card--active': activeGroup === String(group.number),
            'spotlight-card--partner': group.category === 'partner',
          }"
          :data-group-card="group.number"
        >
          <button
            type="button"
            class="spotlight-card__select"
            :aria-pressed="activeGroup === String(group.number)"
            :title="groupTitle(group)"
            @click="toggleGroup(String(group.number))"
          >
            <span class="spotlight-card__top">
              <span class="spotlight-card__meta">
                <span v-if="group.category === 'partner'" class="spotlight-card__badge spotlight-card__badge--partner">
                  {{ localized(taskCopy.groupPartnerBadge) }}
                </span>
                <span v-else-if="group.badge" class="spotlight-card__badge">
                  {{ group.badge }}
                </span>
                <span class="spotlight-card__projects">{{ groupProjectsLabel(group) }}</span>
              </span>
              <span class="spotlight-card__ratio">{{ group.completed }}/{{ group.total }}</span>
            </span>

            <span class="spotlight-card__title">{{ groupShortName(group) }}</span>

            <span class="spotlight-card__bar" aria-hidden="true">
              <span class="spotlight-card__bar-done" :style="{width: `${completedPercent(group)}%`}" />
              <span class="spotlight-card__bar-claimed" :style="{width: `${claimedPercent(group)}%`}" />
            </span>
          </button>

          <div class="spotlight-card__foot">
            <span class="spotlight-card__counts">
              <span v-if="group.ready > 0" class="spotlight-card__ready">
                {{ localized(taskCopy.groupReady) }} {{ group.ready }}
              </span>
              <span v-if="group.claimed > 0" class="spotlight-card__claimed">
                {{ localized(taskCopy.groupClaimed) }} {{ group.claimed }}
              </span>
              <span v-if="group.ready === 0 && group.claimed === 0" class="spotlight-card__muted">
                {{ localized(taskCopy.groupCompleted) }} {{ group.completed }}
              </span>
            </span>

            <button
              type="button"
              class="spotlight-card__brief"
              :data-group-brief="group.number"
              :aria-label="`${groupShortName(group)} · ${localized(taskCopy.groupDetail)}`"
              @click="emit('openGroup', group.number)"
            >{{ localized(taskCopy.spotlightBrief) }} →</button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {FilterChip, Tag} from 'endfield-ui';
import type {GroupFacet, ProjectFacet} from './useTasksPage';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  projects: ProjectFacet[];
  totalProjectCount: number;
  activeProject: string;
  groups: GroupFacet[];
  activeGroup: string;
  standaloneCount: number;
  projectName: (id: string) => string;
}>();

const emit = defineEmits<{
  selectProject: [id: string];
  selectGroup: [id: string];
  openGroup: [number: number];
}>();

const {t, localized} = useI18n();

const selectedProject = computed(() =>
  props.activeProject === 'all'
    ? null
    : props.projects.find(project => project.id === props.activeProject) ?? null,
);

function toggleProject(id: string) {
  emit('selectProject', props.activeProject === id ? 'all' : id);
}

function toggleGroup(id: string) {
  emit('selectGroup', props.activeGroup === id ? 'all' : id);
}

function groupShortName(group: GroupFacet) {
  return localized(group.shortLabelI18n ?? group.titleI18n) || group.title;
}

function groupTitle(group: GroupFacet) {
  return localized(group.titleI18n) || group.title;
}

function groupProjectsLabel(group: GroupFacet) {
  return group.projects.map(id => props.projectName(id)).join(' · ');
}

function completedPercent(group: GroupFacet) {
  return group.total ? Math.min(100, (group.completed / group.total) * 100) : 0;
}

function claimedPercent(group: GroupFacet) {
  if (!group.total) return 0;
  return Math.max(0, Math.min(100 - completedPercent(group), (group.claimed / group.total) * 100));
}
</script>

<style scoped lang="scss">
.task-spotlight {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
  padding: 0.875rem 1rem;
  background: var(--ef-surface-sunken);
  border: 1px solid var(--ef-line);
}

.task-spotlight__row,
.task-spotlight__groups-block {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;
}

.task-spotlight__groups-block {
  padding-top: 0.75rem;
  border-top: 1px solid var(--ef-line);
}

.task-spotlight__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.375rem 0.75rem;
}

.task-spotlight__head-main {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.task-spotlight__label {
  font-size: var(--ef-text-xs);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}

.task-spotlight__hint {
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-tertiary);
}

.task-spotlight__roadmap {
  font-size: var(--ef-text-xs);
  font-weight: 600;
  color: var(--ef-accent-ink);
  text-decoration: underline;
  text-underline-offset: 0.2em;

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: 2px;
  }
}

.task-spotlight__chips,
.task-spotlight__group-toggles {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
}

.task-spotlight__chip-count {
  margin-left: 0.25rem;
  font-family: var(--ef-font-tech);
  font-variant-numeric: tabular-nums;
  opacity: 0.72;
}

.task-spotlight__cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(16.5rem, 1fr));
  gap: 0.625rem;
}

.spotlight-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--ef-surface);
  border: 1px solid var(--ef-line);
  transition: border-color var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard);

  &:hover {
    border-color: var(--ef-line-strong);
    background: var(--ef-surface-raised);
  }
}

.spotlight-card--partner {
  border-left: 3px solid var(--ef-action);
}

.spotlight-card--active {
  border-color: var(--ef-action);
  background: color-mix(in srgb, var(--ef-action) 8%, var(--ef-surface));

  &:hover {
    border-color: var(--ef-action);
    background: color-mix(in srgb, var(--ef-action) 12%, var(--ef-surface));
  }
}

.spotlight-card__select {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  padding: 0.625rem 0.75rem 0.5rem;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: -2px;
  }
}

.spotlight-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.72rem;
  line-height: 1.2;
}

.spotlight-card__meta {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-width: 0;
}

.spotlight-card__badge {
  flex: 0 0 auto;
  font-weight: 700;
  color: var(--ef-accent-ink);
}

.spotlight-card__badge--partner {
  padding: 0.08rem 0.35rem;
  background: color-mix(in srgb, var(--ef-action) 16%, transparent);
  color: var(--ef-accent-ink);
  font-size: 0.68rem;
  letter-spacing: 0.03em;
}

.spotlight-card__projects {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ef-ink-tertiary);
}

.spotlight-card__ratio {
  flex: 0 0 auto;
  font-family: var(--ef-font-tech);
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink-tertiary);
}

.spotlight-card__title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--ef-text-sm);
  font-weight: 600;
  color: var(--ef-ink);
}

.spotlight-card__bar {
  display: flex;
  width: 100%;
  height: 4px;
  margin-top: 0.1rem;
  background: var(--ef-line);
  overflow: hidden;
}

.spotlight-card__bar-done {
  display: block;
  height: 100%;
  background: var(--ef-gain);
  transition: width var(--ef-duration-fast) var(--ef-ease-standard);
}

.spotlight-card__bar-claimed {
  display: block;
  height: 100%;
  background: var(--ef-info);
  transition: width var(--ef-duration-fast) var(--ef-ease-standard);
}

.spotlight-card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.35rem 0.75rem 0.5rem;
  border-top: 1px solid var(--ef-line);
  font-size: 0.72rem;
}

.spotlight-card__counts {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-family: var(--ef-font-tech);
  font-variant-numeric: tabular-nums;
}

.spotlight-card__ready {
  font-weight: 700;
  color: var(--ef-accent-ink);
}

.spotlight-card__claimed {
  font-weight: 600;
  color: var(--ef-info);
}

.spotlight-card__muted {
  color: var(--ef-ink-tertiary);
}

.spotlight-card__brief {
  padding: 0;
  border: 0;
  background: transparent;
  font-size: 0.72rem;
  color: var(--ef-ink-secondary);
  cursor: pointer;

  &:hover {
    color: var(--ef-ink);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: 2px;
  }
}

@media (max-width: 700px) {
  .task-spotlight {
    padding: 0.75rem;
    gap: 0.75rem;
  }

  .task-spotlight__hint {
    display: none;
  }

  .task-spotlight__chips {
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
    padding-bottom: 0.125rem;
  }

  .task-spotlight__cards {
    display: flex;
    overflow-x: auto;
    scroll-snap-type: x proximity;
    scrollbar-width: none;
    padding-bottom: 0.125rem;
  }

  .spotlight-card {
    flex: 0 0 14.75rem;
    scroll-snap-align: start;
  }
}
</style>
