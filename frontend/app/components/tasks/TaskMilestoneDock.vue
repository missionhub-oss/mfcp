<!--
Bottom milestone & reward dock: Endfield-inspired interactive progression bar anchored at the bottom of the workspace.
Responds live to hovered mission rows: highlights matching stage nodes in a Group track or previews +XP gain on your level bar.
Usage:
  <TaskMilestoneDock :selected-group="selectedGroup" :group-tasks="selectedGroupTasks" :active-project="activeProject"
    :project-stats="projectStats" :stats="stats" :signed-in="signedIn" :account-profile="accountProfile"
    :profile-href="profileHref" :hovered-task="hoveredTask" :rules-points="rulesPoints"
    @open-task="openTaskDetail" @open-group="openGroupDetail" />
-->
<template>
  <aside class="milestone-dock" :aria-label="dockTitle">
    <!-- Left big tabular counter with sharp brand bar -->
    <div class="milestone-dock__stat">
      <span class="milestone-dock__label">{{ dockTitle }}</span>
      <strong class="milestone-dock__value">{{ dockValue }}</strong>
    </div>

    <!-- Center interactive milestone track -->
    <div class="milestone-dock__track-zone">
      <!-- Mode A: Group stage nodes (<= 16 tasks) — clickable and live-linked to hovered task row -->
      <ul
        v-if="selectedGroup && groupTasks.length > 0 && groupTasks.length <= 16"
        class="milestone-dock__nodes"
        :aria-label="localized(taskCopy.contextMilestoneHint)"
      >
        <li v-for="(item, idx) in groupTasks" :key="item.number" class="milestone-dock__node-item">
          <button
            type="button"
            class="milestone-dock__node"
            :class="[
              `is-${nodeState(item)}`,
              {
                'is-hovered': hoveredTask?.number === item.number,
                'is-prereq': hoveredBlockerNumbers.has(item.number),
              },
            ]"
            :title="`${localized(taskCopy.contextNodeStep)} ${idx + 1} · #${item.number} ${localized(item.titleI18n)}`"
            :aria-label="`${localized(taskCopy.contextNodeStep)} ${idx + 1}: #${item.number}`"
            @click="emit('openTask', item.number)"
          >
            <span class="milestone-dock__node-bar" />
            <span class="milestone-dock__node-dot" />
          </button>
        </li>
      </ul>

      <!-- Mode B: Signed-in personal progression bar with live +XP hover preview -->
      <div v-else-if="personalTrack" class="milestone-dock__bar-wrap">
        <div class="milestone-dock__bar-head">
          <span>{{ personalTrack.label }}</span>
          <span v-if="hoverXpGain" class="milestone-dock__gain">+{{ hoverXpGain }} XP</span>
          <span v-else class="milestone-dock__ratio">{{ personalTrack.note }}</span>
        </div>
        <div class="milestone-dock__rail">
          <span class="milestone-dock__fill milestone-dock__fill--action" :style="{transform: `scaleX(${personalTrack.ratio})`}" />
          <span
            v-if="personalTrack.previewRatio > personalTrack.ratio"
            class="milestone-dock__preview"
            :style="{left: `${personalTrack.ratio * 100}%`, width: `${(personalTrack.previewRatio - personalTrack.ratio) * 100}%`}"
          />
          <span
            v-for="lvl in [1, 2, 3, 4]"
            :key="lvl"
            class="milestone-dock__tick"
            :class="{'is-reached': (accountProfile?.level ?? 0) >= lvl}"
            :style="{left: `${lvl * 25}%`}"
          />
        </div>
      </div>

      <!-- Mode C: Project / Group (> 16 tasks) / Global milestone bar -->
      <div v-else class="milestone-dock__bar-wrap">
        <div class="milestone-dock__bar-head">
          <span>{{ barSummary }}</span>
          <span v-if="hoverXpGain" class="milestone-dock__gain">
            {{ localized(taskCopy.dockHoverGain) }} +{{ hoverXpGain }} XP
          </span>
          <span v-else class="milestone-dock__ratio">{{ donePercent }}%</span>
        </div>
        <div class="milestone-dock__rail">
          <span class="milestone-dock__fill milestone-dock__fill--done" :style="{transform: `scaleX(${doneRatio})`}" />
          <span
            class="milestone-dock__fill-claimed"
            :style="{left: `${doneRatio * 100}%`, width: `${claimedRatio * 100}%`}"
          />
          <span
            v-for="mark in [25, 50, 75]"
            :key="mark"
            class="milestone-dock__tick"
            :class="{'is-reached': donePercent >= mark}"
            :style="{left: `${mark}%`}"
          />
        </div>
      </div>
    </div>

    <!-- Right crisp single action tile -->
    <div class="milestone-dock__cta">
      <button
        v-if="selectedGroup"
        type="button"
        class="milestone-dock__btn"
        @click="emit('openGroup', selectedGroup.number)"
      >
        <span>{{ localized(taskCopy.groupDetail) }}</span>
        <ArrowRight :size="14" />
      </button>

      <NuxtLink
        v-else-if="activeProject"
        class="milestone-dock__btn"
        :to="`/projects/${activeProject.id}/`"
      >
        <span>{{ localized(taskCopy.dockRoadmapCta) }}</span>
        <ArrowRight :size="14" />
      </NuxtLink>

      <NuxtLink
        v-else-if="signedIn"
        class="milestone-dock__btn"
        :to="profileHref"
      >
        <span>{{ localized(taskCopy.railProfileCta) }}</span>
        <ArrowRight :size="14" />
      </NuxtLink>

      <button
        v-else
        type="button"
        class="milestone-dock__btn"
        @click="openDialog"
      >
        <span>{{ localized(taskCopy.railMyProgress) }}</span>
        <ArrowRight :size="14" />
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {NuxtLink} from '#components';
import {ArrowRight} from 'endfield-ui';
import type {Participant, TaskGroupItem} from '~~/shared/types';
import {useAccount} from '~/composables/useAccount';
import type {ProjectFacet, SearchTask} from './useTasksPage';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  selectedGroup: TaskGroupItem | null;
  groupTasks: SearchTask[];
  activeProject: ProjectFacet | null;
  projectStats: Record<string, {total: number; available: number; claimed: number; completed: number}>;
  stats: {total: number; available: number; claimed: number; completed: number; closed: number};
  signedIn: boolean;
  accountProfile: Participant | null;
  profileHref: string;
  hoveredTask: SearchTask | null;
  rulesPoints: number[];
}>();

const emit = defineEmits<{
  openTask: [number: number];
  openGroup: [number: number];
}>();

const {localized} = useI18n();
const {openDialog} = useAccount();

const hoverXpGain = computed<number | null>(() => {
  const task = props.hoveredTask;
  if (!task || task.status === 'completed' || task.status === 'closed') return null;
  if (task.xp !== null && task.xp !== undefined) return task.xp;
  if (task.level !== null && task.level !== undefined) return props.rulesPoints[task.level] ?? null;
  return null;
});

const hoveredBlockerNumbers = computed(() => {
  const set = new Set<number>();
  for (const dep of props.hoveredTask?.blockedBy ?? []) {
    if (dep.status !== 'completed') set.add(dep.number);
  }
  return set;
});

const activeCounts = computed(() => {
  if (props.selectedGroup) {
    return {
      completed: props.selectedGroup.stats.completed,
      claimed: props.selectedGroup.stats.claimed,
      total: props.selectedGroup.stats.total,
    };
  }
  if (props.activeProject) {
    const stat = props.projectStats[props.activeProject.id];
    if (stat) return {completed: stat.completed, claimed: stat.claimed, total: stat.total};
  }
  return {
    completed: props.stats.completed,
    claimed: props.stats.claimed,
    total: props.stats.total,
  };
});

const doneRatio = computed(() => {
  const {completed, total} = activeCounts.value;
  return total ? Math.max(0, Math.min(1, completed / total)) : 0;
});

const claimedRatio = computed(() => {
  const {claimed, total} = activeCounts.value;
  return total ? Math.max(0, Math.min(1 - doneRatio.value, claimed / total)) : 0;
});

const donePercent = computed(() => Math.round(doneRatio.value * 100));

const personalTrack = computed(() => {
  if (props.selectedGroup || props.activeProject || !props.signedIn || !props.accountProfile) return null;
  const person = props.accountProfile;
  if (person.nextLevel === null || person.nextLevel === undefined) return null;
  const xpCrit = (person.criteria ?? []).find(item => item.key === 'experience');
  if (!xpCrit || xpCrit.required <= 0) return null;
  const ratio = Math.max(0.03, Math.min(1, xpCrit.current / xpCrit.required));
  const previewRatio = hoverXpGain.value
    ? Math.max(ratio, Math.min(1, (xpCrit.current + hoverXpGain.value) / xpCrit.required))
    : ratio;
  return {
    label: `L${person.level} → L${person.nextLevel}`,
    note: `${xpCrit.current} / ${xpCrit.required} XP`,
    ratio,
    previewRatio,
  };
});

const dockTitle = computed(() => {
  if (props.selectedGroup) return localized(taskCopy.dockTrackProgress);
  if (props.activeProject) return localized(taskCopy.dockProjectProgress);
  if (personalTrack.value && props.accountProfile) return `L${props.accountProfile.level}`;
  return localized(taskCopy.dockYearProgress);
});

const dockValue = computed(() => {
  if (personalTrack.value && props.accountProfile) {
    return `${props.accountProfile.stats?.experience ?? 0} XP`;
  }
  return `${activeCounts.value.completed}/${activeCounts.value.total}`;
});

const barSummary = computed(() => {
  const {completed, claimed} = activeCounts.value;
  return `${localized(taskCopy.groupCompleted)} ${completed} · ${localized(taskCopy.groupClaimed)} ${claimed}`;
});

function nodeState(task: SearchTask) {
  if (task.status === 'completed') return 'done';
  if (task.status === 'claimed') return 'claimed';
  if (task.status === 'closed') return 'closed';
  if (task.isBlocked) return 'blocked';
  return 'ready';
}
</script>

<style scoped lang="scss">
.milestone-dock {
  position: sticky;
  bottom: 0.75rem;
  z-index: 20;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 1.25rem;
  margin-top: 0.75rem;
  padding: 0.75rem 1rem 0.75rem 1.15rem;
  border: 1px solid var(--ef-line-strong);
  border-left: 4px solid var(--ef-action);
  border-radius: var(--ef-radius-xs);
  background: var(--ef-surface);
  box-shadow: var(--ef-shadow-sm);
}

.milestone-dock__stat {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 5.5rem;
}

.milestone-dock__label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--ef-ink-secondary);
}

.milestone-dock__value {
  font-family: var(--ef-font-tech);
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.05;
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink);
}

.milestone-dock__track-zone {
  min-width: 0;
}

/* Interactive clickable stage nodes linked live with hovered task rows */
.milestone-dock__nodes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(1.25rem, 1fr));
  align-items: center;
  gap: 0.35rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.milestone-dock__node-item {
  display: flex;
}

.milestone-dock__node {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 1.75rem;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: 2px;
  }
}

.milestone-dock__node-bar {
  display: block;
  width: 100%;
  height: 6px;
  background: var(--ef-line);
  transition: transform 160ms cubic-bezier(0.2, 0, 0, 1), background-color 160ms ease;
}

.milestone-dock__node-dot {
  position: absolute;
  width: 8px;
  height: 8px;
  background: var(--ef-action);
  transform: rotate(45deg) scale(0);
  transition: transform 160ms cubic-bezier(0.2, 0, 0, 1);
}

.milestone-dock__node.is-done .milestone-dock__node-bar {
  background: var(--ef-success);
}

.milestone-dock__node.is-claimed .milestone-dock__node-bar {
  background: var(--ef-info);
}

.milestone-dock__node.is-ready .milestone-dock__node-bar {
  background: color-mix(in srgb, var(--ef-action) 65%, var(--ef-line));
}

.milestone-dock__node.is-closed .milestone-dock__node-bar {
  background: repeating-linear-gradient(-45deg, var(--ef-line-strong) 0 2px, transparent 2px 5px);
}

.milestone-dock__node:hover .milestone-dock__node-bar,
.milestone-dock__node.is-hovered .milestone-dock__node-bar {
  transform: scaleY(1.8);
  background: var(--ef-action);
}

.milestone-dock__node.is-hovered .milestone-dock__node-dot,
.milestone-dock__node.is-prereq .milestone-dock__node-dot {
  transform: rotate(45deg) scale(1);
}

/* Continuous milestone bar with diamond ticks and +XP gain preview */
.milestone-dock__bar-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.milestone-dock__bar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.8125rem;
  color: var(--ef-ink-secondary);
}

.milestone-dock__ratio {
  font-family: var(--ef-font-tech);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink);
}

.milestone-dock__gain {
  font-family: var(--ef-font-tech);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--ef-accent-ink);
}

.milestone-dock__rail {
  position: relative;
  width: 100%;
  height: 6px;
  background: var(--ef-line);
}

.milestone-dock__fill {
  position: absolute;
  inset: 0;
  transform-origin: left center;
  transition: transform 360ms cubic-bezier(0.2, 0, 0, 1);
}

.milestone-dock__fill--done {
  background: var(--ef-success);
}

.milestone-dock__fill--action {
  background: var(--ef-action);
}

.milestone-dock__fill-claimed {
  position: absolute;
  top: 0;
  bottom: 0;
  background: var(--ef-info);
  transition: left 360ms cubic-bezier(0.2, 0, 0, 1), width 360ms cubic-bezier(0.2, 0, 0, 1);
}

.milestone-dock__preview {
  position: absolute;
  top: 0;
  bottom: 0;
  background: color-mix(in srgb, var(--ef-action) 55%, transparent);
  transition: width 220ms cubic-bezier(0.2, 0, 0, 1);
}

.milestone-dock__tick {
  position: absolute;
  top: 50%;
  width: 8px;
  height: 8px;
  background: var(--ef-surface);
  border: 2px solid var(--ef-line-strong);
  transform: translate(-50%, -50%) rotate(45deg);
  transition: border-color 200ms ease, background-color 200ms ease;

  &.is-reached {
    border-color: var(--ef-action);
    background: var(--ef-action);
  }
}

.milestone-dock__btn {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.58rem 1.25rem;
  border: 1px solid var(--ef-line-strong);
  border-radius: 999px;
  background: var(--ef-surface-inverse);
  color: var(--ef-ink-inverse);
  font: inherit;
  font-size: 0.875rem;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease, transform 120ms ease;

  &:hover {
    background: var(--ef-action);
    border-color: var(--ef-action);
    color: var(--ef-on-action);
    transform: translateY(-1px);
  }

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: 2px;
  }
}

@media (max-width: 1680px) and (min-width: 960px) {
  .milestone-dock {
    padding-right: 6.4rem;
  }
}

@media (max-width: 959px) {
  .milestone-dock {
    position: static;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0.75rem;
  }

  .milestone-dock__track-zone {
    grid-column: 1 / -1;
    order: 3;
  }
}

@media (prefers-reduced-motion: reduce) {
  .milestone-dock__node-bar,
  .milestone-dock__node-dot,
  .milestone-dock__fill,
  .milestone-dock__fill-claimed,
  .milestone-dock__preview {
    transition: none !important;
  }
}
</style>
