<!--
Task detail drawer: the full task view opened by the #task-<n> deep link or a task card.
Reading order follows the decision to claim: what blocks it and who to ask, then background, goals and acceptance criteria;
the issue record (author, dates, comments) comes last. The claim button stays visible in the footer.
Usage:
  <TaskDetail :active-task="activeTask" :project-name="projectName" @close="closeDetail" />
-->
<template>
  <Drawer
    id="task-detail-dialog"
    size="xl"
    :open="Boolean(activeTask)"
    :title="localized(activeTask?.titleI18n)"
    :close-label="t('tasks.detail.close')"
    @update:open="onOpenChange"
  >
    <template #title><span id="task-detail-title">{{ localized(activeTask?.titleI18n) }}</span></template>

    <template v-if="activeTask">
      <div id="task-detail-badges" class="task-detail__badges">
        <Tag :variant="statusVariant(activeTask.status)">{{ t(`tasks.status.${activeTask.status}`) }}</Tag>
        <Tag v-if="needsReview(activeTask)" variant="accent">{{ localized(taskCopy.needsReview) }}</Tag>
        <Tag v-if="activeTask.level !== null" variant="outline">L{{ activeTask.level }}</Tag>
        <Tag v-else variant="muted">{{ t('tasks.filter.pendingLevel') }}</Tag>
        <Tag v-for="project in activeTask.projects" :key="project" variant="outline">{{ projectName(project) }}</Tag>
        <Tag v-if="activeTask.year" variant="muted" numeric>{{ activeTask.year }}</Tag>
        <Tag variant="muted" numeric>#{{ activeTask.number }}</Tag>
      </div>

      <!-- What to know before claiming -->
      <Panel v-if="hasFacts" class="task-detail__section">
        <PanelRows>
          <PanelRow v-if="activeTask.groupNumber" :label="localized(taskCopy.groupLabel)">
            <button type="button" class="task-detail__rel-link" @click="emit('openGroup', activeTask.groupNumber)">
              {{ activeTask.groupTitleI18n ? localized(activeTask.groupTitleI18n) : activeTask.groupTitle }}
            </button>
          </PanelRow>
          <PanelRow v-if="activeTask.blockedBy?.length" :label="localized(taskCopy.blockedByLabel)">
            <TaskRelations :relations="activeTask.blockedBy" @open="emit('openTask', $event)" />
          </PanelRow>
          <PanelRow v-if="activeTask.assignees.length" :label="t('tasks.card.assignee')">
            <TaskPeople :people="activeTask.assignees" />
          </PanelRow>
          <PanelRow v-if="activeTask.mentorDetails.length" :label="t('tasks.card.mentor')">
            <TaskPeople :people="activeTask.mentorDetails" />
          </PanelRow>
        </PanelRows>
      </Panel>

      <Alert v-if="activeTask.isBlocked" id="task-detail-blocked-hint" class="task-detail__section" tone="warning">
        {{ localized(taskCopy.blockedHint) }}
      </Alert>
      <Alert v-if="activeTask.status === 'available'" id="task-detail-claim-hint" class="task-detail__section" tone="info">
        {{ t('tasks.detail.claimHint') }}
      </Alert>

      <!-- Body comes from the build snapshot, or from GitHub content sanitized by sanitizeLiveHtml during live sync -->
      <ProseBody id="task-detail-body" class="task-detail__body task-detail__section" :html="detailBodyHtml" :lang="bodyLang" />

      <Panel>
        <PanelHeader variant="line">{{ localized(taskCopy.recordTitle) }}</PanelHeader>
        <PanelRows id="task-detail-meta">
          <PanelRow v-if="activeTask.blocking?.length" :label="localized(taskCopy.blockingLabel)">
            <TaskRelations :relations="activeTask.blocking" @open="emit('openTask', $event)" />
          </PanelRow>
          <PanelRow v-if="activeTask.author?.login" :label="t('tasks.detail.author')">
            <span>@{{ activeTask.author.login }}</span>
          </PanelRow>
          <PanelRow v-if="activeTask.createdAt" :label="t('tasks.detail.created')">
            <span>{{ formatDate(activeTask.createdAt) }}</span>
          </PanelRow>
          <PanelRow v-if="activeTask.updatedAt" :label="t('tasks.card.updated')">
            <span>{{ formatDate(activeTask.updatedAt) }}</span>
          </PanelRow>
          <PanelRow :label="localized(taskCopy.discussion)">
            <span>{{ activeTask.comments }}</span>
          </PanelRow>
        </PanelRows>
      </Panel>
    </template>

    <template #footer>
      <Button
        id="task-detail-github-link"
        variant="action"
        :href="activeTask?.url || `${repositoryUrl}/issues`"
        target="_blank"
        rel="noopener noreferrer"
      ><span id="task-detail-github-label">{{ activeTask?.status === 'available' ? t('tasks.card.claim') : t('tasks.card.openGithub') }}</span></Button>
    </template>
  </Drawer>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {needsReview} from '@mfcp/shared/task-issue.mjs';
import {Alert, Button, Drawer, Panel, PanelHeader, PanelRow, PanelRows, Tag} from 'endfield-ui';
import type {TaskItem} from '~~/shared/types';
import ProseBody from '~/components/content/ProseBody.vue';
import {repositoryUrl} from '~/utils/content';
import TaskPeople from './TaskPeople.vue';
import TaskRelations from './TaskRelations.vue';
import {escapeHtml} from './task-html';
import {statusVariant} from './task-status';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  activeTask: TaskItem | null;
  projectName: (id: string) => string;
}>();

const emit = defineEmits<{
  close: [];
  openTask: [number: number];
  openGroup: [number: number];
}>();

const {t, localized, formatDate} = useI18n();
const {html: bodyHtml, lang: bodyLang} = useIssueBody(() => props.activeTask);

const hasFacts = computed(() => {
  const task = props.activeTask;
  return Boolean(task && (task.groupNumber || task.blockedBy?.length || task.assignees.length || task.mentorDetails.length));
});

const detailBodyHtml = computed(() => bodyHtml.value || `<p>${escapeHtml(t('tasks.detail.noBody'))}</p>`);

function onOpenChange(open: boolean) {
  if (!open) emit('close');
}
</script>

<style scoped lang="scss">
.task-detail__badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
  margin-bottom: 1rem;
}

.task-detail__section {
  margin-bottom: 1rem;
}

.task-detail__rel-link {
  padding: 0;
  border: 0;
  background: transparent;
  font: inherit;
  font-weight: 600;
  color: var(--ef-accent-ink);
  cursor: pointer;
  text-align: right;

  &:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: 2px;
  }
}

/* GitHub HTML has no scroll wrapper around tables, so the table itself scrolls inside the drawer */
.task-detail__body :deep(table) {
  display: block;
  min-width: 0;
  overflow-x: auto;
}
</style>
