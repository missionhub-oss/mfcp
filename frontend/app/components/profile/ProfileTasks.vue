<template>
  <!-- Tasks panel: the header links to the task plaza; both tabs share a page size of six -->
  <ProfilePanel
    index="02"
    :title="t('account.section.myTasks')"
    :count="tasks.claimed.length + tasks.completed.length"
    :page="page"
    :page-count="pageCount"
    pager-kind="tasks"
    @page="emit('page', $event)"
  >
    <template #head-extra>
      <Button variant="text" size="sm" :as="NuxtLink" to="/tasks/">
        {{ t('account.tasks.openPlaza') }}
      </Button>
    </template>
    <Tabs
      class="dossier-tasks__tabs"
      :model-value="active.id"
      variant="wedge"
      size="sm"
      @update:model-value="emit('select', $event)"
    >
      <TabList>
        <Tab v-for="tab in tabs" :key="tab.id" :value="tab.id" :data-task-tab="tab.id">
          <span>{{ tab.label }}</span>
          <span class="dossier-tasks__count">{{ tab.items.length }}</span>
        </Tab>
      </TabList>
      <TabPanel :value="active.id" class="dossier-tasks__panel">
        <List v-if="items.length" class="dossier-tasks__list" variant="plain">
          <ListRow
            v-for="task in items"
            :key="task.number"
            :as="isExternal(taskHref(task)) ? undefined : NuxtLink"
            :href="taskHref(task)"
            :target="isExternal(taskHref(task)) ? '_blank' : undefined"
            :rel="isExternal(taskHref(task)) ? 'noopener noreferrer' : undefined"
            size="sm"
          >
            <template #start>
              <span class="dossier-tasks__number">#{{ task.number }}</span>
            </template>
            <span class="dossier-tasks__title">{{ localized(task.titleI18n) }}</span>
            <template #description>
              <span v-if="task.mentors?.length" class="dossier-tasks__peer">
                {{ t('account.mentoring.by') }} @{{ task.mentors[0] }}
              </span>
            </template>
            <template #end>
              <span class="dossier-tasks__end">
                <Tag :variant="statusVariant(task.status)" size="sm">{{ t(`tasks.status.${task.status}`) }}</Tag>
                <Tag v-if="task.level !== null" variant="outline" size="sm" numeric>L{{ task.level }}</Tag>
              </span>
            </template>
          </ListRow>
        </List>
        <EmptyState v-else :title="t('account.tasks.none')" :bordered="false" :animate="false" />
      </TabPanel>
    </Tabs>
  </ProfilePanel>
</template>

<script setup lang="ts">
/*
Tasks panel: renders only claimed/completed from useAccount.myTasks; owns the tabs and the current page slice.
Usage example:
  <ProfileTasks :tasks="myTasks" :tabs="taskTabs" :active="activeTaskTab"
    :items="taskSlice" :page="taskPageSafe" :page-count="taskPageCount"
    :task-href="taskHref" @select="selectTaskTab" @page="goTaskPage" />
*/
import {NuxtLink} from '#components';
import {Button, EmptyState, List, ListRow, Tab, TabList, TabPanel, Tabs, Tag} from 'endfield-ui';
import type {TaskItem} from '~~/shared/types';
import type {MyTasks} from '~/composables/useAccount';
import type {ProfileTaskTab} from './useProfile';
import ProfilePanel from './ProfilePanel.vue';
import {statusVariant} from '~/components/tasks/task-status';

defineProps<{
  tasks: MyTasks;                        // all of the viewer's tasks, used for the header count
  tabs: ProfileTaskTab[];                // in progress / completed
  active: ProfileTaskTab;                // current tab
  items: TaskItem[];                     // current page slice
  page: number;                          // current page (already clamped to the valid range)
  pageCount: number;                     // total pages
  taskHref: (task: TaskItem) => string;  // task plaza anchor
}>();

const emit = defineEmits<{select: [id: string]; page: [delta: number]}>();
const {t, localized} = useI18n();
const isExternal = (href: string) => /^https?:\/\//.test(href);
</script>

<style scoped>
.dossier-tasks__tabs {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  padding: 0.75rem 1rem 0;
}

.dossier-tasks__count {
  margin-left: 0.5rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-micro);
  opacity: 0.65;
}

.dossier-tasks__panel {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  padding: 0.5rem 1rem 0.25rem;
}

.dossier-tasks__panel > :deep(.ef-empty-state) {
  margin: auto;
}

.dossier-tasks__list :deep(.ef-list-row__title) {
  white-space: normal;
  overflow: visible;
  text-overflow: clip;
  overflow-wrap: anywhere;
}

.dossier-tasks__number {
  font-family: var(--ef-font-mono);
  font-size: var(--ef-text-xs);
  color: var(--ef-accent-ink);
  min-width: 3.25rem;
}

.dossier-tasks__title {
  font-size: var(--ef-text-sm);
}

.dossier-tasks__peer {
  font-family: var(--ef-font-tech);
}

.dossier-tasks__end {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  flex-wrap: wrap;
  justify-content: flex-end;
}

@media (max-width: 560px) {
  .dossier-tasks__number {
    min-width: 0;
  }

  .dossier-tasks__end {
    flex-direction: column;
    align-items: flex-end;
  }
}
</style>
