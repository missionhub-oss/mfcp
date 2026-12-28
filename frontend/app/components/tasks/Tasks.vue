<!--
Task plaza 3-zone theatrical Endfield stage:
- Static full-bleed project artwork backdrop (switches cleanly only on Project/Group change, zero scroll flicker)
- Left collapsible sidebar with 3D receding architectural wall + crisp flat text & official logos
- Open center stage window + right focused mission panel (~680px, not stretched full-screen)
- Unified centered Endfield Dialog (#task-detail-dialog) for both #task-N and #group-N with themed section cards
Usage:
  <Tasks :payload="payload" />
-->
<template>
  <div class="tasks-stage-shell">
    <!-- Full-bleed atmospheric backdrop (zero backdrop-filter blur layers, zero pointermove recalc) -->
    <div class="tasks-backdrop" aria-hidden="true">
      <Transition name="backdrop-fade">
        <img
          :key="renderedBackdropKey"
          class="tasks-backdrop__img"
          :src="`${baseURL}assets/backdrops/${renderedBackdropKey}.webp`"
          alt=""
        >
      </Transition>
      <div class="tasks-backdrop__grid" />
      <div class="tasks-backdrop__floor" />
      <div class="tasks-backdrop__scrim" />
    </div>

    <!-- 3-Zone Stage: Left Collapsible 3D Sidebar | Open Center Window | Right Focused Mission Panel -->
    <div class="tasks-stage-grid" :class="{'is-rail-collapsed': railCollapsed}">
      <TaskRail
        :projects="projects"
        :total-overview-count="totalOverviewCount"
        :active-project="filters.project"
        :groups="groupFacets"
        :active-group="filters.group"
        :standalone-count="standaloneCount"
        :beginner-active="filters.level === '1'"
        :mine="filters.mine"
        :my-task-counts="myTaskCounts"
        :signed-in="signedIn"
        :account-user="accountUser"
        :account-profile="accountProfile"
        :profile-href="profileHref"
        :collapsed="railCollapsed"
        @toggle-collapse="railCollapsed = !railCollapsed"
        @select-all="onSelectAll"
        @toggle-beginner="onToggleBeginner"
        @select-project="onSelectProject"
        @select-group="onSelectGroup"
        @select-mine="onSelectMine"
      />

      <!-- Center open stage window: showcases the active project artwork cleanly -->
      <div class="tasks-stage-window" aria-hidden="true">
        <div class="tasks-stage-window__caption">
          <TaskEmblem :project="activeBackdropKey" :size="24" />
          <span class="tasks-stage-window__label">{{ activeBackdropLabel }}</span>
        </div>
      </div>

      <!-- Right Focused Mission Panel -->
      <div class="tasks-workspace">
        <TaskContextHeader
          :projects="projects"
          :total-project-count="totalProjectCount"
          :active-project="activeProject"
          :selected-group="selectedGroup"
          :active-group-key="filters.group"
          :beginner-active="filters.level === '1'"
          :mine="filters.mine"
          :my-task-counts="myTaskCounts"
          :project-name="projectName"
          @select-project="onSelectProject"
          @select-mine="selectMine"
          @open-group="onOpenGroup"
        />

        <!-- Endfield Tabs (native arrow-key accessibility) + minimal collapsible Filter controls -->
        <Tabs variant="wedge" :model-value="filters.status" @update:model-value="onSelectStatus">
          <div class="tasks-workspace__controls">
            <TabList id="status-filter-group" class="tasks-workspace__tabs" :aria-label="t('tasks.filter.status')">
              <Tab
                v-for="option in statusTabs"
                :key="option.value"
                :value="option.value"
                :count="option.count"
                :data-status="option.value"
              >{{ option.label }}</Tab>
            </TabList>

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
          </div>

          <TabPanel v-for="option in statusTabs" :key="option.value" :value="option.value">
            <TaskBoard
              :visible-tasks="visibleTasks"
              :grouped-sections="groupedSections"
              :effective-view="effectiveView"
              :active-group-key="filters.group"
              :selected-task-number="activeTask?.number ?? null"
              :muted-when-completed="filters.status !== 'completed'"
              :rules-points="rulesPoints"
              :filtered-count="filteredTasks.length"
              :page-count="pageCount"
              :current-page="currentPage"
              :pagination-status="paginationStatus"
              :project-name="projectName"
              @open-task="onOpenTask"
              @open-group="onOpenGroup"
              @hover-task="hoveredTaskNumber = $event"
              @reset="showAllTasks"
              @change-page="changePage"
            />
          </TabPanel>
        </Tabs>

        <!-- Bottom Milestone & Action Pill Dock -->
        <TaskMilestoneDock
          :selected-group="selectedGroup"
          :group-tasks="selectedGroupTasks"
          :active-project="activeProject"
          :project-stats="projectStats"
          :stats="payload.stats"
          :signed-in="signedIn"
          :account-profile="accountProfile"
          :profile-href="profileHref"
          :hovered-task="hoveredTask"
          :rules-points="rulesPoints"
          @open-task="onOpenTask"
          @open-group="onOpenGroup"
        />
      </div>
    </div>
  </div>

  <!-- Unified centered full-scrim Endfield Mission Briefing Dialog for both #task-N and #group-N -->
  <Dialog
    id="task-detail-dialog"
    class="task-brief-dialog"
    size="lg"
    :open="isModalOpen"
    :title="modalTitle"
    :close-label="t('tasks.detail.close')"
    :initial-focus="focusModalTitle"
    :final-focus="false"
    @update:open="onModalOpenChange"
  >
    <template #title>
      <span
        v-if="activeTask"
        id="task-detail-title"
        ref="modalTitleEl"
        tabindex="-1"
      >{{ localized(activeTask.titleI18n) }}</span>
      <span
        v-else-if="activeGroup"
        id="task-group-detail-title"
        ref="modalTitleEl"
        tabindex="-1"
      >{{ activeGroupTitle }}</span>
    </template>

    <TaskDetail
      v-if="activeTask"
      :active-task="activeTask"
      :project-name="projectName"
      :as-dialog="false"
      @close="closeDetail"
      @open-task="onOpenTask"
      @open-group="onOpenGroup"
    />

    <TaskGroupDetail
      v-else-if="activeGroup"
      :active-group="activeGroup"
      :subtasks="activeGroupTasks"
      :project-name="projectName"
      :as-dialog="false"
      @close="closeDetail"
      @open-task="onOpenTask"
    />

    <template #footer>
      <Button
        v-if="activeTask"
        id="task-detail-github-link"
        variant="action"
        :href="activeTask.url || `${repositoryUrl}/issues`"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span id="task-detail-github-label">
          {{ activeTask.status === 'available' ? t('tasks.card.claim') : t('tasks.card.openGithub') }}
        </span>
      </Button>
      <Button
        v-else-if="activeGroup"
        variant="action"
        :href="activeGroup.url || `${repositoryUrl}/issues`"
        target="_blank"
        rel="noopener noreferrer"
      >{{ localized(taskCopy.openGroupGithub) }}</Button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import {computed, nextTick, ref, watch} from 'vue';
import {Button, Dialog, Tab, TabList, TabPanel, Tabs} from 'endfield-ui';
import {repositoryUrl} from '~/utils/content';
import type {TasksPayload} from './useTasksPage';
import {useTasksPage} from './useTasksPage';
import {taskCopy} from './tasks-copy';
import TaskRail from './TaskRail.vue';
import TaskEmblem from './TaskEmblem.vue';
import TaskContextHeader from './TaskContextHeader.vue';
import TaskFilters from './TaskFilters.vue';
import TaskBoard from './TaskBoard.vue';
import TaskMilestoneDock from './TaskMilestoneDock.vue';
import TaskDetail from './TaskDetail.vue';
import TaskGroupDetail from './TaskGroupDetail.vue';

const props = defineProps<{payload: TasksPayload}>();

const {t, localized} = useI18n();
const baseURL = useRuntimeConfig().app.baseURL;

const {
  tasks,
  filters,
  levels,
  rulesPoints,
  hasGroups,
  hasBlockedTasks,
  statusCounts,
  years,
  projects,
  projectStats,
  totalOverviewCount,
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
  activeProject,
  selectedGroup,
  selectedGroupTasks,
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
  selectAllChannel,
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

const railCollapsed = ref(false);
const hoveredTaskNumber = ref<number | null>(null);
const modalTitleEl = ref<HTMLElement | null>(null);
const lastOpenedTaskNumber = ref<number | null>(null);
const launchOriginRect = ref<{left: number; top: number; width: number; height: number} | null>(null);

function captureOriginRect(element: Element | null) {
  if (!import.meta.client || !element) return;
  const rect = element.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    launchOriginRect.value = {left: rect.left, top: rect.top, width: rect.width, height: rect.height};
  }
}

/** Play a smooth FLIP expand-and-fade animation from the clicked card/item into the centered briefing modal. */
function animateModalEntrance() {
  if (!import.meta.client) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const dialog = document.getElementById('task-detail-dialog');
  if (!dialog || typeof dialog.animate !== 'function') return;

  const dialogRect = dialog.getBoundingClientRect();
  const origin = launchOriginRect.value;
  let fromTransform = 'translate3d(0, 18px, 0) scale(0.92)';

  if (origin && dialogRect.width > 0 && dialogRect.height > 0) {
    const originCx = origin.left + origin.width / 2;
    const originCy = origin.top + origin.height / 2;
    const dialogCx = dialogRect.left + dialogRect.width / 2;
    const dialogCy = dialogRect.top + dialogRect.height / 2;
    const dx = (originCx - dialogCx) * 0.82;
    const dy = (originCy - dialogCy) * 0.82;
    const scale = Math.min(0.84, Math.max(0.38, origin.width / dialogRect.width));
    fromTransform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
  }

  dialog.getAnimations().forEach(anim => anim.cancel());
  dialog.animate(
    [
      {opacity: 0, transform: fromTransform},
      {opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)'},
    ],
    {
      duration: 340,
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      fill: 'backwards',
    },
  );

  const backdrop = document.querySelector<HTMLElement>('.ef-dialog__backdrop');
  if (backdrop && typeof backdrop.animate === 'function') {
    backdrop.getAnimations().forEach(anim => anim.cancel());
    backdrop.animate(
      [{opacity: 0}, {opacity: 1}],
      {duration: 240, easing: 'ease-out', fill: 'backwards'},
    );
  }

  const content = dialog.querySelector<HTMLElement>('.task-detail__content, .task-group-detail__content');
  if (content && typeof content.animate === 'function') {
    content.getAnimations().forEach(anim => anim.cancel());
    content.animate(
      [
        {opacity: 0, transform: 'translate3d(0, 12px, 0)'},
        {opacity: 1, transform: 'translate3d(0, 0, 0)'},
      ],
      {duration: 280, delay: 70, easing: 'cubic-bezier(0.2, 0, 0, 1)', fill: 'backwards'},
    );
  }
}

const hoveredTask = computed(() => hoveredTaskNumber.value === null
  ? null
  : tasks.value.find(item => item.number === hoveredTaskNumber.value) ?? null);

const BACKDROP_PROJECTS = new Set(['zephyr', 'linux', 'yocto', 'humanize', 'qemu']);

/** Backdrop switches only on explicit Project or Group selection (never on search, sort or pagination). */
const activeBackdropKey = computed(() => {
  if (activeProject.value && BACKDROP_PROJECTS.has(activeProject.value.id)) return activeProject.value.id;
  const groupProj = selectedGroup.value?.projects.find(id => BACKDROP_PROJECTS.has(id));
  if (groupProj) return groupProj;
  return 'zephyr';
});

const renderedBackdropKey = ref(activeBackdropKey.value);
let backdropToken = 0;

watch(activeBackdropKey, nextKey => {
  if (!import.meta.client) {
    renderedBackdropKey.value = nextKey;
    return;
  }
  const token = ++backdropToken;
  const img = new Image();
  img.src = `${baseURL}assets/backdrops/${nextKey}.webp`;
  const commit = () => {
    if (token === backdropToken) renderedBackdropKey.value = nextKey;
  };
  if (typeof img.decode === 'function') {
    img.decode().then(commit, commit);
  } else {
    img.onload = commit;
    img.onerror = commit;
  }
});

const activeBackdropLabel = computed(() => projectName(activeBackdropKey.value));

const isModalOpen = computed(() => Boolean(activeTask.value || activeGroup.value));

const activeGroupTitle = computed(() => {
  if (!activeGroup.value) return '';
  return activeGroup.value.titleI18n ? localized(activeGroup.value.titleI18n) : activeGroup.value.displayTitle;
});

const modalTitle = computed(() => {
  if (activeTask.value) return localized(activeTask.value.titleI18n);
  if (activeGroup.value) return activeGroupTitle.value;
  return '';
});

function focusModalTitle() {
  return modalTitleEl.value;
}

watch(isModalOpen, async (open, prev) => {
  if (!import.meta.client || !open || prev) return;
  await nextTick();
  animateModalEntrance();
});

/** Reset modal scroll container to top whenever navigating between tasks or groups inside the shared Dialog. */
watch([() => activeTask.value?.number, () => activeGroup.value?.number], async ([taskNum, groupNum]) => {
  if (taskNum || groupNum) hoveredTaskNumber.value = null;
  if (!import.meta.client || (!taskNum && !groupNum)) return;
  await nextTick();
  const dialog = document.getElementById('task-detail-dialog');
  const scroller = dialog?.querySelector<HTMLElement>('.ef-dialog__scroll');
  scroller?.scrollTo({top: 0, behavior: 'auto'});
});

function onModalOpenChange(open: boolean) {
  if (open) return;
  const returnTo = lastOpenedTaskNumber.value;
  launchOriginRect.value = null;
  closeDetail();
  if (import.meta.client && returnTo !== null) {
    nextTick(() => {
      document.getElementById(`task-${returnTo}`)?.focus({preventScroll: true});
    });
  }
}

function onOpenTask(number: number) {
  if (import.meta.client && !isModalOpen.value) {
    const source = document.getElementById(`task-${number}`)
      ?? document.querySelector('.task-rail__slab.is-active')
      ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    captureOriginRect(source);
  }
  hoveredTaskNumber.value = null;
  lastOpenedTaskNumber.value = number;
  openTaskDetail(number);
}

function onOpenGroup(number: number) {
  if (import.meta.client && !isModalOpen.value) {
    const source = (document.activeElement instanceof HTMLElement && document.activeElement !== document.body
      ? document.activeElement
      : null)
      ?? document.querySelector(`[data-group-brief="${number}"]`)
      ?? document.querySelector(`[data-group-card="${number}"] .task-rail__slab`)
      ?? document.querySelector('.task-rail__slab.is-active');
    captureOriginRect(source);
  }
  hoveredTaskNumber.value = null;
  openGroupDetail(number);
}

const statusTabs = computed(() => [
  {value: 'available', label: t('tasks.status.available'), count: statusCounts.value.available},
  {value: 'claimed', label: t('tasks.status.claimed'), count: statusCounts.value.claimed},
  {value: 'needs-review', label: localized(taskCopy.needsReview), count: statusCounts.value.review},
  {value: 'completed', label: t('tasks.status.completed'), count: statusCounts.value.completed},
  {value: 'all', label: t('tasks.status.all'), count: statusCounts.value.all},
]);

async function scrollWorkspaceIntoView() {
  hoveredTaskNumber.value = null;
  if (!import.meta.client) return;
  await nextTick();
  const title = document.getElementById('tasks-title');
  if (!title) return;
  const top = title.getBoundingClientRect().top;
  if (top < 64) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: Math.max(0, window.scrollY + top - 88),
      behavior: reduced ? 'auto' : 'smooth',
    });
  }
}

function onSelectStatus(status: string) {
  hoveredTaskNumber.value = null;
  selectStatus(status);
}

function onSelectAll() {
  selectAllChannel();
  selectLevel('all');
  scrollWorkspaceIntoView();
}

function onToggleBeginner() {
  if (filters.group !== 'all') selectGroup('all');
  if (filters.mine !== 'all') selectMine('all');
  toggleBeginner();
  scrollWorkspaceIntoView();
}

function onSelectProject(id: string) {
  selectProject(id);
  scrollWorkspaceIntoView();
}

function onSelectGroup(id: string) {
  selectGroup(id);
  scrollWorkspaceIntoView();
}

function onSelectMine(mine: string) {
  selectMine(mine);
  scrollWorkspaceIntoView();
}
</script>

<style scoped lang="scss">
.tasks-stage-shell {
  position: relative;
  min-height: calc(100dvh - 64px);
  padding: clamp(1.25rem, 2.5vw, 1.75rem) clamp(1rem, 3vw, 2.5rem) clamp(2.5rem, 4vw, 3.5rem);
  --backdrop-opacity: 0.42;
}

:root[data-theme="dark"] .tasks-stage-shell {
  --backdrop-opacity: 0.48;
}

/* Full-bleed static atmospheric backdrop: zero backdrop-filter blur or continuous pointer transforms */
.tasks-backdrop {
  position: fixed;
  inset: 64px 0 0 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  background: var(--ef-surface-sunken);
}

.tasks-backdrop__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 34% center;
  opacity: var(--backdrop-opacity);
}

.tasks-backdrop__grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, color-mix(in srgb, var(--ef-ink) 5%, transparent) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in srgb, var(--ef-ink) 5%, transparent) 1px, transparent 1px);
  background-size: 64px 64px;
  mask-image: linear-gradient(90deg, transparent 5%, black 35%, transparent 75%);
}

/* Static 3D receding architectural floor plane for depth without per-frame repainting */
.tasks-backdrop__floor {
  position: absolute;
  left: -15%;
  right: -15%;
  bottom: -14%;
  height: 50%;
  background-image:
    linear-gradient(to right, color-mix(in srgb, var(--ef-action) 14%, var(--ef-line)) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in srgb, var(--ef-ink) 12%, transparent) 1px, transparent 1px);
  background-size: 72px 44px;
  transform-origin: center bottom;
  transform: perspective(680px) rotateX(68deg);
  opacity: 0.3;
  mask-image: linear-gradient(to top, black 0%, rgb(0 0 0 / 0.4) 55%, transparent 100%);
}

.tasks-backdrop__scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--ef-surface) 84%, transparent) 0%,
    color-mix(in srgb, var(--ef-surface) 28%, transparent) 36%,
    color-mix(in srgb, var(--ef-surface) 76%, transparent) 54%,
    color-mix(in srgb, var(--ef-surface) 94%, transparent) 100%
  );
}

:root[data-theme="dark"] .tasks-backdrop__scrim {
  background: linear-gradient(
    90deg,
    rgb(16 16 16 / 0.86) 0%,
    rgb(16 16 16 / 0.38) 36%,
    rgb(16 16 16 / 0.82) 54%,
    rgb(16 16 16 / 0.95) 100%
  );
}

.backdrop-fade-enter-active,
.backdrop-fade-leave-active {
  transition: opacity 320ms ease;
}

.backdrop-fade-enter-from,
.backdrop-fade-leave-to {
  opacity: 0;
}

/* 3-Zone Stage Grid: Left Collapsible Sidebar | Open Center Window | Right Focused Mission Panel */
.tasks-stage-grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 17.25rem minmax(10rem, 1fr) minmax(36rem, 44.5rem);
  align-items: start;
  gap: 1.5rem;
  width: min(100%, 1480px);
  margin-inline: auto;

  &.is-rail-collapsed {
    grid-template-columns: 3.75rem minmax(14rem, 1fr) minmax(36rem, 46rem);
  }
}

.tasks-stage-window {
  position: sticky;
  top: 5rem;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: calc(100dvh - 8rem);
  padding: 0 0.5rem 1.25rem;
  pointer-events: none;
}

.tasks-stage-window__caption {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  align-self: flex-start;
  padding: 0.48rem 0.85rem;
  border: 1px solid var(--ef-line-strong);
  border-left: 3px solid var(--ef-action);
  border-radius: 2px;
  background: color-mix(in srgb, var(--ef-surface) 95%, transparent);
}

.tasks-stage-window__label {
  font-family: var(--ef-font-tech);
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--ef-ink);
}

.tasks-workspace {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  min-width: 0;
}

.tasks-workspace__controls {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  margin-bottom: 0.85rem;
}

.tasks-workspace__tabs {
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

@media (max-width: 1199px) and (min-width: 960px) {
  .tasks-stage-grid {
    grid-template-columns: 15.5rem minmax(0, 1fr);
  }

  .tasks-stage-grid.is-rail-collapsed {
    grid-template-columns: 3.75rem minmax(0, 1fr);
  }

  .tasks-stage-window {
    display: none;
  }
}

@media (max-width: 959px) {
  .tasks-stage-shell {
    --backdrop-opacity: 0.14;
  }

  .tasks-stage-grid,
  .tasks-stage-grid.is-rail-collapsed {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.9rem;
  }

  .tasks-stage-window {
    display: none;
  }

  .tasks-backdrop__img {
    object-position: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .backdrop-fade-enter-active,
  .backdrop-fade-leave-active {
    transition: none !important;
  }
}
</style>

<style lang="scss">
/* Focused briefing reading width and smooth origin-expand zoom transition on the centered Endfield Dialog */
#task-detail-dialog.ef-dialog {
  width: min(920px, calc(100vw - 1.5rem));
  max-height: 88dvh;
  transform-origin: center center;
}

/* Let WAAPI FLIP handle entrance instead of endfield-ui's vertical translate jump */
#task-detail-dialog.ef-dialog[data-state="open"] {
  translate: 0 0;
  opacity: 1;
}

#task-detail-dialog.ef-dialog[data-state="closed"] {
  opacity: 0;
  transform: scale(0.94);
  transition: opacity 180ms ease-in, transform 180ms cubic-bezier(0.4, 0, 1, 1);
}

#task-detail-dialog #task-detail-title,
#task-detail-dialog #task-group-detail-title {
  outline: none;
}

@media (prefers-reduced-motion: reduce) {
  #task-detail-dialog.ef-dialog[data-state="closed"] {
    transform: none;
    transition: none;
  }
}
</style>
