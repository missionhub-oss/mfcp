<!--
Endfield Mission Strip (Image 1 style) using official open-source project logos and clean industrial typography:
- Left zone: generous Mission Title + live progress track + concise status/step readout
- Right zone: 3 crisp white-framed square tiles:
  1. Official Open-Source Project Logo (Zephyr / Linux / Yocto / QEMU / Humanize)
  2. Crisp typographic XP reward (+10 / +30 / +60 / +100 XP)
  3. Crisp typographic Tier (L1-L4) or Contributor Avatar (when claimed) or Check / Lock
Completed missions render with the signature crimson-diagonal banner and COMPLETED watermark.
Usage:
  <TaskCard :task="task" :project-name="projectName" :rules-points="rulesPoints"
    @open="openTaskDetail" @hover="setHoveredTask" />
-->
<template>
  <a
    :id="`task-${task.number}`"
    class="task-entry"
    :class="{
      'task-entry--available': task.status === 'available' && !task.isBlocked,
      'task-entry--blocked': Boolean(task.isBlocked),
      'task-entry--claimed': task.status === 'claimed',
      'task-entry--review': needsReview(task),
      'task-entry--completed': task.status === 'completed',
      'task-entry--closed': task.status === 'closed',
      'task-entry--muted': mutedWhenCompleted && task.status === 'completed',
      'is-selected': Boolean(selected),
      'is-pulsing': pulsing,
    }"
    :href="task.url"
    :data-number="task.number"
    :data-status="task.status"
    :data-open-task="task.number"
    @click="onSelect"
    @mouseenter="emit('hover', task.number)"
    @mouseleave="emit('hover', null)"
    @focus="emit('hover', task.number)"
    @blur="emit('hover', null)"
  >
    <span v-if="task.status === 'completed' || needsReview(task) || selected" class="task-entry__corner-diamond" aria-hidden="true" />
    <span class="task-entry__scan" aria-hidden="true" />

    <!-- Left Zone: Title + Progress Track -->
    <div class="task-entry__main">
      <h3 class="task-entry__title">{{ localized(task.titleI18n) }}</h3>

      <div class="task-entry__progress">
        <span class="task-entry__track" aria-hidden="true">
          <span class="task-entry__track-fill" :style="{transform: `scaleX(${trackRatio})`}" />
        </span>
        <span class="task-entry__ratio">{{ progressReadout }}</span>
      </div>
    </div>

    <!-- Right Zone: 3 Crisp Square Tiles (Official Project Logo + XP + Tier/State) -->
    <div class="task-entry__tiles">
      <span v-if="task.status === 'completed'" class="task-entry__completed-stamp" aria-hidden="true">COMPLETED</span>

      <!-- Tile 1: Official Open-Source Project Logo -->
      <div class="task-tile task-tile--project" aria-hidden="true">
        <div class="task-tile__art">
          <TaskEmblem :project="primaryProject" :size="28" />
        </div>
        <span class="task-tile__bar">{{ projectShortCode }}</span>
      </div>

      <!-- Tile 2: XP Reward (pure crisp typography, no invented icon) -->
      <div class="task-tile task-tile--xp" aria-hidden="true">
        <strong class="task-tile__val">{{ xpValue !== null ? `+${xpValue}` : '—' }}</strong>
        <span class="task-tile__bar">XP</span>
      </div>

      <!-- Tile 3: Tier / Contributor Avatar / Status -->
      <div
        class="task-tile task-tile--state"
        :class="{
          'is-available': task.status === 'available' && !task.isBlocked && !needsReview(task),
          'is-claimed': task.status === 'claimed' && !needsReview(task),
          'is-review': needsReview(task),
          'is-blocked': Boolean(task.isBlocked),
          'is-completed': task.status === 'completed',
          'is-closed': task.status === 'closed',
          [`is-l${task.level ?? 0}`]: task.level !== null && task.status !== 'closed',
        }"
      >
        <div class="task-tile__art">
          <Lock v-if="task.isBlocked" :size="20" class="task-tile__icon" />
          <Check v-else-if="task.status === 'completed'" :size="22" class="task-tile__icon" />
          <Avatar
            v-else-if="task.status === 'claimed' && task.assignees[0]"
            :name="task.assignees[0].login"
            :src="task.assignees[0].avatarUrl"
            size="sm"
            alt=""
          />
          <strong v-else class="task-tile__val">
            {{ task.level !== null ? `L${task.level}` : '—' }}
          </strong>
        </div>
        <span class="task-tile__bar">{{ stateTileCaption }}</span>
      </div>
    </div>
  </a>
</template>

<script setup lang="ts">
import {computed, ref} from 'vue';
import {needsReview} from '@mfcp/shared/task-issue.mjs';
import {Avatar, Check, Lock} from 'endfield-ui';
import type {SearchTask} from './useTasksPage';
import TaskEmblem from './TaskEmblem.vue';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  task: SearchTask;
  projectName: (id: string) => string;
  rulesPoints?: number[];
  hideGroup?: boolean;
  stepNumber?: number;
  selected?: boolean;
  mutedWhenCompleted?: boolean;
}>();

const pulsing = ref(false);
let pulseTimer: ReturnType<typeof setTimeout> | null = null;

const emit = defineEmits<{
  open: [number: number];
  hover: [number | null];
}>();

const {t, localized} = useI18n();

const xpValue = computed<number | null>(() => {
  if (props.task.xp !== null && props.task.xp !== undefined) return props.task.xp;
  if (props.task.level !== null && props.task.level !== undefined) {
    const table = props.rulesPoints ?? [0, 10, 30, 60, 100];
    return table[props.task.level] ?? null;
  }
  return null;
});

const primaryProject = computed(() => props.task.projects[0] ?? '');

const PROJECT_CODES: Record<string, string> = {
  zephyr: 'ZEPHYR',
  linux: 'LINUX',
  yocto: 'YOCTO',
  qemu: 'QEMU',
  humanize: 'HUMAN',
};

const projectShortCode = computed(() => {
  const id = primaryProject.value.toLowerCase();
  return PROJECT_CODES[id] ?? (props.projectName(primaryProject.value).slice(0, 6).toUpperCase() || 'MFCP');
});

const openBlockerLabel = computed(() => {
  const openDeps = (props.task.blockedBy ?? []).filter(dep => dep.status !== 'completed');
  if (openDeps.length === 1) return `#${openDeps[0]!.number}`;
  return openDeps.length > 1 ? `${openDeps.length}` : '';
});

const trackRatio = computed(() => {
  if (props.task.status === 'completed') return 1;
  if (needsReview(props.task)) return 0.85;
  if (props.task.status === 'claimed') return 0.5;
  return 0;
});

const stateTileCaption = computed(() => {
  if (props.task.isBlocked) return localized(taskCopy.rowLockedAction);
  if (needsReview(props.task)) return localized(taskCopy.needsReview);
  if (props.task.status === 'completed') return localized(taskCopy.rowCompletedStamp);
  if (props.task.status === 'closed') return t('tasks.status.closed');
  if (props.task.status === 'claimed') return t('tasks.status.claimed');
  return props.task.level !== null ? localized(taskCopy.rowClaimAction) : localized(taskCopy.rowUnrated);
});

const progressReadout = computed(() => {
  const {task} = props;
  if (task.isBlocked) return `${localized(taskCopy.rowWaitingOn)} ${openBlockerLabel.value}`;
  if (task.status === 'completed') return '1/1';
  if (task.status === 'claimed') return task.assignees[0] ? `@${task.assignees[0].login}` : '1/2';
  const step = props.stepNumber ? `${String(props.stepNumber).padStart(2, '0')} · ` : '';
  const scope = task.groupNumber && !props.hideGroup
    ? localized(task.groupShortLabelI18n ?? task.groupTitleI18n ?? task.groupTitle)
    : `#${task.number}`;
  return `${step}${scope}`;
});

function onSelect(event: MouseEvent) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  pulsing.value = true;
  if (pulseTimer) clearTimeout(pulseTimer);
  pulseTimer = setTimeout(() => {
    pulsing.value = false;
  }, 380);
  emit('open', props.task.number);
}
</script>

<style scoped lang="scss">
.task-entry {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 1rem;
  min-height: 5.75rem;
  padding: 0.85rem 1.05rem 0.85rem 1.2rem;
  border: 1px solid var(--ef-line);
  border-radius: var(--ef-radius-xs);
  background: var(--ef-surface);
  color: var(--ef-ink);
  text-decoration: none;
  overflow: hidden;
  box-shadow: 0 3px 10px rgb(0 0 0 / 0.1);
  scroll-margin-top: 11rem;
  transition:
    background-color 150ms cubic-bezier(0.2, 0, 0, 1),
    border-color 150ms cubic-bezier(0.2, 0, 0, 1),
    transform 150ms cubic-bezier(0.2, 0, 0, 1);

  &::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 3px;
    background: var(--ef-line-strong);
    transition: background-color 150ms ease, width 150ms ease;
  }

  &:hover {
    border-color: var(--ef-line-strong);
    background: var(--ef-surface-raised);
    transform: translate3d(-3px, -1px, 0);

    &::before {
      width: 5px;
      background: var(--ef-action);
    }

    .task-tile--state.is-available {
      border-color: var(--ef-action);

      .task-tile__bar {
        background: var(--ef-action);
        color: var(--ef-on-action);
      }
    }
  }

  &.is-selected {
    border-color: var(--ef-action);
    background: color-mix(in srgb, var(--ef-action) 8%, var(--ef-surface-raised));
    transform: translate3d(-4px, 0, 0);
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--ef-action) 55%, transparent);

    &::before {
      width: 5px;
      background: var(--ef-action);
    }
  }

  &:active {
    transform: translate3d(0, 1px, 0);
  }

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: -2px;
  }
}

.task-entry--completed {
  border-color: color-mix(in srgb, var(--ef-action) 78%, var(--ef-line));
  background:
    repeating-linear-gradient(
      -52deg,
      transparent 0 16px,
      color-mix(in srgb, var(--ef-action) 11%, transparent) 16px 24px
    ),
    linear-gradient(
      95deg,
      color-mix(in srgb, var(--ef-action) 28%, var(--ef-surface)) 0%,
      color-mix(in srgb, var(--ef-action) 12%, var(--ef-surface)) 65%,
      color-mix(in srgb, var(--ef-surface) 94%, transparent) 100%
    );

  &::before {
    width: 4px;
    background: var(--ef-action);
  }

  &:hover {
    border-color: var(--ef-action);
  }
}

.task-entry--muted {
  border-color: color-mix(in srgb, var(--ef-action) 42%, var(--ef-line));
  background:
    repeating-linear-gradient(
      -52deg,
      transparent 0 16px,
      color-mix(in srgb, var(--ef-action) 6%, transparent) 16px 24px
    ),
    linear-gradient(
      95deg,
      color-mix(in srgb, var(--ef-action) 13%, var(--ef-surface)) 0%,
      var(--ef-surface) 72%
    );

  .task-entry__title {
    color: var(--ef-ink-secondary);
  }
}

.task-entry--closed {
  background: var(--ef-surface-sunken);

  .task-entry__title {
    color: var(--ef-ink-secondary);
  }
}

.task-entry--claimed::before {
  background: var(--ef-info);
}

.task-entry--review::before {
  background: var(--ef-action);
}

.task-entry__corner-diamond {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 7px;
  height: 7px;
  background: var(--ef-action);
  transform: rotate(45deg);
  pointer-events: none;
}

/* Crisp light-sweep scan across the strip on click/select */
.task-entry__scan {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    110deg,
    transparent 20%,
    color-mix(in srgb, var(--ef-action) 28%, rgb(255 255 255 / 0.25)) 50%,
    transparent 80%
  );
  transform: translateX(-120%);
  pointer-events: none;
  z-index: 3;
}

.task-entry.is-pulsing .task-entry__scan {
  animation: task-scan-sweep 360ms cubic-bezier(0.2, 0, 0, 1) forwards;
}

@keyframes task-scan-sweep {
  from {
    transform: translateX(-110%);
    opacity: 0.9;
  }
  to {
    transform: translateX(120%);
    opacity: 0;
  }
}

.task-entry__main {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.65rem;
  min-width: 0;
}

.task-entry__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.4;
  color: var(--ef-ink);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}

.task-entry__progress {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.task-entry__track {
  position: relative;
  flex: 1 1 6rem;
  max-width: 12rem;
  height: 4px;
  background: color-mix(in srgb, var(--ef-ink) 16%, transparent);
  overflow: hidden;
}

.task-entry--blocked .task-entry__track {
  background: repeating-linear-gradient(
    90deg,
    var(--ef-line-strong) 0 4px,
    transparent 4px 8px
  );
}

.task-entry__track-fill {
  position: absolute;
  inset: 0;
  background: var(--ef-info);
  transform-origin: left center;
  transition: transform 240ms cubic-bezier(0.2, 0, 0, 1), background-color 180ms ease;
}

.task-entry--review .task-entry__track-fill {
  background: var(--ef-action);
}

.task-entry--completed .task-entry__track-fill {
  background: var(--ef-ink);
}

.task-entry__ratio {
  font-family: var(--ef-font-tech);
  font-size: 0.8125rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.task-entry--completed .task-entry__ratio {
  color: var(--ef-ink);
}

/* Right Zone: 3 Crisp White-Framed Endfield Square Tiles */
.task-entry__tiles {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.45rem;
  flex-shrink: 0;
}

.task-entry__completed-stamp {
  position: absolute;
  right: -0.2rem;
  bottom: -0.95rem;
  font-family: var(--ef-font-display);
  font-size: 1.65rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  line-height: 1;
  color: color-mix(in srgb, var(--ef-action) 34%, transparent);
  pointer-events: none;
  user-select: none;
  z-index: 0;
}

.task-tile {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  width: 3.75rem;
  height: 3.95rem;
  border: 1px solid #d4d4d4;
  border-radius: 2px;
  background: #f5f5f5;
  color: #191919;
  overflow: hidden;
  transition: transform 160ms cubic-bezier(0.2, 0, 0, 1), border-color 150ms ease;
}

.task-tile__art {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding-top: 2px;
}

.task-tile__val {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--ef-font-tech);
  font-size: 1.08rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  color: #191919;
}

.task-tile__icon {
  color: #383838;
}

.task-tile__bar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 1.18rem;
  background: #e2e2e2;
  font-family: var(--ef-font-tech);
  font-size: 0.68rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #262626;
  white-space: nowrap;
  transition: background-color 150ms ease, color 150ms ease;
}

.task-tile--xp .task-tile__bar {
  border-bottom: 2.5px solid var(--ef-action);
}

.task-tile--project .task-tile__bar {
  border-bottom: 2.5px solid #52525b;
}

.task-tile--state.is-l2 .task-tile__bar {
  border-bottom: 2.5px solid var(--ef-info);
}

.task-tile--state.is-l3 .task-tile__bar,
.task-tile--state.is-l4 .task-tile__bar {
  border-bottom: 2.5px solid var(--ef-action);
}

.task-tile--state.is-claimed {
  border-color: var(--ef-info);

  .task-tile__bar {
    background: var(--ef-info);
    color: #ffffff;
  }
}

.task-tile--state.is-review {
  border-color: var(--ef-action);

  .task-tile__bar {
    background: var(--ef-action);
    color: var(--ef-on-action);
  }
}

.task-tile--state.is-completed {
  border-color: var(--ef-success);

  .task-tile__icon {
    color: var(--ef-success);
  }

  .task-tile__bar {
    background: var(--ef-success);
    color: #ffffff;
  }
}

.task-tile--state.is-blocked {
  opacity: 0.82;
}

@media (max-width: 639px) {
  .task-entry {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.75rem;
    padding: 0.85rem 0.95rem;
  }

  .task-entry__tiles {
    justify-content: flex-start;
  }

  .task-tile {
    width: 3.5rem;
    height: 3.7rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .task-entry,
  .task-entry::before,
  .task-entry__track-fill,
  .task-tile {
    transition: none !important;
  }

  .task-entry:active,
  .task-entry:hover .task-tile {
    transform: none;
  }
}
</style>
