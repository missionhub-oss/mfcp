<!--
Task detail dialog: the full task view opened by the #task-<n> deep link or a "Details" button.
Rendered by Tasks.vue; the endfield Dialog open state follows activeTask, and closing, Esc or a backdrop click emits close to the parent.
Usage:
  <TaskDetail :active-task="activeTask" :project-name="projectName" @close="closeTaskDetail" />
-->
<template>
  <Dialog
    id="task-detail-dialog"
    size="md"
    :open="Boolean(activeTask)"
    :title="activeTask?.displayTitle || ''"
    :close-label="t('tasks.detail.close')"
    @update:open="onOpenChange"
  >
    <template #title><span id="task-detail-title">{{ activeTask?.displayTitle }}</span></template>

    <template v-if="activeTask">
      <!-- Badges: status, number, level, year, projects, tags -->
      <div id="task-detail-badges" class="task-detail__badges">
        <Tag :variant="statusVariant(activeTask.status)">{{ t(`tasks.status.${activeTask.status}`) }}</Tag>
        <Tag variant="outline" numeric>#{{ activeTask.number }}</Tag>
        <Tag v-if="activeTask.level !== null" variant="outline">L{{ activeTask.level }}</Tag>
        <Tag v-else variant="muted">{{ t('tasks.filter.pendingLevel') }}</Tag>
        <Tag v-if="activeTask.year" variant="muted" numeric>{{ activeTask.year }}</Tag>
        <Tag v-for="project in activeTask.projects" :key="project" variant="outline">{{ projectName(project) }}</Tag>
        <Tag v-for="tag in activeTask.tagDetails" :key="tag.id" variant="muted">{{ localized(tag.label) }}</Tag>
      </div>

      <!-- Meta: assignee, mentor, author, dates, discussion count -->
      <Panel class="task-detail__record">
        <PanelHeader variant="line">{{ localized(taskCopy.recordTitle) }}</PanelHeader>
        <PanelRows id="task-detail-meta">
          <PanelRow v-if="activeTask.groupNumber" :label="localized(taskCopy.groupLabel)">
            <button type="button" class="task-detail__rel-link" @click="emit('openGroup', activeTask.groupNumber)">
              #{{ activeTask.groupNumber }} {{ activeTask.groupTitle }}
            </button>
          </PanelRow>
          <PanelRow v-if="activeTask.blockedBy?.length" :label="localized(taskCopy.blockedByLabel)">
            <span class="task-detail__rels">
              <button
                v-for="dep in activeTask.blockedBy"
                :key="`blocked-by-${dep.number}`"
                type="button"
                class="task-detail__rel-chip"
                @click="emit('openTask', dep.number)"
              >
                <span class="task-detail__rel-num">#{{ dep.number }}</span>
                <span>{{ dep.title }}</span>
                <Tag :variant="statusVariant(dep.status)" size="sm">{{ t(`tasks.status.${dep.status}`) }}</Tag>
              </button>
            </span>
          </PanelRow>
          <PanelRow v-if="activeTask.blocking?.length" :label="localized(taskCopy.blockingLabel)">
            <span class="task-detail__rels">
              <button
                v-for="dep in activeTask.blocking"
                :key="`blocking-${dep.number}`"
                type="button"
                class="task-detail__rel-chip"
                @click="emit('openTask', dep.number)"
              >
                <span class="task-detail__rel-num">#{{ dep.number }}</span>
                <span>{{ dep.title }}</span>
                <Tag :variant="statusVariant(dep.status)" size="sm">{{ t(`tasks.status.${dep.status}`) }}</Tag>
              </button>
            </span>
          </PanelRow>
          <PanelRow v-if="activeTask.assignees.length" :label="t('tasks.card.assignee')">
            <span class="task-detail__people">
              <a v-for="person in activeTask.assignees" :key="person.login" :href="person.url" target="_blank" rel="noopener noreferrer">
                <Avatar :name="person.login" :src="person.avatarUrl" size="sm" alt="" />
                <span>@{{ person.login }}</span>
              </a>
            </span>
          </PanelRow>
          <PanelRow v-if="activeTask.mentorDetails.length" :label="t('tasks.card.mentor')">
            <span class="task-detail__people">
              <a v-for="mentor in activeTask.mentorDetails" :key="mentor.login" :href="mentor.url" target="_blank" rel="noopener noreferrer">
                <Avatar :name="mentor.login" :src="mentor.avatarUrl" size="sm" alt="" />
                <span>@{{ mentor.login }}</span>
              </a>
            </span>
          </PanelRow>
          <PanelRow v-if="activeTask.author?.login" :label="t('tasks.detail.author')">
            <strong>@{{ activeTask.author.login }}</strong>
          </PanelRow>
          <PanelRow v-if="activeTask.createdAt" :label="t('tasks.detail.created')">
            <span>{{ formatDate(activeTask.createdAt) }}</span>
          </PanelRow>
          <PanelRow v-if="activeTask.updatedAt" :label="t('tasks.card.updated')">
            <span>{{ formatDate(activeTask.updatedAt) }}</span>
          </PanelRow>
          <PanelRow :label="localCopy.discussion[locale]">
            <strong>{{ activeTask.comments }}</strong>
          </PanelRow>
        </PanelRows>
      </Panel>

      <div v-if="activeTask.isBlocked" id="task-detail-blocked-hint" class="task-detail__claim">
        <Alert tone="warning">{{ localized(taskCopy.blockedHint) }}</Alert>
      </div>

      <div v-if="activeTask.status === 'available'" id="task-detail-claim-hint" class="task-detail__claim">
        <Alert tone="info">{{ t('tasks.detail.claimHint') }}</Alert>
      </div>

      <!-- Body comes from the build snapshot, or from GitHub content sanitized by sanitizeLiveHtml during live sync -->
      <ProseBody id="task-detail-body" class="task-detail__body" :html="detailBodyHtml" :lang="bodyLang" />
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
  </Dialog>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {Alert, Avatar, Button, Dialog, Panel, PanelHeader, PanelRow, PanelRows, Tag} from 'endfield-ui';
import type {TaskItem} from '~~/shared/types';
import ProseBody from '~/components/content/ProseBody.vue';
import {repositoryUrl} from '~/utils/content';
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

const {t, localized, formatDate, locale} = useI18n();

// --- Local microcopy: the record row counts the discussion, not the card's comment label ---
const localCopy = {
  discussion: {zh: '讨论', en: 'Comments'},
};

const detailBodyHtml = computed(() => {
  if (!props.activeTask) return '';
  return props.activeTask.bodyHtml || `<p>${escapeHtml(t('tasks.detail.noBody'))}</p>`;
});

const bodyLang = computed(() => locale.value === 'en' ? 'en' : 'zh-CN');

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

.task-detail__record {
  margin-bottom: 1rem;
}

.task-detail__people {
  display: inline-flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.5rem;

  a {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    color: var(--ef-ink);
    text-decoration: none;

    :deep(.ef-avatar) {
      border: 1px solid var(--ef-line);
    }

    &:hover {
      color: var(--ef-accent-ink);
      text-decoration: underline;
      text-underline-offset: 0.2em;
    }

    &:focus-visible {
      outline: 2px solid var(--ef-focus);
      outline-offset: 2px;
    }
  }
}

.task-detail__claim {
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
}

.task-detail__rels {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.375rem;
}

.task-detail__rel-chip {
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
}

.task-detail__rel-num {
  font-family: var(--ef-font-tech);
  color: var(--ef-ink-secondary);
}

/* Body layout only; the reading rhythm lives in ProseBody */
.task-detail__body {
  margin-top: 0.25rem;
}

/* GitHub HTML has no scroll wrapper around tables, so the table itself scrolls inside the narrower dialog */
.task-detail__body :deep(table) {
  display: block;
  min-width: 0;
  overflow-x: auto;
}
</style>
