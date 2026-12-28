<!--
Right-panel Endfield Context Header + Project Browser Tabs (Image 1 style):
- Dramatic right-aligned title with vertical hairline + clean guide / brief links above
- Bold numbered Project Browser Tabs (#tasks-project-shelf) with official project logos & oversized cropped counts;
  selecting a project switches both the right mission list and the full-bleed stage backdrop artwork.
Usage:
  <TaskContextHeader :projects="projects" :total-project-count="totalProjectCount" :active-project="activeProject"
    :selected-group="selectedGroup" :active-group-key="filters.group" :beginner-active="filters.level === '1'"
    :mine="filters.mine" :my-task-counts="myTaskCounts" :project-name="projectName"
    @select-project="selectProject" @select-mine="selectMine" @open-group="openGroupDetail" />
-->
<template>
  <header class="task-context">
    <!-- Top-right dramatic Endfield header (Image 1 signature) -->
    <div class="task-context__top">
      <div class="task-context__utility">
        <NuxtLink id="tasks-guide-overview-link" class="task-context__util-link" to="/projects/">
          <span>? {{ t('projects.title') }}</span>
        </NuxtLink>

        <button
          v-if="selectedGroup"
          type="button"
          class="task-context__util-link task-context__util-link--accent"
          :data-group-brief="selectedGroup.number"
          @click="emit('openGroup', selectedGroup.number)"
        >
          <span>{{ localized(taskCopy.groupDetail) }} →</span>
        </button>

        <NuxtLink
          v-else-if="activeProject"
          id="tasks-project-banner-link"
          class="task-context__util-link task-context__util-link--accent"
          :to="`/projects/${activeProject.id}/`"
        >
          <span>{{ activeProject.name }} · {{ t('tasks.roadmapBanner.cta') }} →</span>
        </NuxtLink>

        <a
          v-else-if="mine === 'all'"
          class="task-context__util-link"
          :href="`${repositoryUrl}/issues/new?template=01-task.yml`"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>+ {{ t('tasks.propose') }}</span>
        </a>
      </div>

      <div class="task-context__headline">
        <h1 id="tasks-title" class="task-context__title" tabindex="-1">{{ headingText }}</h1>
      </div>
    </div>

    <!-- My Tasks sub-modes -->
    <div v-if="mine !== 'all'" class="task-context__proj-tabs" role="group" :aria-label="t('tasks.mine.label')">
      <button
        v-for="option in mineOptions"
        :key="option.value"
        type="button"
        class="task-context__proj-tab"
        :data-mine="option.value"
        :class="{'is-active': mine === option.value}"
        :aria-pressed="mine === option.value"
        @click="emit('selectMine', option.value)"
      >
        <span class="task-context__proj-label">{{ option.label }}</span>
        <span class="task-context__proj-num">{{ option.count }}</span>
        <span v-if="mine === option.value" class="task-context__proj-dot" aria-hidden="true" />
      </button>
    </div>

    <!-- Bold Image-1 Project Browser Tabs (#tasks-project-shelf) with official project logos -->
    <div
      v-else
      id="tasks-project-shelf"
      class="task-context__proj-tabs"
      role="group"
      :aria-label="localized(taskCopy.spotlightProjects)"
    >
      <button
        type="button"
        class="task-context__proj-tab"
        data-project-chip="all"
        :class="{'is-active': !activeProject}"
        :aria-pressed="!activeProject"
        @click="emit('selectProject', 'all')"
      >
        <span class="task-context__proj-label">{{ localized(taskCopy.any) }}</span>
        <span class="task-context__proj-num">{{ totalProjectCount }}</span>
        <span v-if="!activeProject" class="task-context__proj-dot" aria-hidden="true" />
      </button>

      <button
        v-for="project in projects"
        :key="project.id"
        type="button"
        class="task-context__proj-tab"
        :data-project-chip="project.id"
        :class="{'is-active': activeProject?.id === project.id}"
        :aria-pressed="activeProject?.id === project.id"
        @click="toggleProject(project.id)"
      >
        <span class="task-context__proj-label">
          <TaskEmblem
            :project="project.id"
            :size="17"
            :on-dark-surface="activeProject?.id !== project.id && isDarkTheme"
          />
          <span>{{ shortProjectLabel(project) }}</span>
        </span>
        <span class="task-context__proj-num">{{ project.count }}</span>
        <span v-if="activeProject?.id === project.id" class="task-context__proj-dot" aria-hidden="true" />
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue';
import {NuxtLink} from '#components';
import type {TaskGroupItem} from '~~/shared/types';
import {repositoryUrl} from '~/utils/content';
import type {MyTaskCounts, ProjectFacet} from './useTasksPage';
import TaskEmblem from './TaskEmblem.vue';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  projects: ProjectFacet[];
  totalProjectCount: number;
  activeProject: ProjectFacet | null;
  selectedGroup: TaskGroupItem | null;
  activeGroupKey: string;
  beginnerActive: boolean;
  mine: string;
  myTaskCounts: MyTaskCounts;
  projectName: (id: string) => string;
}>();

const emit = defineEmits<{
  selectProject: [id: string];
  selectMine: [mine: string];
  openGroup: [number: number];
}>();

const {t, localized} = useI18n();
const isDarkTheme = ref(false);

const headerKey = computed(() => {
  if (props.selectedGroup) return `group-${props.selectedGroup.number}`;
  if (props.mine !== 'all') return 'mine';
  if (props.activeProject) return `project-${props.activeProject.id}`;
  if (props.activeGroupKey === 'standalone') return 'standalone';
  if (props.beginnerActive) return 'beginner';
  return 'all';
});

const headingText = computed(() => {
  if (props.selectedGroup) {
    return props.selectedGroup.titleI18n ? localized(props.selectedGroup.titleI18n) : props.selectedGroup.displayTitle;
  }
  if (props.mine !== 'all') return localized(taskCopy.railMyTasks);
  if (props.activeProject) return props.activeProject.name;
  if (props.activeGroupKey === 'standalone') return localized(taskCopy.standaloneGroup);
  if (props.beginnerActive) return localized(taskCopy.railStarter);
  return t('tasks.title');
});

const mineOptions = computed(() => [
  {value: 'claimed', label: t('tasks.mine.claimed'), count: props.myTaskCounts.claimed},
  {value: 'completed', label: t('tasks.mine.completed'), count: props.myTaskCounts.completed},
  ...(props.myTaskCounts.mentored ? [
    {value: 'mentored', label: t('tasks.mine.mentored'), count: props.myTaskCounts.mentored},
    {value: 'review', label: localized(taskCopy.myReviews), count: props.myTaskCounts.review},
  ] : []),
]);

function shortProjectLabel(project: ProjectFacet) {
  if (project.id === 'yocto') return 'Yocto';
  return project.name;
}

function toggleProject(id: string) {
  emit('selectProject', props.activeProject?.id === id ? 'all' : id);
}

let themeObserver: MutationObserver | null = null;
function syncTheme() {
  if (!import.meta.client) return;
  isDarkTheme.value = document.documentElement.getAttribute('data-theme') === 'dark';
}

onMounted(() => {
  syncTheme();
  if (typeof MutationObserver !== 'undefined') {
    themeObserver = new MutationObserver(syncTheme);
    themeObserver.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  }
});

onBeforeUnmount(() => {
  themeObserver?.disconnect();
});
</script>

<style scoped lang="scss">
.task-context {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.task-context__top {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.35rem;
  text-align: right;
}

.task-context__utility {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.5rem 1rem;
}

.task-context__util-link {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--ef-ink-secondary);
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: color 140ms ease;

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

.task-context__util-link--accent {
  color: var(--ef-accent-ink);
}

.task-context__headline {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  width: 100%;
}

.task-context__title {
  margin: 0;
  padding-right: 0.85rem;
  border-right: 3px solid var(--ef-action);
  font-size: clamp(1.55rem, 2.5vw, 2rem);
  font-weight: 700;
  line-height: 1.15;
  color: var(--ef-ink);
  outline: none;
}

/* Iconic Image 1 numbered tabs for browsing by Open-Source Project */
.task-context__proj-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.task-context__proj-tab {
  position: relative;
  flex: 1 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.45rem;
  min-width: max-content;
  height: 2.55rem;
  padding: 0 0.65rem;
  border: 1px solid var(--ef-line);
  border-radius: 2px;
  background: var(--ef-surface-sunken);
  color: var(--ef-ink-secondary);
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  transition:
    background-color 150ms cubic-bezier(0.2, 0, 0, 1),
    border-color 150ms cubic-bezier(0.2, 0, 0, 1),
    color 150ms cubic-bezier(0.2, 0, 0, 1),
    transform 150ms cubic-bezier(0.2, 0, 0, 1);

  &:hover:not(.is-active) {
    border-color: var(--ef-line-strong);
    background: var(--ef-surface-raised);
    color: var(--ef-ink);
  }

  &.is-active {
    background: var(--ef-action);
    border-color: var(--ef-action);
    color: var(--ef-on-action);
    font-weight: 700;
    box-shadow: 0 6px 14px color-mix(in srgb, var(--ef-action) 30%, transparent);

    &::before {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(110deg, transparent 15%, rgb(255 255 255 / 0.32) 50%, transparent 85%);
      animation: tab-select-sheen 320ms cubic-bezier(0.2, 0, 0, 1) forwards;
      pointer-events: none;
    }
  }

  &:active {
    transform: translateY(1px);
  }

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: 2px;
  }
}

@keyframes tab-select-sheen {
  from {
    transform: translateX(-110%);
  }
  to {
    transform: translateX(120%);
  }
}

.task-context__proj-label {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-width: 0;
  white-space: nowrap;
}

.task-context__proj-num {
  position: relative;
  z-index: 2;
  flex: 0 0 auto;
  font-family: var(--ef-font-tech);
  font-size: 0.8125rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink-secondary);
}

.task-context__proj-tab.is-active .task-context__proj-num {
  color: var(--ef-on-action);
  opacity: 0.85;
}

.task-context__proj-dot {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 6px;
  height: 6px;
  background: var(--ef-on-action);
  transform: rotate(45deg);
}

@media (max-width: 959px) {
  .task-context__top {
    align-items: flex-start;
    text-align: left;
  }

  .task-context__utility,
  .task-context__headline {
    justify-content: flex-start;
  }

  .task-context__title {
    padding-right: 0;
    padding-left: 0.75rem;
    border-right: 0;
    border-left: 3px solid var(--ef-action);
  }
}

@media (max-width: 639px) {
  .task-context__proj-tabs {
    display: flex;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .task-context__proj-tab {
    flex: 0 0 auto;
    min-width: 6.4rem;
  }
}

.context-swap-enter-active,
.context-swap-leave-active {
  transition: opacity 150ms cubic-bezier(0.2, 0, 0, 1), transform 150ms cubic-bezier(0.2, 0, 0, 1);
}

.context-swap-enter-from {
  opacity: 0;
  transform: translateX(6px);
}

.context-swap-leave-to {
  opacity: 0;
  transform: translateX(-4px);
}

@media (prefers-reduced-motion: reduce) {
  .context-swap-enter-active,
  .context-swap-leave-active,
  .task-context__proj-tab {
    transition: none !important;
  }

  .context-swap-enter-from,
  .context-swap-leave-to {
    transform: none;
  }
}
</style>
