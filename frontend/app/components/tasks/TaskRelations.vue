<!--
Prerequisite or follow-up tasks of a task, each opening its own detail.
Usage:
  <TaskRelations :relations="task.blockedBy" @open="openTaskDetail" />
-->
<template>
  <span class="task-relations">
    <button
      v-for="relation in relations"
      :key="relation.number"
      type="button"
      class="task-relations__item"
      @click="emit('open', relation.number)"
    >
      <span class="task-relations__number">#{{ relation.number }}</span>
      <span>{{ localized(relation.titleI18n) }}</span>
      <Tag :variant="statusVariant(relation.status)" size="sm">{{ t(`tasks.status.${relation.status}`) }}</Tag>
    </button>
  </span>
</template>

<script setup lang="ts">
import {Tag} from 'endfield-ui';
import type {TaskDependencyRef} from '~~/shared/types';
import {statusVariant} from './task-status';

defineProps<{
  relations: TaskDependencyRef[];
}>();

const emit = defineEmits<{
  open: [number: number];
}>();

const {t, localized} = useI18n();
</script>

<style scoped lang="scss">
.task-relations {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.375rem;
}

.task-relations__item {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.375rem;
  padding: 0.25rem 0.5rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-sunken);
  font: inherit;
  font-size: var(--ef-text-xs);
  color: var(--ef-ink);
  cursor: pointer;
  text-align: right;

  &:hover {
    border-color: var(--ef-action);
    color: var(--ef-accent-ink);
  }

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: 2px;
  }
}

.task-relations__number {
  font-family: var(--ef-font-tech);
  color: var(--ef-ink-secondary);
}
</style>
