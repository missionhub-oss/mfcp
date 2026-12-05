<!--
Task page header: PageHeader holds the title, description and "Propose a task"; the Alert below holds the snapshot time and live sync entry.
Rendered by Tasks.vue; sync state comes from useTaskSync, and clicking "Sync" emits sync to the parent.
Usage:
  <TaskHero :syncing="false" sync-mode="snapshot" :sync-time-iso="builtAt" @sync="syncLiveFromGitHub" />
-->
<template>
  <section class="task-hero">
    <PageHeader
      divider
      :meta="localized(taskCopy.meta)"
      :description="t('tasks.description')"
    >
      <template #title><span id="tasks-title" tabindex="-1">{{ t('tasks.title') }}</span></template>
      <template #actions>
        <Button
          variant="action"
          :href="`${repositoryUrl}/issues/new?template=01-task.yml`"
          target="_blank"
          rel="noopener noreferrer"
        >{{ t('tasks.propose') }}</Button>
      </template>
    </PageHeader>

    <!-- Sync bar: Alert carries the state, the button sits in the action slot; on failure only the message changes, the list stays -->
    <div id="tasks-sync-status" class="task-sync" :class="syncStatusClass" role="status" aria-live="polite">
      <span id="tasks-sync-text" class="task-visually-hidden">{{ syncStatusText }}</span>
      <Alert :tone="syncTone" :title="syncStatusText">
        <p class="task-sync__time">
          <span>{{ syncTimeLabel }}</span>
          <time id="tasks-sync-time" :datetime="syncTimeIso" :data-date="syncTimeIso">{{ syncTimeDisplay }}</time>
        </p>
        <template #action>
          <Button
            id="tasks-sync-button"
            variant="light"
            size="sm"
            :loading="syncing"
            :loading-text="t('tasks.syncing')"
            @click="emit('sync')"
          >{{ t('tasks.sync') }}</Button>
        </template>
      </Alert>
    </div>
  </section>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {Alert, Button, PageHeader, type AlertTone} from 'endfield-ui';
import type {SyncMode} from './useTaskSync';
import {repositoryUrl} from '~/utils/content';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  syncing: boolean;
  syncMode: SyncMode;
  syncTimeIso: string;
}>();

const emit = defineEmits<{sync: []}>();

const {t, formatDate, localized, locale} = useI18n();

const syncStatusClass = computed(() => ({
  'is-syncing': props.syncing,
  'is-error': props.syncMode === 'error',
  'is-live': props.syncMode === 'live',
}));

const syncStatusText = computed(() => props.syncing
  ? t('tasks.syncing')
  : props.syncMode === 'live'
    ? t('tasks.liveSynced')
    : props.syncMode === 'error' ? t('tasks.syncFailed') : t('tasks.synced'));

const syncTone = computed<AlertTone>(() => props.syncMode === 'live'
  ? 'success'
  : props.syncMode === 'error' ? 'danger' : 'info');

const syncTimeLabel = computed(() => localized(
  props.syncMode === 'live'
    ? taskCopy.syncLiveTime
    : props.syncMode === 'error' ? taskCopy.syncErrorTime : taskCopy.syncSnapshotTime,
));

const syncTimeDisplay = computed(() => {
  if (props.syncMode === 'live') {
    try {
      return new Intl.DateTimeFormat(locale.value === 'zh' ? 'zh-CN' : 'en', {
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
      }).format(new Date(props.syncTimeIso));                 // live sync shows only hours, minutes and seconds
    } catch {
      return props.syncTimeIso;
    }
  }
  return formatDate(props.syncTimeIso);                      // snapshot state shows the build date
});
</script>

<style scoped lang="scss">
.task-hero {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.task-sync__time {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem;
  margin: 0;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);

  time {
    font-family: var(--ef-font-tech);
    font-variant-numeric: tabular-nums;
    color: var(--ef-ink);
  }
}

/* The old check script reads #tasks-sync-text; keep the text without taking up space */
.task-visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
