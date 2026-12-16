<!--
Task group detail dialog: shows a Group issue's milestone brief, progress, ordered sub-tasks (clicking any jumps to #task-N)
and rendered Markdown body. Opened via #group-N deep link or a Group brief button.
Usage:
  <TaskGroupDetail :active-group="activeGroup" :subtasks="activeGroupTasks" :project-name="projectName"
    @close="closeGroupDetail" @open-task="openTaskDetail" />
-->
<template>
  <Dialog
    id="task-group-detail-dialog"
    size="lg"
    :open="Boolean(activeGroup)"
    :title="activeGroupTitle"
    :close-label="t('tasks.detail.close')"
    @update:open="onOpenChange"
  >
    <template #title><span id="task-group-detail-title">{{ activeGroupTitle }}</span></template>

    <template v-if="activeGroup">
      <div class="group-detail__badges">
        <Tag variant="accent">{{ activeGroup.category === 'partner' ? localized(taskCopy.groupPartnerBadge) : 'GROUP' }}</Tag>
        <Tag variant="outline" numeric>#{{ activeGroup.number }}</Tag>
        <Tag v-if="levelRangeLabel" variant="outline" numeric>{{ levelRangeLabel }}</Tag>
        <Tag v-if="activeGroup.year" variant="muted" numeric>{{ activeGroup.year }}</Tag>
        <Tag v-for="project in activeGroup.projects" :key="project" variant="outline">{{ projectName(project) }}</Tag>
      </div>

      <Panel class="group-detail__record">
        <PanelHeader variant="line">{{ localized(taskCopy.groupRecordTitle) }}</PanelHeader>
        <PanelRows>
          <PanelRow v-if="activeGroup.host" :label="localized(taskCopy.groupHostLabel)">
            <strong>{{ activeGroup.host }}</strong>
          </PanelRow>
          <PanelRow :label="localized(taskCopy.groupProgress)">
            <strong>{{ activeGroup.stats.completed }} / {{ activeGroup.stats.total }}</strong>
          </PanelRow>
          <PanelRow :label="localized(taskCopy.groupReady)">
            <strong>{{ activeGroup.stats.ready }}</strong>
          </PanelRow>
          <PanelRow v-if="activeGroup.stats.blocked > 0" :label="localized(taskCopy.groupBlocked)">
            <strong>{{ activeGroup.stats.blocked }}</strong>
          </PanelRow>
          <PanelRow v-if="activeGroup.mentorDetails.length" :label="t('tasks.card.mentor')">
            <span class="group-detail__people">
              <a
                v-for="mentor in activeGroup.mentorDetails"
                :key="mentor.login"
                :href="mentor.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Avatar :name="mentor.login" :src="mentor.avatarUrl" size="sm" alt="" />
                <span>@{{ mentor.login }}</span>
              </a>
            </span>
          </PanelRow>
          <PanelRow v-if="activeGroup.updatedAt" :label="t('tasks.card.updated')">
            <span>{{ formatDate(activeGroup.updatedAt) }}</span>
          </PanelRow>
        </PanelRows>
      </Panel>

      <ProseBody v-if="activeGroup.bodyHtml" class="group-detail__body" :html="activeGroup.bodyHtml" :lang="bodyLang" />

      <Panel class="group-detail__subtasks">
        <PanelHeader variant="line">{{ localized(taskCopy.groupSubtasksTitle) }}</PanelHeader>
        <PanelBody>
          <ul v-if="subtasks.length" class="group-detail__list">
            <li v-for="(task, index) in subtasks" :key="task.number" class="group-detail__item">
              <span class="group-detail__step">{{ index + 1 }}</span>
              <div class="group-detail__item-main">
                <button type="button" class="group-detail__link" @click="emit('openTask', task.number)">
                  <span class="group-detail__num">#{{ task.number }}</span>
                  <span>{{ task.displayTitle }}</span>
                </button>
                <div class="group-detail__item-tags">
                  <Tag :variant="statusVariant(task.status)" size="sm">{{ t(`tasks.status.${task.status}`) }}</Tag>
                  <Tag v-if="task.level !== null" variant="outline" size="sm">L{{ task.level }}</Tag>
                  <template v-if="activeGroup.projects.length > 1">
                    <Tag v-for="project in task.projects" :key="project" variant="muted" size="sm">
                      {{ projectName(project) }}
                    </Tag>
                  </template>
                  <Tag v-if="task.isBlocked" variant="muted" size="sm">
                    {{ localized(taskCopy.blockedBadge) }} {{ blockedRefText(task) }}
                  </Tag>
                </div>
              </div>
            </li>
          </ul>
          <p v-else class="group-detail__empty">{{ localized(taskCopy.groupNoSubtasks) }}</p>
        </PanelBody>
      </Panel>
    </template>

    <template #footer>
      <Button
        variant="action"
        :href="activeGroup?.url || `${repositoryUrl}/issues`"
        target="_blank"
        rel="noopener noreferrer"
      >{{ localized(taskCopy.openGroupGithub) }}</Button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {Avatar, Button, Dialog, Panel, PanelBody, PanelHeader, PanelRow, PanelRows, Tag} from 'endfield-ui';
import type {TaskGroupItem, TaskItem} from '~~/shared/types';
import ProseBody from '~/components/content/ProseBody.vue';
import {repositoryUrl} from '~/utils/content';
import {statusVariant} from './task-status';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  activeGroup: TaskGroupItem | null;
  subtasks: TaskItem[];
  projectName: (id: string) => string;
}>();

const emit = defineEmits<{
  close: [];
  openTask: [number: number];
}>();

const {t, localized, formatDate, locale} = useI18n();

const activeGroupTitle = computed(() => {
  if (!props.activeGroup) return '';
  return props.activeGroup.titleI18n ? localized(props.activeGroup.titleI18n) : props.activeGroup.displayTitle;
});

const levelRangeLabel = computed(() => {
  const range = props.activeGroup?.levelRange;
  if (!range) return '';
  return range[0] === range[1] ? `L${range[0]}` : `L${range[0]}–L${range[1]}`;
});

const bodyLang = computed(() => locale.value === 'en' ? 'en' : 'zh-CN');

function blockedRefText(task: TaskItem) {
  const openDeps = (task.blockedBy ?? []).filter(dep => dep.status !== 'completed');
  return openDeps.map(dep => `#${dep.number}`).join(', ');
}

function onOpenChange(open: boolean) {
  if (!open) emit('close');
}
</script>

<style scoped lang="scss">
.group-detail__badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
  margin-bottom: 1rem;
}

.group-detail__record,
.group-detail__subtasks {
  margin-bottom: 1rem;
}

.group-detail__people {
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
    }
  }
}

.group-detail__list {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.group-detail__item {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding-bottom: 0.625rem;
  border-bottom: 1px solid var(--ef-line);

  &:last-child {
    padding-bottom: 0;
    border-bottom: 0;
  }
}

.group-detail__step {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  border: 1px solid var(--ef-line-strong);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.group-detail__item-main {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 0.375rem;
}

.group-detail__link {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.375rem;
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
  font: inherit;
  font-weight: 600;
  color: var(--ef-ink);
  cursor: pointer;

  &:hover {
    color: var(--ef-accent-ink);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

.group-detail__num {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.group-detail__item-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.group-detail__empty {
  margin: 0;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

.group-detail__body {
  margin-top: 0.25rem;
}
</style>
