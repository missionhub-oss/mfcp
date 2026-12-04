<!--
Task detail dialog: the full task view opened by the #task-<n> deep link or a "Details" button.
Rendered by Tasks.vue; the endfield Dialog open state follows activeTask, and closing, Esc or a backdrop click emits close to the parent.
Usage:
  <TaskDetail :active-task="activeTask" :project-name="projectName" @close="closeTaskDetail" />
-->
<template>
  <Dialog
    id="task-detail-dialog"
    size="lg"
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

      <!-- Meta: assignee, mentor, author, dates, comment count -->
      <Panel class="task-detail__record">
        <PanelHeader variant="line">{{ localized(taskCopy.recordTitle) }}</PanelHeader>
        <PanelRows id="task-detail-meta">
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
          <PanelRow :label="t('tasks.card.comments')">
            <strong>{{ activeTask.comments }}</strong>
          </PanelRow>
        </PanelRows>
      </Panel>

      <div v-if="activeTask.status === 'available'" id="task-detail-claim-hint" class="task-detail__claim">
        <Alert tone="info">{{ t('tasks.detail.claimHint') }}</Alert>
      </div>

      <!-- Body comes from the build snapshot, or from GitHub content sanitized by sanitizeLiveHtml during live sync -->
      <div id="task-detail-body" class="task-detail__body" v-html="detailBodyHtml" />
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
import {repositoryUrl} from '~/utils/content';
import {escapeHtml} from './task-html';
import {statusVariant} from './task-status';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  activeTask: TaskItem | null;
  projectName: (id: string) => string;
}>();

const emit = defineEmits<{close: []}>();

const {t, localized, formatDate} = useI18n();

const detailBodyHtml = computed(() => {
  if (!props.activeTask) return '';
  return props.activeTask.bodyHtml || `<p>${escapeHtml(t('tasks.detail.noBody'))}</p>`;
});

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

/* The body is HTML rendered by GitHub; this is the only place that adds endfield token typography */
.task-detail__body {
  margin-top: 0.25rem;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
  line-height: 1.7;
  overflow-wrap: anywhere;

  :deep(h1),
  :deep(h2),
  :deep(h3),
  :deep(h4),
  :deep(h5),
  :deep(h6) {
    margin: 1.5rem 0 0.5rem;
    color: var(--ef-ink);
    font-weight: 700;
    line-height: 1.3;
  }

  :deep(h1),
  :deep(h2) {
    font-size: var(--ef-text-xl);
  }

  :deep(h3),
  :deep(h4) {
    font-size: var(--ef-text-base);
  }

  :deep(p),
  :deep(ul),
  :deep(ol) {
    margin: 0.5rem 0;
  }

  :deep(ul),
  :deep(ol) {
    padding-left: 1.25rem;
  }

  :deep(li + li) {
    margin-top: 0.25rem;
  }

  :deep(a) {
    color: var(--ef-accent-ink);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  :deep(code) {
    border: 1px solid var(--ef-line);
    background: var(--ef-surface-sunken);
    padding: 0.0625rem 0.25rem;
    font-family: var(--ef-font-mono);
    font-size: 0.9em;
    color: var(--ef-ink);
  }

  :deep(pre) {
    max-width: 100%;
    overflow-x: auto;
    border: 1px solid var(--ef-line);
    background: var(--ef-surface-sunken);
    padding: 0.75rem;
    line-height: 1.6;

    code {
      border: 0;
      background: transparent;
      padding: 0;
    }
  }

  :deep(blockquote) {
    margin: 0.75rem 0;
    border-left: 3px solid var(--ef-line-strong);
    padding-left: 0.75rem;
    color: var(--ef-ink-tertiary);
  }

  :deep(table) {
    display: block;
    max-width: 100%;
    overflow-x: auto;
    border-collapse: collapse;
  }

  :deep(th),
  :deep(td) {
    border: 1px solid var(--ef-line);
    padding: 0.375rem 0.5rem;
    text-align: left;
  }

  :deep(th) {
    background: var(--ef-surface-sunken);
    color: var(--ef-ink);
    font-weight: 600;
  }

  :deep(img) {
    max-width: 100%;
    height: auto;
  }

  :deep(hr) {
    border: 0;
    border-top: 1px solid var(--ef-line);
    margin: 1rem 0;
  }
}
</style>
