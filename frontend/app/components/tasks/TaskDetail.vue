<!--
Task briefing dialog: centered full-scrim Endfield Dialog rendering task facts, themed Markdown section cards
(TaskBriefingBody), and the issue record. Supports standalone Dialog mode (default, used in demos) or embedded body mode
inside Tasks.vue's unified modal.
Usage:
  <TaskDetail :active-task="activeTask" :project-name="projectName" @close="closeDetail" />
-->
<template>
  <Dialog
    v-if="asDialog"
    id="task-detail-dialog"
    class="task-brief-dialog"
    size="lg"
    :initial-focus="false"
    :open="Boolean(activeTask)"
    :title="localized(activeTask?.titleI18n)"
    :close-label="t('tasks.detail.close')"
    @update:open="onOpenChange"
  >
    <template #title><span id="task-detail-title" tabindex="-1">{{ localized(activeTask?.titleI18n) }}</span></template>

    <div v-if="activeTask" class="task-detail__content">
      <div id="task-detail-badges" class="task-detail__badges">
        <Tag :variant="statusVariant(activeTask.status)">{{ t(`tasks.status.${activeTask.status}`) }}</Tag>
        <Tag v-if="needsReview(activeTask)" variant="accent">{{ localized(taskCopy.needsReview) }}</Tag>
        <Tag v-if="activeTask.level !== null" variant="outline">L{{ activeTask.level }}</Tag>
        <Tag v-else variant="muted">{{ t('tasks.filter.pendingLevel') }}</Tag>
        <Tag v-if="activeTask.xp" variant="accent" numeric>+{{ activeTask.xp }} XP</Tag>
        <Tag v-for="project in activeTask.projects" :key="project" variant="outline">{{ projectName(project) }}</Tag>
        <Tag v-if="activeTask.year" variant="muted" numeric>{{ activeTask.year }}</Tag>
        <Tag variant="muted" numeric>#{{ activeTask.number }}</Tag>
      </div>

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

      <TaskBriefingBody
        id="task-detail-body"
        class="task-detail__section"
        :sections="bodySections"
        :fallback-html="emptyBodyHtml"
        :lang="bodyLang"
        :issue-key="activeTask.number"
      />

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
    </div>

    <template #footer>
      <Button
        id="task-detail-github-link"
        variant="action"
        :href="activeTask?.url || `${repositoryUrl}/issues`"
        target="_blank"
        rel="noopener noreferrer"
      ><span id="task-detail-github-label">{{ activeTask?.status === 'available' ? t('tasks.card.claim') : t('tasks.card.openGithub') }}</span></Button>
    </template>
  </Dialog>

  <!-- Embedded body mode when rendered inside Tasks.vue's shared Dialog -->
  <div v-else-if="activeTask" class="task-detail__content">
    <div id="task-detail-badges" class="task-detail__badges">
      <Tag :variant="statusVariant(activeTask.status)">{{ t(`tasks.status.${activeTask.status}`) }}</Tag>
      <Tag v-if="needsReview(activeTask)" variant="accent">{{ localized(taskCopy.needsReview) }}</Tag>
      <Tag v-if="activeTask.level !== null" variant="outline">L{{ activeTask.level }}</Tag>
      <Tag v-else variant="muted">{{ t('tasks.filter.pendingLevel') }}</Tag>
      <Tag v-if="activeTask.xp" variant="accent" numeric>+{{ activeTask.xp }} XP</Tag>
      <Tag v-for="project in activeTask.projects" :key="project" variant="outline">{{ projectName(project) }}</Tag>
      <Tag v-if="activeTask.year" variant="muted" numeric>{{ activeTask.year }}</Tag>
      <Tag variant="muted" numeric>#{{ activeTask.number }}</Tag>
    </div>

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

    <TaskBriefingBody
      id="task-detail-body"
      class="task-detail__section"
      :sections="bodySections"
      :fallback-html="emptyBodyHtml"
      :lang="bodyLang"
      :issue-key="activeTask.number"
    />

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
  </div>
</template>

<script setup lang="ts">
import {computed, nextTick, watch} from 'vue';
import {needsReview} from '@mfcp/shared/task-issue.mjs';
import {Alert, Button, Dialog, Panel, PanelHeader, PanelRow, PanelRows, Tag} from 'endfield-ui';
import type {TaskItem} from '~~/shared/types';
import {repositoryUrl} from '~/utils/content';
import TaskBriefingBody from './TaskBriefingBody.vue';
import TaskPeople from './TaskPeople.vue';
import TaskRelations from './TaskRelations.vue';
import {escapeHtml} from './task-html';
import {statusVariant} from './task-status';
import {taskCopy} from './tasks-copy';

const props = withDefaults(defineProps<{
  activeTask: TaskItem | null;
  projectName: (id: string) => string;
  asDialog?: boolean;
}>(), {
  asDialog: true,
});

const emit = defineEmits<{
  close: [];
  openTask: [number: number];
  openGroup: [number: number];
}>();

const {t, localized, formatDate} = useI18n();
const {sections: bodySections, lang: bodyLang} = useIssueBody(() => props.activeTask);

const hasFacts = computed(() => {
  const task = props.activeTask;
  return Boolean(task && (task.groupNumber || task.blockedBy?.length || task.assignees.length || task.mentorDetails.length));
});

const emptyBodyHtml = computed(() => `<p>${escapeHtml(t('tasks.detail.noBody'))}</p>`);

function onOpenChange(open: boolean) {
  if (!open) emit('close');
}

watch(() => props.activeTask?.number, async (num, prev) => {
  if (!import.meta.client || !num || !prev || num === prev || !props.asDialog) return;
  await nextTick();
  const dialog = document.getElementById('task-detail-dialog');
  const scroller = dialog?.querySelector<HTMLElement>('.ef-dialog__scroll');
  scroller?.scrollTo({top: 0, behavior: 'auto'});
});
</script>

<style scoped lang="scss">
.task-detail__badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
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
</style>
