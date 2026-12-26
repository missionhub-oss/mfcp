<template>
  <!-- Mentoring panel: the header shows the project count; both tabs share a page size of six -->
  <ProfilePanel
    index="04"
    :title="t('account.section.mentoring')"
    :count="tasks.mentored.length"
    :page="page"
    :page-count="pageCount"
    pager-kind="mentoring"
    @page="emit('page', $event)"
  >
    <template #head-extra>
      <Tag v-if="projectCount > 0" variant="outline" size="sm" numeric>
        {{ projectCount }} {{ t('account.mentoring.projects') }}
      </Tag>
    </template>
    <Tabs
      class="dossier-mentoring__tabs"
      :model-value="active.id"
      variant="wedge"
      size="sm"
      @update:model-value="emit('select', $event)"
    >
      <TabList>
        <Tab v-for="tab in tabs" :key="tab.id" :value="tab.id" :data-mentor-tab="tab.id">
          <span>{{ tab.label }}</span>
          <span class="dossier-mentoring__count">{{ tab.items.length }}</span>
        </Tab>
      </TabList>
      <TabPanel :value="active.id" class="dossier-mentoring__panel">
        <List v-if="items.length" class="dossier-mentoring__list" variant="plain">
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
              <span class="dossier-mentoring__number">#{{ task.number }}</span>
            </template>
            <span class="dossier-mentoring__title">{{ localized(task.titleI18n) }}</span>
            <template #description>
              <span v-if="task.assignees?.length" class="dossier-mentoring__peer">
                {{ t('account.mentoring.assignee') }} @{{ task.assignees?.[0]?.login }}
              </span>
            </template>
            <template #end>
              <span class="dossier-mentoring__end">
                <Tag :variant="statusVariant(task.status)" size="sm">{{ t(`tasks.status.${task.status}`) }}</Tag>
                <Tag v-if="task.level !== null" variant="outline" size="sm" numeric>L{{ task.level }}</Tag>
              </span>
            </template>
          </ListRow>
        </List>
        <EmptyState v-else :title="emptyText" :bordered="false" :animate="false" />
      </TabPanel>
    </Tabs>
  </ProfilePanel>
</template>

<script setup lang="ts">
/*
Mentoring panel: renders only useAccount.myTasks.mentored; owns the tabs and the current page slice.
Usage example:
  <ProfileMentoring :tasks="myTasks" :tabs="mentorTabs" :active="activeMentorTab"
    :items="mentorSlice" :page="mentorPageSafe" :page-count="mentorPageCount"
    :project-count="mentoredProjectCount" :empty-text="mentorEmptyText"
    :task-href="taskHref" @select="selectMentorTab" @page="goMentorPage" />
*/
import {NuxtLink} from '#components';
import {EmptyState, List, ListRow, Tab, TabList, TabPanel, Tabs, Tag} from 'endfield-ui';
import type {TaskItem} from '~~/shared/types';
import type {MyTasks} from '~/composables/useAccount';
import type {ProfileTaskTab} from './useProfile';
import ProfilePanel from './ProfilePanel.vue';
import {statusVariant} from '~/components/tasks/task-status';

defineProps<{
  tasks: MyTasks;                        // all of the viewer's tasks, used for the header count
  tabs: ProfileTaskTab[];                // all mentored / completed
  active: ProfileTaskTab;                // current tab
  items: TaskItem[];                     // current page slice
  page: number;                          // current page (already clamped to the valid range)
  pageCount: number;                     // total pages
  projectCount: number;                  // project count shown in the header pill
  emptyText: string;                     // no rows on this page / no mentored tasks at all
  taskHref: (task: TaskItem) => string;  // task plaza anchor
}>();

const emit = defineEmits<{select: [id: string]; page: [delta: number]}>();
const {t, localized} = useI18n();
const isExternal = (href: string) => /^https?:\/\//.test(href);
</script>

<style scoped>
.dossier-mentoring__tabs {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  padding: 0.75rem 1rem 0;
}

.dossier-mentoring__count {
  margin-left: 0.5rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-micro);
  opacity: 0.65;
}

.dossier-mentoring__panel {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  padding: 0.5rem 1rem 0.25rem;
}

.dossier-mentoring__panel > :deep(.ef-empty-state) {
  margin: auto;
}

.dossier-mentoring__list :deep(.ef-list-row__title) {
  white-space: normal;
  overflow: visible;
  text-overflow: clip;
  overflow-wrap: anywhere;
}

.dossier-mentoring__number {
  font-family: var(--ef-font-mono);
  font-size: var(--ef-text-xs);
  color: var(--ef-accent-ink);
  min-width: 3.25rem;
}

.dossier-mentoring__title {
  font-size: var(--ef-text-sm);
}

.dossier-mentoring__peer {
  font-family: var(--ef-font-tech);
}

.dossier-mentoring__end {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  flex-wrap: wrap;
  justify-content: flex-end;
}

@media (max-width: 560px) {
  .dossier-mentoring__number {
    min-width: 0;
  }

  .dossier-mentoring__end {
    flex-direction: column;
    align-items: flex-end;
  }
}
</style>
