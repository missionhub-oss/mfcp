<!--
Collapsible Endfield left sidebar with 3D architectural depth backing:
- 3D receding perspective wall sits behind the rail on a dedicated decorative layer so all text & logos stay razor-sharp.
- Zero backdrop-filter blur layers (prevents scroll flicker over the fixed backdrop).
- Accordion sections expand/collapse smoothly with `inert` on closed bodies; active project auto-expands Projects.
- Active slab pops forward cleanly with a protruding brand-red left tab and zero edge clipping.
Usage:
  <TaskRail :projects="projects" :total-overview-count="totalOverviewCount" :active-project="filters.project"
    :groups="groupFacets" :active-group="filters.group" :standalone-count="standaloneCount"
    :beginner-active="filters.level === '1'" :mine="filters.mine" :my-task-counts="myTaskCounts"
    :signed-in="signedIn" :account-user="accountUser" :account-profile="accountProfile"
    :profile-href="profileHref" :collapsed="railCollapsed"
    @toggle-collapse="railCollapsed = !railCollapsed" @select-all="onSelectAll"
    @toggle-beginner="onToggleBeginner" @select-project="onSelectProject"
    @select-group="onSelectGroup" @select-mine="onSelectMine" />
-->
<template>
  <!-- Mobile channel bar (< 960px) -->
  <div class="task-rail-mobile">
    <button
      type="button"
      class="task-rail-mobile__trigger"
      :aria-expanded="drawerOpen"
      @click="drawerOpen = true"
    >
      <span class="task-rail-mobile__trigger-meta">
        <span class="task-rail-mobile__eyebrow">// {{ localized(taskCopy.railSwitchChannel) }}</span>
        <strong class="task-rail-mobile__current">{{ activeChannelLabel }}</strong>
      </span>
      <ChevronDown :size="16" class="task-rail-mobile__chevron" />
    </button>

    <Drawer
      side="bottom"
      accent
      :open="drawerOpen"
      :title="localized(taskCopy.railDrawerTitle)"
      :close-label="localized(taskCopy.closeFilters)"
      @update:open="drawerOpen = $event"
    >
      <div class="task-rail__drawer-list">
        <button
          type="button"
          class="task-rail__slab"
          :class="{'is-active': primaryActiveKey === 'all'}"
          :aria-pressed="primaryActiveKey === 'all'"
          @click="pickMobile(() => emit('selectAll'))"
        >
          <span class="task-rail__slab-main">
            <TriangleRight v-if="primaryActiveKey === 'all'" :size="11" class="task-rail__arrow" />
            <span class="task-rail__slab-title">{{ localized(taskCopy.railAllTasks) }}</span>
          </span>
          <span class="task-rail__num">{{ totalOverviewCount }}</span>
        </button>

        <button
          type="button"
          class="task-rail__slab"
          :class="{'is-active': primaryActiveKey === 'beginner'}"
          :aria-pressed="beginnerActive"
          @click="pickMobile(() => emit('toggleBeginner'))"
        >
          <span class="task-rail__slab-main">
            <TriangleRight v-if="primaryActiveKey === 'beginner'" :size="11" class="task-rail__arrow" />
            <span class="task-rail__slab-title">{{ localized(taskCopy.railStarter) }}</span>
          </span>
          <span class="task-rail__num">L1</span>
        </button>

        <button
          v-if="signedIn"
          type="button"
          class="task-rail__slab"
          :class="{'is-active': primaryActiveKey === 'mine'}"
          :aria-pressed="primaryActiveKey === 'mine'"
          @click="pickMobile(() => toggleMine())"
        >
          <span class="task-rail__slab-main">
            <TriangleRight v-if="primaryActiveKey === 'mine'" :size="11" class="task-rail__arrow" />
            <span class="task-rail__slab-title">{{ localized(taskCopy.railMyTasks) }}</span>
          </span>
          <span class="task-rail__num">{{ myActiveTotal }}</span>
        </button>

        <div v-for="group in groups" :key="`mg-${group.number}`" class="task-rail__slab-wrap">
          <button
            type="button"
            class="task-rail__slab task-rail__slab--track"
            :class="{'is-active': primaryActiveKey === `group:${group.number}`}"
            :aria-pressed="activeGroup === String(group.number)"
            @click="pickMobile(() => toggleGroup(String(group.number)))"
          >
            <span class="task-rail__slab-main">
              <TriangleRight v-if="primaryActiveKey === `group:${group.number}`" :size="11" class="task-rail__arrow" />
              <TaskEmblem
                :partner="groupPartnerKey(group)"
                :project="group.projects[0]"
                :size="18"
                :on-dark-surface="primaryActiveKey !== `group:${group.number}` && isDarkTheme"
              />
              <span class="task-rail__slab-title">{{ groupShortName(group) }}</span>
              <span v-if="isGroupCompleted(group)" class="task-rail__done-badge"><Check :size="12" /></span>
            </span>
            <span v-if="group.ready > 0" class="task-rail__num task-rail__num--ready">{{ group.ready }}</span>
            <span v-if="group.ready > 0" class="task-rail__corner-dot" aria-hidden="true" />
            <span class="task-rail__mini-bar" aria-hidden="true">
              <span class="task-rail__mini-done" :style="{width: `${completedPercent(group)}%`}" />
              <span class="task-rail__mini-claimed" :style="{width: `${claimedPercent(group)}%`}" />
            </span>
          </button>
        </div>

        <button
          v-if="standaloneCount > 0 || activeGroup === 'standalone'"
          type="button"
          class="task-rail__slab"
          :class="{'is-active': primaryActiveKey === 'group:standalone'}"
          :aria-pressed="activeGroup === 'standalone'"
          @click="pickMobile(() => toggleGroup('standalone'))"
        >
          <span class="task-rail__slab-main">
            <TriangleRight v-if="primaryActiveKey === 'group:standalone'" :size="11" class="task-rail__arrow" />
            <span class="task-rail__slab-title">{{ localized(taskCopy.standaloneGroup) }}</span>
          </span>
          <span class="task-rail__num">{{ standaloneCount }}</span>
        </button>
      </div>
    </Drawer>
  </div>

  <!-- Desktop sticky collapsible 3D inward-receding corridor wall (>= 960px, inspired by DojoStage) -->
  <nav
    class="task-rail"
    :class="{'is-collapsed': collapsed}"
    :aria-label="localized(taskCopy.railAria)"
  >
    <!-- Collapsed icon-only flat rail mode -->
    <template v-if="collapsed">
      <div class="task-rail__head">
        <button
          type="button"
          class="task-rail__collapse-btn"
          :title="localized(taskCopy.expandGroup)"
          :aria-label="localized(taskCopy.expandGroup)"
          :aria-expanded="false"
          @click="emit('toggleCollapse')"
        >
          <ChevronRight :size="15" />
        </button>
      </div>

      <div class="task-rail__mini-list">
        <button
          type="button"
          class="task-rail__mini-btn"
          :class="{'is-active': primaryActiveKey === 'all'}"
          :aria-pressed="primaryActiveKey === 'all'"
          :title="localized(taskCopy.railAllTasks)"
          @click="emit('selectAll')"
        >ALL</button>
        <button
          type="button"
          class="task-rail__mini-btn"
          data-beginner
          :class="{'is-active': primaryActiveKey === 'beginner'}"
          :aria-pressed="beginnerActive"
          :title="localized(taskCopy.railStarter)"
          @click="emit('toggleBeginner')"
        >L1</button>
        <button
          v-for="project in projects"
          :key="`mini-p-${project.id}`"
          type="button"
          class="task-rail__mini-btn"
          :class="{'is-active': activeProject === project.id}"
          :aria-pressed="activeProject === project.id"
          :title="project.name"
          @click="toggleProject(project.id)"
        >
          <TaskEmblem :project="project.id" :size="20" :on-dark-surface="activeProject !== project.id && isDarkTheme" />
        </button>
      </div>
    </template>

    <!-- Expanded floating sidebar slabs with subtle 5deg inward perspective (no backing board) -->
    <div v-else class="task-rail__plane">
      <!-- Minimal floating header directly over stage background -->
      <div class="task-rail__head">
        <span class="task-rail__brand">// {{ t('tasks.title') }}</span>
        <button
          type="button"
          class="task-rail__collapse-btn"
          :title="localized(taskCopy.collapseGroup)"
          :aria-label="localized(taskCopy.collapseGroup)"
          :aria-expanded="true"
          @click="emit('toggleCollapse')"
        >
          <ChevronLeft :size="15" />
        </button>
      </div>

      <!-- Wall-mounted accordion navigation slabs -->
      <div class="task-rail__scroll">
        <!-- Accordion Section 1: Overview -->
        <section class="task-rail__section">
          <button
            type="button"
            class="task-rail__sec-head"
            :aria-expanded="sections.overview"
            @click="sections.overview = !sections.overview"
          >
            <span>{{ localized(taskCopy.railOverview) }}</span>
            <ChevronDown :size="13" class="task-rail__sec-chev" :class="{'is-closed': !sections.overview}" />
          </button>

          <div class="task-rail__sec-body" :class="{'is-open': sections.overview}" :inert="!sections.overview">
            <div class="task-rail__sec-inner">
              <button
                type="button"
                class="task-rail__slab"
                :class="{'is-active': primaryActiveKey === 'all'}"
                :aria-pressed="primaryActiveKey === 'all'"
                @click="emit('selectAll')"
              >
                <span class="task-rail__slab-main">
                  <TriangleRight v-if="primaryActiveKey === 'all'" :size="11" class="task-rail__arrow" />
                  <span class="task-rail__slab-title">{{ localized(taskCopy.railAllTasks) }}</span>
                </span>
                <span class="task-rail__num">{{ totalOverviewCount }}</span>
              </button>

              <button
                type="button"
                class="task-rail__slab"
                data-beginner
                :class="{'is-active': primaryActiveKey === 'beginner'}"
                :aria-pressed="beginnerActive"
                @click="emit('toggleBeginner')"
              >
                <span class="task-rail__slab-main">
                  <TriangleRight v-if="primaryActiveKey === 'beginner'" :size="11" class="task-rail__arrow" />
                  <span class="task-rail__slab-title">{{ localized(taskCopy.railStarter) }}</span>
                </span>
                <span class="task-rail__num">L1</span>
              </button>

              <button
                v-if="signedIn"
                type="button"
                class="task-rail__slab"
                :class="{'is-active': primaryActiveKey === 'mine'}"
                :aria-pressed="primaryActiveKey === 'mine'"
                @click="toggleMine"
              >
                <span class="task-rail__slab-main">
                  <TriangleRight v-if="primaryActiveKey === 'mine'" :size="11" class="task-rail__arrow" />
                  <span class="task-rail__slab-title">{{ localized(taskCopy.railMyTasks) }}</span>
                </span>
                <span class="task-rail__num">{{ myActiveTotal }}</span>
              </button>
            </div>
          </div>
        </section>

        <!-- Accordion Section 2: Tracks & Groups -->
        <section v-if="groups.length" id="tasks-group-shelf" class="task-rail__section">
          <button
            type="button"
            class="task-rail__sec-head"
            :aria-expanded="sections.groups"
            @click="sections.groups = !sections.groups"
          >
            <span>{{ localized(taskCopy.spotlightGroups) }} ({{ groups.length }})</span>
            <ChevronDown :size="13" class="task-rail__sec-chev" :class="{'is-closed': !sections.groups}" />
          </button>

          <div class="task-rail__sec-body" :class="{'is-open': sections.groups}" :inert="!sections.groups">
            <div class="task-rail__sec-inner">
              <div
                v-for="group in groups"
                :key="group.number"
                class="task-rail__slab-wrap"
                :data-group-card="group.number"
              >
                <button
                  type="button"
                  class="task-rail__slab task-rail__slab--track spotlight-card__select"
                  :class="{'is-active': primaryActiveKey === `group:${group.number}`}"
                  :aria-pressed="activeGroup === String(group.number)"
                  :title="groupTitle(group)"
                  @click="toggleGroup(String(group.number))"
                >
                  <span class="task-rail__slab-main">
                    <TriangleRight v-if="primaryActiveKey === `group:${group.number}`" :size="11" class="task-rail__arrow" />
                    <TaskEmblem
                      :partner="groupPartnerKey(group)"
                      :project="group.projects[0]"
                      :size="18"
                    />
                    <span class="task-rail__slab-title">{{ groupShortName(group) }}</span>
                    <span v-if="isGroupCompleted(group)" class="task-rail__done-badge" :title="localized(taskCopy.groupCompleted)">
                      <Check :size="12" />
                    </span>
                  </span>

                  <span v-if="group.ready > 0" class="task-rail__num task-rail__num--ready">{{ group.ready }}</span>
                  <span v-if="group.ready > 0" class="task-rail__corner-dot" aria-hidden="true" />

                  <span class="task-rail__mini-bar" aria-hidden="true">
                    <span class="task-rail__mini-done" :style="{width: `${completedPercent(group)}%`}" />
                    <span class="task-rail__mini-claimed" :style="{width: `${claimedPercent(group)}%`}" />
                  </span>
                </button>
              </div>

              <button
                v-if="standaloneCount > 0 || activeGroup === 'standalone'"
                type="button"
                class="task-rail__slab"
                data-group-chip="standalone"
                :class="{'is-active': primaryActiveKey === 'group:standalone'}"
                :aria-pressed="activeGroup === 'standalone'"
                @click="toggleGroup('standalone')"
              >
                <span class="task-rail__slab-main">
                  <TriangleRight v-if="primaryActiveKey === 'group:standalone'" :size="11" class="task-rail__arrow" />
                  <span class="task-rail__slab-title">{{ localized(taskCopy.standaloneGroup) }}</span>
                </span>
                <span class="task-rail__num">{{ standaloneCount }}</span>
              </button>
            </div>
          </div>
        </section>

        <!-- Accordion Section 3: Open-Source Projects (auto-expands when a project is active) -->
        <section class="task-rail__section">
          <button
            type="button"
            class="task-rail__sec-head"
            :aria-expanded="sections.projects"
            @click="sections.projects = !sections.projects"
          >
            <span>{{ localized(taskCopy.spotlightProjects) }} ({{ projects.length }})</span>
            <ChevronDown :size="13" class="task-rail__sec-chev" :class="{'is-closed': !sections.projects}" />
          </button>

          <div class="task-rail__sec-body" :class="{'is-open': sections.projects}" :inert="!sections.projects">
            <div class="task-rail__sec-inner">
              <button
                v-for="project in projects"
                :key="`sp-${project.id}`"
                type="button"
                class="task-rail__slab"
                :class="{'is-active': primaryActiveKey === `project:${project.id}`}"
                :aria-pressed="activeProject === project.id"
                @click="toggleProject(project.id)"
              >
                <span class="task-rail__slab-main">
                  <TriangleRight v-if="primaryActiveKey === `project:${project.id}`" :size="11" class="task-rail__arrow" />
                  <TaskEmblem
                    :project="project.id"
                    :size="18"
                    :on-dark-surface="primaryActiveKey !== `project:${project.id}` && isDarkTheme"
                  />
                  <span class="task-rail__slab-title">{{ project.name }}</span>
                </span>
                <span class="task-rail__num">{{ project.count }}</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      <!-- Minimal floating UID / progress footer directly over stage background -->
      <div id="tasks-account-banner" class="task-rail__footer">
        <NuxtLink
          v-if="signedIn && accountUser"
          id="tasks-open-profile"
          class="task-rail__uid"
          :to="profileHref"
          :title="t('tasks.accountBanner.profile')"
        >
          <Avatar :name="accountUser.login || 'GitHub'" :src="accountUser.avatar_url" size="sm" alt="" />
          <span class="task-rail__uid-text">@{{ accountUser.login }}</span>
          <span v-if="accountProfile" class="task-rail__uid-lvl">L{{ accountProfile.level }}</span>
        </NuxtLink>

        <button v-else type="button" class="task-rail__uid" @click="openDialog">
          <span class="task-rail__uid-text">{{ localized(taskCopy.railMyProgress) }}</span>
          <ArrowCorner :size="13" />
        </button>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch} from 'vue';
import {ArrowCorner, Avatar, Check, ChevronDown, ChevronLeft, ChevronRight, Drawer, TriangleRight} from 'endfield-ui';
import type {Participant} from '~~/shared/types';
import {useAccount} from '~/composables/useAccount';
import type {GroupFacet, MyTaskCounts, ProjectFacet} from './useTasksPage';
import TaskEmblem from './TaskEmblem.vue';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  projects: ProjectFacet[];
  totalOverviewCount: number;
  activeProject: string;
  groups: GroupFacet[];
  activeGroup: string;
  standaloneCount: number;
  beginnerActive: boolean;
  mine: string;
  myTaskCounts: MyTaskCounts;
  signedIn: boolean;
  accountUser: Record<string, any> | null;
  accountProfile: Participant | null;
  profileHref: string;
  collapsed?: boolean;
}>();

const emit = defineEmits<{
  toggleCollapse: [];
  selectAll: [];
  toggleBeginner: [];
  selectProject: [id: string];
  selectGroup: [id: string];
  selectMine: [mine: string];
}>();

const {t, localized} = useI18n();
const {openDialog} = useAccount();

const drawerOpen = ref(false);
const sections = reactive({
  overview: true,
  groups: true,
  projects: props.activeProject !== 'all',
});
const isDarkTheme = ref(false);

const primaryActiveKey = computed(() => {
  if (props.mine !== 'all' && props.signedIn) return 'mine';
  if (props.activeGroup !== 'all') return `group:${props.activeGroup}`;
  if (props.beginnerActive) return 'beginner';
  if (props.activeProject !== 'all') return `project:${props.activeProject}`;
  return 'all';
});

watch(() => props.activeProject, project => {
  if (project !== 'all') sections.projects = true;
});

const activeChannelLabel = computed(() => {
  if (props.mine !== 'all' && props.signedIn) return localized(taskCopy.railMyTasks);
  if (props.activeGroup === 'standalone') return localized(taskCopy.standaloneGroup);
  if (props.activeGroup !== 'all') {
    const group = props.groups.find(item => String(item.number) === props.activeGroup);
    if (group) return groupShortName(group);
  }
  if (props.beginnerActive) return localized(taskCopy.railStarter);
  if (props.activeProject !== 'all') {
    const proj = props.projects.find(item => item.id === props.activeProject);
    if (proj) return proj.name;
  }
  return localized(taskCopy.railAllTasks);
});

const myActiveTotal = computed(() => props.myTaskCounts.claimed + props.myTaskCounts.completed + props.myTaskCounts.review);

function isGroupCompleted(group: GroupFacet) {
  return group.total > 0 && group.completed === group.total;
}

function groupShortName(group: GroupFacet) {
  return localized(group.shortLabelI18n ?? group.titleI18n) || group.title;
}

function groupTitle(group: GroupFacet) {
  return localized(group.titleI18n) || group.title;
}

function groupPartnerKey(group: GroupFacet): string {
  const name = `${group.title} ${group.shortLabelI18n?.zh ?? ''} ${group.shortLabelI18n?.en ?? ''}`.toLowerCase();
  if (name.includes('hust') || name.includes('华科')) return 'hust';
  if (name.includes('spacemit')) return 'spacemit';
  return '';
}

function completedPercent(group: GroupFacet) {
  return group.total ? Math.min(100, (group.completed / group.total) * 100) : 0;
}

function claimedPercent(group: GroupFacet) {
  if (!group.total) return 0;
  return Math.max(0, Math.min(100 - completedPercent(group), (group.claimed / group.total) * 100));
}

function toggleProject(id: string) {
  emit('selectProject', props.activeProject === id ? 'all' : id);
}

function toggleGroup(id: string) {
  emit('selectGroup', props.activeGroup === id ? 'all' : id);
}

function toggleMine() {
  emit('selectMine', props.mine === 'all' ? 'claimed' : 'all');
}

function pickMobile(action: () => void) {
  drawerOpen.value = false;
  nextTick(action);
}

let themeObserver: MutationObserver | null = null;
function syncThemeFlag() {
  if (!import.meta.client) return;
  isDarkTheme.value = document.documentElement.getAttribute('data-theme') === 'dark';
}

onMounted(() => {
  syncThemeFlag();
  if (typeof MutationObserver !== 'undefined') {
    themeObserver = new MutationObserver(syncThemeFlag);
    themeObserver.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  }
});

onBeforeUnmount(() => {
  themeObserver?.disconnect();
});
</script>

<style scoped lang="scss">
.task-rail-mobile {
  display: none;
}

.task-rail {
  position: sticky;
  top: 4.75rem;
  display: flex;
  flex-direction: column;
  max-height: calc(100dvh - 5.75rem);
  overscroll-behavior: contain;
}

.task-rail.is-collapsed {
  gap: 0.65rem;
}

/* Borderless floating sidebar directly over the stage backdrop */
.task-rail__plane {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  max-height: calc(100dvh - 5.75rem);
  min-height: 0;
  background: transparent;
  border: 0;
  box-shadow: none;
}

.task-rail__head {
  position: relative;
  z-index: 2;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0 0.85rem 0.15rem 0.85rem;
}

.task-rail.is-collapsed .task-rail__head {
  padding-inline: 0;
  justify-content: center;
}

.task-rail__brand {
  font-family: var(--ef-font-tech);
  font-size: 0.875rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: var(--ef-ink-secondary);
}

.task-rail__collapse-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.9rem;
  height: 1.9rem;
  border: 1px solid var(--ef-line);
  border-radius: var(--ef-radius-xs);
  background: color-mix(in srgb, var(--ef-surface) 88%, transparent);
  color: var(--ef-ink-secondary);
  cursor: pointer;
  transition: border-color 140ms ease, color 140ms ease, background-color 140ms ease;

  &:hover {
    border-color: var(--ef-line-strong);
    background: var(--ef-surface-raised);
    color: var(--ef-ink);
  }

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: 2px;
  }
}

.task-rail__mini-list {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.45rem;
}

.task-rail__mini-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border: 1px solid var(--ef-line);
  border-radius: var(--ef-radius-xs);
  background: var(--ef-surface);
  color: var(--ef-ink);
  font-family: var(--ef-font-tech);
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
  transition: border-color 140ms ease, background-color 140ms ease;

  &:hover {
    border-color: var(--ef-line-strong);
  }

  &.is-active {
    border-color: var(--ef-action);
    background: var(--ef-surface-inverse);
    color: var(--ef-ink-inverse);
    box-shadow: inset 3px 0 0 var(--ef-action);
  }
}

.task-rail__scroll {
  position: relative;
  z-index: 2;
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  padding: 4px 12px 12px 22px;
  scrollbar-width: thin;
}

.task-rail__section {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.task-rail__sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.25rem 0.75rem 0.25rem 0.25rem;
  border: 0;
  background: transparent;
  color: var(--ef-ink-secondary);
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 700;
  cursor: pointer;
  transition: color 140ms ease;

  &:hover {
    color: var(--ef-ink);
  }
}

.task-rail__sec-chev {
  transition: transform 180ms cubic-bezier(0.2, 0, 0, 1);

  &.is-closed {
    transform: rotate(-90deg);
  }
}

.task-rail__sec-body {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 200ms cubic-bezier(0.2, 0, 0, 1);

  &.is-open {
    grid-template-rows: 1fr;
  }
}

/* Generous padding inside the accordion wrapper so active wings & glow shadows never clip */
.task-rail__sec-inner {
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  padding: 8px 20px 12px 22px;
  margin-left: -22px;
}

.task-rail__slab-wrap {
  display: flex;
}

.task-rail__slab {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  width: 100%;
  min-height: 3.05rem;
  padding: 0.62rem 0.85rem;
  border: 1px solid var(--ef-line);
  border-right: 2px solid var(--ef-line-strong);
  border-bottom: 2px solid color-mix(in srgb, var(--ef-line-strong) 75%, transparent);
  border-radius: var(--ef-radius-xs);
  background: var(--ef-surface);
  color: var(--ef-ink);
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
  overflow: visible;
  opacity: 0.86;
  box-shadow: -4px 4px 10px rgb(0 0 0 / 0.14);
  transition:
    background-color 160ms cubic-bezier(0.2, 0, 0, 1),
    border-color 160ms cubic-bezier(0.2, 0, 0, 1),
    color 160ms cubic-bezier(0.2, 0, 0, 1),
    opacity 160ms ease,
    box-shadow 180ms cubic-bezier(0.2, 0, 0, 1),
    transform 180ms cubic-bezier(0.2, 0, 0, 1);

  /* Bold protruding brand-red left wing on active slab (preserves plane tilt angle) */
  &::before {
    content: '';
    position: absolute;
    top: -2px;
    bottom: -2px;
    left: -18px;
    width: 17px;
    background: linear-gradient(180deg, var(--ef-action) 0%, color-mix(in srgb, var(--ef-action) 82%, #000) 100%);
    box-shadow: inset 2px 0 0 rgb(255 255 255 / 0.28);
    opacity: 0;
    transform: scaleX(0);
    transform-origin: right center;
    transition: transform 180ms cubic-bezier(0.2, 0, 0, 1), opacity 140ms ease;
    pointer-events: none;
  }

  /* Active top-right corner diamond marker (Endfield signature) */
  &::after {
    content: '';
    position: absolute;
    top: -4px;
    right: -4px;
    width: 8px;
    height: 8px;
    background: var(--ef-action);
    transform: rotate(45deg) scale(0);
    transition: transform 180ms cubic-bezier(0.2, 0, 0, 1);
    pointer-events: none;
  }

  &:hover:not(.is-active) {
    opacity: 1;
    border-color: var(--ef-line-strong);
    background: var(--ef-surface-raised);
    transform: translateX(5px);
  }

  &:active {
    transform: translateX(2px);
  }

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: -2px;
  }

  &.is-active {
    z-index: 3;
    opacity: 1;
    background: linear-gradient(
      90deg,
      color-mix(in srgb, var(--ef-action) 20%, var(--ef-surface-inverse)) 0%,
      var(--ef-surface-inverse) 36%
    );
    border: 2px solid var(--ef-action);
    color: var(--ef-ink-inverse);
    font-weight: 700;
    transform: translateX(10px) scale(1.035);
    box-shadow:
      -12px 10px 24px rgb(0 0 0 / 0.45),
      0 6px 20px color-mix(in srgb, var(--ef-action) 36%, transparent);

    &::before {
      opacity: 1;
      transform: scaleX(1);
    }

    &::after {
      transform: rotate(45deg) scale(1);
    }
  }
}

.task-rail__slab--track {
  padding-bottom: 0.78rem;
}

.task-rail__slab-main {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-width: 0;
}

.task-rail__arrow {
  flex: 0 0 auto;
  color: var(--ef-action);
}

.task-rail__slab-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.task-rail__num {
  flex: 0 0 auto;
  font-family: var(--ef-font-tech);
  font-size: 0.8125rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink-secondary);
}

.task-rail__num--ready {
  color: var(--ef-accent-ink);
}

.task-rail__slab.is-active .task-rail__num {
  color: color-mix(in srgb, var(--ef-ink-inverse) 72%, transparent);
}

.task-rail__slab.is-active .task-rail__num--ready {
  color: var(--ef-action);
}

.task-rail__corner-dot {
  position: absolute;
  top: -3px;
  right: -3px;
  width: 7px;
  height: 7px;
  background: var(--ef-action);
  transform: rotate(45deg);
  pointer-events: none;
}

.task-rail__done-badge {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.1rem;
  height: 1.1rem;
  border: 1.5px solid var(--ef-success);
  border-radius: 50%;
  color: var(--ef-success);
}

.task-rail__mini-bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  height: 3px;
  background: color-mix(in srgb, var(--ef-line) 75%, transparent);
  overflow: hidden;
}

.task-rail__slab.is-active .task-rail__mini-bar {
  background: color-mix(in srgb, var(--ef-ink-inverse) 18%, transparent);
}

.task-rail__mini-done {
  display: block;
  height: 100%;
  background: var(--ef-success);
}

.task-rail__mini-claimed {
  display: block;
  height: 100%;
  background: var(--ef-info);
}

.task-rail__footer {
  position: relative;
  z-index: 2;
  flex: 0 0 auto;
  padding: 0 24px 0 14px;
}

.task-rail__uid {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.55rem;
  width: 100%;
  padding: 0.52rem 0.78rem;
  border: 1px solid var(--ef-line);
  border-radius: var(--ef-radius-xs);
  background: color-mix(in srgb, var(--ef-surface) 90%, transparent);
  color: var(--ef-ink-secondary);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: border-color 150ms ease, color 150ms ease, background-color 150ms ease;

  &:hover {
    border-color: var(--ef-line-strong);
    background: var(--ef-surface-raised);
    color: var(--ef-ink);
  }
}

.task-rail__uid-text {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.task-rail__uid-lvl {
  font-family: var(--ef-font-tech);
  font-weight: 700;
  color: var(--ef-accent-ink);
}

.task-rail__drawer-list {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

@media (max-width: 959px) {
  .task-rail {
    display: none;
  }

  .task-rail-mobile {
    display: flex;
    flex-direction: column;
  }

  .task-rail-mobile__trigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    width: 100%;
    padding: 0.72rem 0.95rem;
    border: 1px solid var(--ef-line-strong);
    border-left: 6px solid var(--ef-action);
    border-radius: var(--ef-radius-xs);
    background: var(--ef-surface);
    color: var(--ef-ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .task-rail-mobile__trigger-meta {
    display: flex;
    align-items: baseline;
    gap: 0.55rem;
    min-width: 0;
  }

  .task-rail-mobile__eyebrow {
    flex: 0 0 auto;
    font-family: var(--ef-font-tech);
    font-size: 0.8125rem;
    font-weight: 700;
    color: var(--ef-accent-ink);
  }

  .task-rail-mobile__current {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.9375rem;
    font-weight: 700;
  }

  .task-rail-mobile__chevron {
    flex: 0 0 auto;
    color: var(--ef-ink-secondary);
  }
}

@media (prefers-reduced-motion: reduce) {
  .task-rail__sec-body,
  .task-rail__sec-chev,
  .task-rail__slab,
  .task-rail__slab::before {
    transition: none !important;
  }

  .task-rail__slab:hover:not(.is-active),
  .task-rail__slab:active,
  .task-rail__slab.is-active {
    transform: none;
  }
}
</style>
