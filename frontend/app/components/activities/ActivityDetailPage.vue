<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Standalone Activity / Joint Program detail view: full-page layout with shareable URL, QR code generator,
KPI metrics, rendered program brief and 2-column ordered sub-task checklist.
-->
<template>
  <div class="activity-page">
    <nav class="activity-page__crumb" :aria-label="t('projects.breadcrumb')">
      <NuxtLink to="/activities/">{{ t('nav.activities') }}</NuxtLink>
      <span aria-hidden="true">/</span>
      <span>#{{ group.number }}</span>
    </nav>

    <section class="activity-hero">
      <div class="activity-hero__main">
        <div class="activity-hero__badges">
          <Tag variant="accent">{{ localized(taskCopy.groupPartnerBadge) }}</Tag>
          <Tag variant="outline" numeric>#{{ group.number }}</Tag>
          <Tag v-if="levelRangeLabel" variant="outline" numeric>{{ levelRangeLabel }}</Tag>
          <Tag v-if="group.year" variant="muted" numeric>{{ group.year }}</Tag>
          <Tag v-for="project in group.projects" :key="project" variant="outline">{{ projectName(project) }}</Tag>
        </div>

        <div v-if="group.host" class="activity-hero__host">
          <span class="activity-hero__host-label">{{ localized(taskCopy.groupHostLabel) }}</span>
          <strong>{{ group.host }}</strong>
        </div>

        <h1 class="activity-hero__title">{{ groupTitle }}</h1>
        <p v-if="group.summary" class="activity-hero__summary">{{ group.summary }}</p>

        <dl v-if="group.audience || group.hardware" class="activity-hero__facts">
          <div v-if="group.audience" class="activity-hero__fact">
            <dt class="activity-hero__meta-label">{{ localized(copy.audienceLabel) }}</dt>
            <dd class="activity-hero__fact-value">{{ group.audience }}</dd>
          </div>
          <div v-if="group.hardware" class="activity-hero__fact">
            <dt class="activity-hero__meta-label">{{ localized(copy.hardwareLabel) }}</dt>
            <dd class="activity-hero__fact-value">{{ group.hardware }}</dd>
          </div>
        </dl>

        <div v-if="group.mentorDetails.length" class="activity-hero__mentors">
          <span class="activity-hero__meta-label">{{ t('tasks.card.mentor') }}</span>
          <a
            v-for="mentor in group.mentorDetails"
            :key="mentor.login"
            :href="mentor.url"
            target="_blank"
            rel="noopener noreferrer"
            class="activity-hero__mentor"
          >
            <Avatar :name="mentor.login" :src="mentor.avatarUrl" size="sm" alt="" />
            <span>@{{ mentor.login }}</span>
          </a>
        </div>

        <div class="activity-hero__actions">
          <Button variant="action" size="sm" :as="NuxtLink" :to="`/tasks/?group=${group.number}`">
            {{ localized(copy.openInPlaza) }}
          </Button>
          <Button variant="control" size="sm" :href="group.url" target="_blank" rel="noopener noreferrer">
            {{ localized(taskCopy.openGroupGithub) }}
          </Button>
        </div>

        <div v-if="communityLinks.length" class="activity-hero__community">
          <span class="activity-hero__community-label">{{ localized(copy.communityTitle) }}</span>
          <div class="activity-hero__community-links">
            <a
              v-for="link in communityLinks"
              :key="link.href"
              :href="link.href"
              target="_blank"
              rel="noopener noreferrer"
              class="activity-hero__community-link"
            >
              <span>{{ link.label }}</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </div>

      <aside class="activity-qr" :aria-label="localized(copy.shareTitle)">
        <div class="activity-qr__head">
          <span class="activity-qr__title">{{ localized(copy.shareTitle) }}</span>
          <span class="activity-qr__hint">{{ localized(copy.shareHint) }}</span>
        </div>
        <div class="activity-qr__frame">
          <img v-if="qrDataUrl" :src="qrDataUrl" :alt="localized(copy.qrAlt)" width="168" height="168" />
          <div v-else class="activity-qr__placeholder" aria-hidden="true">QR</div>
        </div>
        <div class="activity-qr__url" :title="shareUrl">{{ shareUrl }}</div>
        <div class="activity-qr__actions">
          <Button variant="control" size="sm" @click="copyLink">
            {{ copied ? localized(copy.copied) : localized(copy.copyLink) }}
          </Button>
          <Button v-if="qrDataUrl" variant="text" size="sm" :href="qrDataUrl" :download="`mfcp-activity-${group.number}.png`">
            {{ localized(copy.downloadQr) }}
          </Button>
        </div>
      </aside>
    </section>

    <section class="activity-stats">
      <div class="activity-stats__grid">
        <div class="activity-stat">
          <span class="activity-stat__label">{{ localized(taskCopy.groupTotal) }}</span>
          <strong class="activity-stat__value">{{ group.stats.total }}</strong>
        </div>
        <div class="activity-stat activity-stat--accent">
          <span class="activity-stat__label">{{ localized(taskCopy.groupReady) }}</span>
          <strong class="activity-stat__value">{{ group.stats.ready }}</strong>
        </div>
        <div class="activity-stat">
          <span class="activity-stat__label">{{ localized(taskCopy.groupClaimed) }}</span>
          <strong class="activity-stat__value">{{ group.stats.claimed }}</strong>
        </div>
        <div class="activity-stat">
          <span class="activity-stat__label">{{ localized(taskCopy.groupCompleted) }}</span>
          <strong class="activity-stat__value">{{ group.stats.completed }}</strong>
        </div>
      </div>

      <div class="activity-stats__progress">
        <div class="activity-stats__bar" role="progressbar" :aria-valuenow="progressPercent" aria-valuemin="0" aria-valuemax="100">
          <span class="activity-stats__bar-fill" :style="{width: `${progressPercent}%`}" />
        </div>
        <span class="activity-stats__bar-text">{{ group.stats.completed }} / {{ group.stats.total }} ({{ progressPercent }}%)</span>
        <Tag v-if="group.stats.blocked > 0" variant="muted" size="sm" numeric>
          {{ localized(taskCopy.groupBlocked) }} {{ group.stats.blocked }}
        </Tag>
      </div>
    </section>

    <Panel v-if="group.bodyHtml" class="activity-brief">
      <PanelHeader variant="line">{{ localized(copy.briefTitle) }}</PanelHeader>
      <PanelBody>
        <ProseBody :html="group.bodyHtml" :lang="bodyLang" />
      </PanelBody>
    </Panel>

    <Panel class="activity-subtasks">
      <PanelHeader variant="line">{{ localized(taskCopy.groupSubtasksTitle) }}</PanelHeader>
      <PanelBody>
        <ul v-if="subtasks.length" class="activity-subtasks__grid">
          <li v-for="(task, index) in subtasks" :key="task.number" class="activity-subtasks__item">
            <span class="activity-subtasks__step">{{ index + 1 }}</span>
            <div class="activity-subtasks__main">
              <button type="button" class="activity-subtasks__link" @click="activeTaskNumber = task.number">
                <span class="activity-subtasks__num">#{{ task.number }}</span>
                <span>{{ task.displayTitle }}</span>
              </button>
              <div class="activity-subtasks__tags">
                <Tag :variant="statusVariant(task.status)" size="sm">{{ t(`tasks.status.${task.status}`) }}</Tag>
                <Tag v-if="task.level !== null" variant="outline" size="sm">L{{ task.level }}</Tag>
                <Tag v-if="task.isBlocked" variant="muted" size="sm">
                  {{ localized(taskCopy.blockedBadge) }} {{ blockedRefText(task) }}
                </Tag>
              </div>
            </div>
          </li>
        </ul>
        <p v-else class="activity-subtasks__empty">{{ localized(taskCopy.groupNoSubtasks) }}</p>
      </PanelBody>
    </Panel>

    <TaskDetail
      :active-task="activeTask"
      :project-name="projectName"
      @close="activeTaskNumber = null"
      @open-task="num => (activeTaskNumber = num)"
    />
  </div>
</template>

<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue';
import {NuxtLink} from '#components';
import QRCode from 'qrcode';
import {Avatar, Button, Panel, PanelBody, PanelHeader, Tag} from 'endfield-ui';
import type {TaskGroupItem, TaskItem} from '~~/shared/types';
import ProseBody from '~/components/content/ProseBody.vue';
import TaskDetail from '~/components/tasks/TaskDetail.vue';
import {statusVariant} from '~/components/tasks/task-status';
import {taskCopy} from '~/components/tasks/tasks-copy';
import {communityUrl, qqGroups, siteUrl} from '@mfcp/content';

const props = defineProps<{
  group: TaskGroupItem;
  subtasks: TaskItem[];
  projectName: (id: string) => string;
}>();

const {t, localized, locale} = useI18n();

const copy = {
  openInPlaza: {zh: '前往任务广场认领', en: 'Claim in Task Plaza'},
  shareTitle: {zh: '扫码直达本活动页', en: 'Scan to open'},
  shareHint: {zh: '支持微信 / 浏览器扫码分享', en: 'Direct shareable activity link'},
  qrAlt: {zh: '活动页面二维码', en: 'Activity page QR code'},
  copyLink: {zh: '复制链接', en: 'Copy link'},
  copied: {zh: '已复制', en: 'Copied'},
  downloadQr: {zh: '下载二维码', en: 'Download QR'},
  communityTitle: {zh: '交流与答疑群', en: 'Community & Q&A groups'},
  briefTitle: {zh: '活动说明与任务方向', en: 'Program overview'},
  audienceLabel: {zh: '面向对象', en: 'Audience'},
  hardwareLabel: {zh: '开发板申请', en: 'Hardware'},
};

const communityLinks = computed(() => {
  if (props.group.communityLinks?.length) return props.group.communityLinks;
  const html = props.group.bodyHtml ?? '';
  const match = html.match(/<li>[\s\S]*?(?:交流与答疑群|交流群)[\s\S]*?<\/li>/i);
  if (match) {
    const links: Array<{label: string; href: string}> = [];
    const anchorRe = /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
    let m: RegExpExecArray | null;
    while ((m = anchorRe.exec(match[0])) !== null) {
      const href = m[1]?.replaceAll('&amp;', '&').trim();
      const label = m[2]?.replace(/<[^>]+>/g, '').trim();
      if (href && label) links.push({label, href});
    }
    if (links.length) return links;
  }
  const centralQq = qqGroups.find(item => item.id === 'central');
  return [
    ...(centralQq ? [{label: locale.value === 'en' ? 'MFCP Central China QQ' : 'MFCP 华中交流群（QQ）', href: centralQq.url}] : []),
    {label: locale.value === 'en' ? 'MFCP Feishu Group' : 'MFCP 飞书交流群', href: communityUrl},
  ];
});

const groupTitle = computed(() =>
  props.group.titleI18n ? localized(props.group.titleI18n) : props.group.displayTitle,
);

const levelRangeLabel = computed(() => {
  const range = props.group.levelRange;
  if (!range) return '';
  return range[0] === range[1] ? `L${range[0]}` : `L${range[0]}–L${range[1]}`;
});

const progressPercent = computed(() => {
  if (!props.group.stats.total) return 0;
  return Math.round((props.group.stats.completed / props.group.stats.total) * 100);
});

const bodyLang = computed(() => (locale.value === 'en' ? 'en' : 'zh-CN'));

const shareUrl = computed(() => {
  const base = siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`;
  return `${base}activities/${props.group.number}/`;
});

const qrDataUrl = ref('');
const copied = ref(false);
const activeTaskNumber = ref<number | null>(null);

const activeTask = computed<TaskItem | null>(() =>
  activeTaskNumber.value === null
    ? null
    : props.subtasks.find(item => item.number === activeTaskNumber.value) ?? null,
);

function blockedRefText(task: TaskItem) {
  const openDeps = (task.blockedBy ?? []).filter(dep => dep.status !== 'completed');
  return openDeps.map(dep => `#${dep.number}`).join(', ');
}

async function generateQr() {
  if (!import.meta.client) return;
  try {
    qrDataUrl.value = await QRCode.toDataURL(shareUrl.value, {
      width: 240,
      margin: 2,
      color: {dark: '#141414', light: '#ffffff'},
    });
  } catch {
    qrDataUrl.value = '';
  }
}

async function copyLink() {
  if (!import.meta.client || !navigator.clipboard) return;
  try {
    await navigator.clipboard.writeText(shareUrl.value);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch {
    copied.value = false;
  }
}

onMounted(generateQr);
watch(shareUrl, generateQr);
</script>

<style scoped lang="scss">
.activity-page {
  width: min(100%, 76rem);
  margin: 0 auto;
  padding: 1.75rem 1.25rem 4rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.activity-page__crumb {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);

  a {
    color: var(--ef-ink);
    text-decoration: none;

    &:hover {
      color: var(--ef-accent-ink);
      text-decoration: underline;
    }
  }
}

.activity-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 15.5rem;
  gap: 1.5rem;
  padding: 1.5rem;
  background: var(--ef-surface);
  border: 1px solid var(--ef-line-strong);
  border-left: 4px solid var(--ef-accent);
}

.activity-hero__main {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  min-width: 0;
}

.activity-hero__badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
}

.activity-hero__host {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-accent-ink);
}

.activity-hero__host-label,
.activity-hero__meta-label {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.activity-hero__title {
  margin: 0;
  font-size: clamp(1.5rem, 2.8vw, 2.15rem);
  font-weight: 800;
  line-height: 1.25;
  color: var(--ef-ink);
}

.activity-hero__summary {
  margin: 0;
  font-size: var(--ef-text-sm);
  line-height: 1.65;
  color: var(--ef-ink-secondary);
}

.activity-hero__facts {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin: 0;
  padding: 0.625rem 0.75rem;
  background: var(--ef-surface-sunken);
  border: 1px solid var(--ef-line);
}

.activity-hero__fact {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem;
  font-size: var(--ef-text-xs);
  line-height: 1.5;
}

.activity-hero__fact-value {
  margin: 0;
  color: var(--ef-ink);
}

.activity-hero__mentors {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.activity-hero__mentor {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink);
  text-decoration: none;

  &:hover {
    color: var(--ef-accent-ink);
    text-decoration: underline;
  }
}

.activity-hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.25rem;
}

.activity-hero__community {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 0.5rem;
  padding-top: 0.875rem;
  border-top: 1px solid var(--ef-line);
}

.activity-hero__community-label {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.activity-hero__community-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.activity-hero__community-link {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem 0.75rem;
  font-size: var(--ef-text-xs);
  font-weight: 600;
  color: var(--ef-ink);
  background: var(--ef-surface-sunken);
  border: 1px solid var(--ef-line-strong);
  text-decoration: none;
  transition: border-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard);

  &:hover {
    border-color: var(--ef-accent);
    color: var(--ef-accent-ink);
  }
}

.activity-qr {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.625rem;
  padding: 1rem;
  background: var(--ef-surface-sunken);
  border: 1px solid var(--ef-line);
  text-align: center;
}

.activity-qr__head {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.activity-qr__title {
  font-size: var(--ef-text-sm);
  font-weight: 700;
  color: var(--ef-ink);
}

.activity-qr__hint {
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.activity-qr__frame {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 10.5rem;
  height: 10.5rem;
  padding: 0.375rem;
  background: #ffffff;
  border: 1px solid var(--ef-line-strong);

  img {
    display: block;
    width: 100%;
    height: 100%;
  }
}

.activity-qr__placeholder {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  color: #666666;
}

.activity-qr__url {
  width: 100%;
  font-family: var(--ef-font-tech);
  font-size: 0.7rem;
  color: var(--ef-ink-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.activity-qr__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.375rem;
}

.activity-stats {
  background: var(--ef-surface);
  border: 1px solid var(--ef-line);
}

.activity-stats__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-bottom: 1px solid var(--ef-line);
}

.activity-stat {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  padding: 0.875rem 1.25rem;
  border-right: 1px solid var(--ef-line);

  &:last-child {
    border-right: 0;
  }
}

.activity-stat__label {
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.activity-stat__value {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-2xl);
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink);
}

.activity-stat--accent .activity-stat__value {
  color: var(--ef-accent-ink);
}

.activity-stats__progress {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1.25rem;
}

.activity-stats__bar {
  flex: 1;
  height: 0.375rem;
  background: var(--ef-line);
  overflow: hidden;
}

.activity-stats__bar-fill {
  display: block;
  height: 100%;
  background: var(--ef-gain);
}

.activity-stats__bar-text {
  flex: none;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink-secondary);
}

.activity-subtasks__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr));
  gap: 0.75rem 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.activity-subtasks__item {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 0.75rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-sunken);
}

.activity-subtasks__step {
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

.activity-subtasks__main {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 0.375rem;
}

.activity-subtasks__link {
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

.activity-subtasks__num {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.activity-subtasks__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.activity-subtasks__empty {
  margin: 0;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

@media (max-width: 860px) {
  .activity-hero {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 640px) {
  .activity-stats__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .activity-stat {
    border-bottom: 1px solid var(--ef-line);
  }
}
</style>
