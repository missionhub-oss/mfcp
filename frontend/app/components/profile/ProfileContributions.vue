<template>
  <!-- Contributions panel: moments, upstream PRs and recognitions newest first; service history sits in a collapsed section -->
  <ProfilePanel
    index="03"
    :title="t('account.section.contributions')"
    :count="items.length"
    :page="page"
    :page-count="pageCount"
    pager-kind="contrib"
    @page="emit('page', $event)"
  >
    <div class="dossier-contributions__body">
      <Timeline v-if="slice.length" class="dossier-contributions__timeline" line="dashed">
        <TimelineItem
          v-for="(item, index) in slice"
          :key="index"
          :status="page === 1 && index === 0 ? 'current' : 'past'"
          :date="formatDate(item.at)"
        >
          <template #title>
            <a class="dossier-contributions__title" :href="item.url" target="_blank" rel="noopener noreferrer">
              {{ itemTitle(item) }} <span aria-hidden="true">↗</span>
            </a>
          </template>
          <div class="dossier-contributions__meta">
            <Tag :variant="kindVariant(item)" size="sm">{{ kindLabel(item) }}</Tag>
            <span v-if="projectName(item)" class="dossier-contributions__project">{{ projectName(item) }}</span>
            <span v-if="itemMeta(item)" class="dossier-contributions__detail">{{ itemMeta(item) }}</span>
          </div>
          <p v-if="itemSummary(item)" class="dossier-contributions__summary">{{ itemSummary(item) }}</p>
        </TimelineItem>
      </Timeline>
      <EmptyState v-else :title="t('account.contributions.none')" :bordered="false" :animate="false" />

      <Accordion v-if="history.length" class="dossier-contributions__history">
        <AccordionItem value="history" :title="text.history" :extra="String(history.length)">
          <Timeline line="solid">
            <TimelineItem v-for="(event, index) in history" :key="`${event.at}-${event.href}-${index}`" :date="formatDate(event.at)">
              <template #title>
                <a class="dossier-contributions__title" :href="event.href" target="_blank" rel="noopener noreferrer">
                  {{ localized(event.title) }} <span aria-hidden="true">↗</span>
                </a>
              </template>
              <div class="dossier-contributions__detail">{{ event.policy }}</div>
            </TimelineItem>
          </Timeline>
        </AccordionItem>
      </Accordion>
    </div>
  </ProfilePanel>
</template>

<script setup lang="ts">
/*
Contributions panel: reads only the mixed list and current page slice prepared by useProfile; it does not decide where the data comes from.
Usage example:
  <ProfileContributions :items="contributions" :slice="contribSlice"
    :page="contribPageSafe" :page-count="contribPageCount" :history="view.person?.history ?? []"
    :is-moment-kind="isMomentKind" :project-name="contributionProject"
    @page="goContribPage" />
*/
import {Accordion, AccordionItem, EmptyState, Tag, Timeline, TimelineItem} from 'endfield-ui';
import type {TagVariant} from 'endfield-ui';
import type {Participant} from '~~/shared/types';
import ProfilePanel from './ProfilePanel.vue';

const props = defineProps<{
  items: Array<Record<string, any>>;                        // all moments, used for the header count
  slice: Array<Record<string, any>>;                        // current page slice
  page: number;                                             // current page (already clamped to the valid range)
  pageCount: number;                                        // total pages
  history: Participant['history'];                          // promotions and registration milestones
  isMomentKind: (item: Record<string, any>) => boolean;     // maintainer/reviewer/contributor
  projectName: (item: Record<string, any>) => string;       // project id to display name
}>();

const emit = defineEmits<{page: [delta: number]}>();
const {t, locale, localized, formatDate} = useI18n();

const text = computed(() => locale.value === 'zh'
  ? {upstreamPr: '上游 PR', milestone: '里程碑', history: '履历记录'}
  : {upstreamPr: 'Upstream PR', milestone: 'Milestone', history: 'Service history'});

const kindLabel = (item: Record<string, any>) => {
  if (item.kind === 'upstream_pr') return text.value.upstreamPr;
  if (item.kind === 'recognition') return t('account.contributions.recognition');
  if (item.kind === 'maintainer' || item.kind === 'reviewer' || item.kind === 'contributor') {
    return t(`account.moment.${item.kind}`);
  }
  return text.value.milestone;
};

const kindVariant = (item: Record<string, any>): TagVariant => {
  if (item.kind === 'maintainer' || item.kind === 'recognition') return 'accent';
  if (item.kind === 'upstream_pr' || item.kind === 'contributor') return 'gain';
  if (item.kind === 'reviewer') return 'outline';
  return 'muted';
};

const itemTitle = (item: Record<string, any>) => {
  if (item.kind === 'upstream_pr') return `${item.repository}#${item.number}`;
  if (item.kind === 'recognition') return item.reason;
  return localized(item.title);
};

const itemMeta = (item: Record<string, any>) => {
  if (item.kind === 'upstream_pr') {
    return `${t('account.contributions.taskRef')} #${item.issue} · L${item.difficulty} · +${item.points} XP`;
  }
  if (item.kind === 'recognition') return `+${item.points} XP`;
  return '';
};

const itemSummary = (item: Record<string, any>) =>
  props.isMomentKind(item) && item.summary ? localized(item.summary) : '';
</script>

<style scoped>
.dossier-contributions__body {
  padding: 0.85rem 1rem 1rem;
}

.dossier-contributions__timeline :deep(.ef-timeline__title) {
  font-size: var(--ef-text-sm);
  line-height: 1.45;
}

.dossier-contributions__title {
  color: var(--ef-ink);
  text-decoration: none;
}

.dossier-contributions__title:hover {
  color: var(--ef-accent-ink);
}

.dossier-contributions__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.6rem;
  margin-top: 0.4rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.dossier-contributions__project {
  color: var(--ef-accent-ink);
}

.dossier-contributions__detail {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-tertiary);
}

.dossier-contributions__summary {
  margin: 0.4rem 0 0;
  font-size: var(--ef-text-xs);
  line-height: 1.55;
  color: var(--ef-ink-secondary);
}

.dossier-contributions__history {
  margin-top: 0.75rem;
  border-top: 1px solid var(--ef-line);
}

.dossier-contributions__history :deep(.ef-accordion) {
  border-top: 0;
}
</style>
