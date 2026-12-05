<!--
Task status stats: four Stat number blocks; clicking one filters tasks by that status.
Rendered by Tasks.vue; numbers come from stats in useTasksPage and the current status is passed in as status.
Usage:
  <TaskKpis :stats="stats" status="all" @select="selectStatus" />
-->
<template>
  <section class="task-stat-grid" :aria-label="localized(taskCopy.statGroup)">
    <div
      v-for="item in items"
      :key="item.key"
      class="task-stat"
      :class="{'is-active': status === item.key}"
    >
      <Stat size="md" :label="item.label">
        <template #value>
          <span :id="item.id"><RollingNumber :value="item.value" /></span>
        </template>
      </Stat>
      <button
        class="task-stat__button"
        type="button"
        :aria-label="`${localized(taskCopy.statSelect)} ${item.label} ${item.value}`"
        :aria-pressed="status === item.key"
        @click="emit('select', item.key)"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {RollingNumber, Stat} from 'endfield-ui';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  stats: {total: number; available: number; claimed: number; completed: number};
  status: string;
}>();

const emit = defineEmits<{select: [status: string]}>();

const {t, localized} = useI18n();

const items = computed(() => [
  {key: 'all', id: 'kpi-total', value: props.stats.total, label: t('tasks.kpi.all')},
  {key: 'available', id: 'kpi-available', value: props.stats.available, label: t('tasks.kpi.available')},
  {key: 'claimed', id: 'kpi-claimed', value: props.stats.claimed, label: t('tasks.kpi.claimed')},
  {key: 'completed', id: 'kpi-completed', value: props.stats.completed, label: t('tasks.kpi.completed')},
]);
</script>

<style scoped lang="scss">
/* The four blocks form one strip: separated by 1px lines, not individual cards */
.task-stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1px;
  border: 1px solid var(--ef-line);
  background: var(--ef-line);
}

.task-stat {
  position: relative;
  min-width: 0;
  padding: 1.125rem 1.25rem;
  background: var(--ef-surface-raised);
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard),
    box-shadow var(--ef-duration-fast) var(--ef-ease-standard);
}

.task-stat:hover {
  background: var(--ef-surface-sunken);
}

.task-stat.is-active {
  background: var(--ef-surface-muted);
  box-shadow: inset 3px 0 0 var(--ef-action);
}

/* A transparent button covers the block while the stat itself stays a Stat; the focus ring is drawn on the outer box */
.task-stat__button {
  position: absolute;
  inset: 0;
  width: 100%;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.task-stat:has(.task-stat__button:focus-visible) {
  outline: 2px solid var(--ef-focus);
  outline-offset: -2px;
}

.task-stat:has(.task-stat__button:focus-visible) :deep(.ef-stat) {
  border-left-color: var(--ef-action);
}

@media (max-width: 700px) {
  .task-stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .task-stat {
    padding: 0.875rem 1rem;
  }
}
</style>
