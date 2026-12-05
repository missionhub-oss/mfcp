<template>
  <!-- Panel shell: shared endfield header, title count, optional tools area and footer pager -->
  <Panel class="dossier-panel">
    <PanelHeader variant="band" :level="3">
      <span class="dossier-panel__heading">
        <span v-if="index" class="dossier-panel__index" aria-hidden="true">{{ index }}</span>
        <span class="dossier-panel__title">{{ title }}</span>
      </span>
      <template #extra>
        <slot name="head-extra" />
        <Tag v-if="count !== undefined" variant="muted" size="sm" numeric>{{ count }}</Tag>
      </template>
    </PanelHeader>
    <slot />
    <div v-if="pageCount > 1" class="dossier-panel__pager">
      <Pagination
        :page="page"
        :page-count="pageCount"
        :prev-label="t('pagination.previous')"
        :next-label="t('pagination.next')"
        :page-label="pageLabel"
        :data-pager="pagerKind"
        @change="onPage"
      />
    </div>
  </Panel>
</template>

<script setup lang="ts">
/*
Profile panel shell: the endfield title band, count, tools slot and pagination shared by the four panels.
Usage example:
  <ProfilePanel index="02" title="My tasks" :count="6" pager-kind="tasks" :page="1" :page-count="2"
    @page="goTaskPage"><div>…</div></ProfilePanel>
*/
import {Pagination, Panel, PanelHeader, Tag} from 'endfield-ui';

const props = withDefaults(defineProps<{
  title: string;                 // panel title text
  count?: number;                // count to the right of the title; hidden when omitted
  index?: string;                // technical index before the title, e.g. 01
  page?: number;                 // current page; callers keep it within the valid range
  pageCount?: number;            // total pages
  pagerKind?: string;            // data-pager value: tasks / mentoring / contrib
}>(), {
  count: undefined,
  index: '',
  page: 1,
  pageCount: 1,
  pagerKind: '',
});

const emit = defineEmits<{page: [delta: number]}>();
const {t, locale} = useI18n();

// Pager status text matches the rest of the site: localized "Page x of y" wording.
const pageLabel = (page: number, pageCount: number) => locale.value === 'zh'
  ? `第 ${page} / ${pageCount} 页`
  : `Page ${page} of ${pageCount}`;

// endfield Pagination emits the target page; the panel keeps its old API and emits the page delta.
const onPage = (next: number) => emit('page', next - props.page);
</script>

<style scoped>
.dossier-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100%;
  overflow: hidden;
}

.dossier-panel__heading {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.dossier-panel__index {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.08em;
  color: var(--ef-ink-secondary);
}

.dossier-panel__title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dossier-panel__pager {
  margin-top: auto;
  border-top: 1px solid var(--ef-line);
}

.dossier-panel__pager :deep(.ef-pagination) {
  border-radius: 0;
}
</style>
