<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Job detail: breadcrumb, role title, metadata, apply entry points, bilingual body, table of contents and a closing apply panel.
Rendered by pages/jobs/[slug].vue after it finds the job; open roles show an apply entry, closed roles show a note.
Usage: <JobDetail :job="job" />
-->
<template>
  <PageHeader
    class="job-detail__header"
    :meta="headerMeta"
    :description="localized(job.localizedSummary)"
    divider
  >
    <template #breadcrumb>
      <Breadcrumb :aria-label="t('jobs.breadcrumb')" data-i18n-aria-label="jobs.breadcrumb">
        <BreadcrumbItem :as="NuxtLink" href="/">{{ t('jobs.home') }}</BreadcrumbItem>
        <BreadcrumbItem :as="NuxtLink" href="/jobs/">{{ t('nav.jobs') }}</BreadcrumbItem>
        <BreadcrumbItem current>{{ localized(job.localizedTitle) }}</BreadcrumbItem>
      </Breadcrumb>
    </template>

    <template #title>
      <span :data-zh="job.localizedTitle.zh" :data-en="job.localizedTitle.en">{{ localized(job.localizedTitle) }}</span>
    </template>

    <template #actions>
      <Button
        v-if="job.status === 'open' && job.apply_url"
        variant="action"
        :href="job.apply_url"
        target="_blank"
        rel="noopener noreferrer"
      >
        {{ t('jobs.apply') }}
      </Button>
      <Button
        v-if="job.status === 'open' && job.apply_email"
        :variant="job.apply_url ? 'control' : 'action'"
        :href="applyMailto"
        :data-mailto-zh="job.applyMailto?.zh"
        :data-mailto-en="job.applyMailto?.en"
      >
        <template #icon-start>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="m22 7-10 6L2 7" />
          </svg>
        </template>
        {{ t('jobs.applyEmail') }}
      </Button>
    </template>

    <div class="job-detail__facts">
      <span v-if="job.localizedIndustry" class="job-detail__fact">{{ localized(job.localizedIndustry) }}</span>
      <span v-if="job.localizedLocation" class="job-detail__fact">{{ localized(job.localizedLocation) }}</span>
      <span class="job-detail__fact">{{ t(`jobs.type.${job.employment_type}`) }}</span>
      <span v-if="job.work_mode" class="job-detail__fact">{{ t(`jobs.mode.${job.work_mode}`) }}</span>
      <span v-if="job.localizedSalary" class="job-detail__fact">{{ localized(job.localizedSalary) }}</span>
      <span v-if="job.localizedExperience" class="job-detail__fact">{{ localized(job.localizedExperience) }}</span>
    </div>

    <div v-if="jobTags.length" class="job-detail__tags">
      <Tag v-for="tag in jobTags" :key="tag" variant="outline" size="sm">{{ tag }}</Tag>
    </div>
  </PageHeader>

  <Alert v-if="job.status === 'closed'" class="job-detail__alert" tone="warning" :title="t('jobs.status.closed')">
    {{ t('jobs.closedNote') }}
  </Alert>

  <div class="job-detail__layout" :class="{'has-toc': tocItems.length}">
    <aside v-if="tocItems.length" class="job-detail__aside">
      <Panel class="job-toc-panel">
        <PanelHeader variant="line" :level="2">{{ t('jobs.toc') }}</PanelHeader>
        <PanelBody class="job-toc__body">
          <Toc :key="`desktop-${tocLanguage}`" :aria-label="t('jobs.toc')" :offset="96">
            <TocItem v-for="item in tocItems" :key="`desktop-${item.id}`" :href="`#${item.id}`">{{ item.text }}</TocItem>
          </Toc>
        </PanelBody>
      </Panel>

      <Accordion class="job-toc-mobile" size="sm" :level="2">
        <AccordionItem value="toc" :title="t('jobs.toc')">
          <Toc :key="`mobile-${tocLanguage}`" :aria-label="t('jobs.toc')" :offset="96">
            <TocItem v-for="item in tocItems" :key="`mobile-${item.id}`" :href="`#${item.id}`">{{ item.text }}</TocItem>
          </Toc>
        </AccordionItem>
      </Accordion>
    </aside>

    <div class="job-detail__main">
      <Panel class="job-detail__article">
        <PanelHeader variant="band" :level="2" :extra="formatDate(job.published_at)">{{ localCopy.brief[locale] }}</PanelHeader>
        <PanelBody class="job-prose">
          <!-- Body is generated and sanitized by the build script; both languages live in the DOM and are shown by current language -->
          <ProseBody
            v-show="showZh"
            :html="job.html"
            lang="zh-CN"
            class="job-content"
            :data-lang-block="job.en ? 'zh' : undefined"
          />
          <ProseBody
            v-if="job.en"
            v-show="showEn"
            :html="job.en.html"
            lang="en"
            class="job-content"
            data-lang-block="en"
          />
        </PanelBody>
      </Panel>
      <Panel v-if="job.status === 'open' && hasApply" class="job-apply">
        <PanelBody>
          <div class="job-apply__inner">
            <div class="job-apply__copy">
              <p class="job-apply__note">{{ t('jobs.applyFooter') }}</p>
              <p v-if="job.apply_email" class="job-apply__email">{{ job.apply_email }}</p>
            </div>
            <div class="job-apply__actions">
              <Button
                v-if="job.apply_url"
                variant="action"
                :href="job.apply_url"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ t('jobs.apply') }}
              </Button>
              <Button
                v-if="job.apply_email"
                :variant="job.apply_url ? 'control' : 'action'"
                :href="applyMailto"
                :data-mailto-zh="job.applyMailto?.zh"
                :data-mailto-en="job.applyMailto?.en"
              >
                {{ t('jobs.applyEmail') }}
              </Button>
            </div>
          </div>
        </PanelBody>
      </Panel>

      <footer class="job-detail__footer">
        <Button variant="text" :as="NuxtLink" to="/jobs/">{{ t('jobs.back') }}</Button>
        <Button variant="text" href="#top">{{ t('jobs.top') }}</Button>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import {NuxtLink} from '#components';
import {Accordion, AccordionItem, Alert, Breadcrumb, BreadcrumbItem, Button, PageHeader, Panel, PanelBody, PanelHeader, Tag, Toc, TocItem} from 'endfield-ui';
import type {Job} from '~~/shared/types';
import ProseBody from '~/components/content/ProseBody.vue';

const props = defineProps<{job: Job}>();   // the parent page has already loaded the job; this only renders it
useAnchorLanguage(() => Boolean(props.job.en));   // direct #en-section-* links switch to English and scroll

const {t, localized, formatDate, locale} = useI18n();

// --- Local microcopy: the existing i18n table has no "Role brief" heading ---
const localCopy = {
  brief: {zh: '岗位说明', en: 'Role brief'},
};

const headerMeta = computed(() => `// ${localized(props.job.localizedCompany)} · ${formatDate(props.job.published_at)}`);
const hasApply = computed(() => Boolean(props.job.apply_url || props.job.apply_email));

// Application mailto: use the bilingual mailto when present, otherwise fall back to the plain email address
const applyMailto = computed(() => {
  const mailto = props.job.applyMailto;
  if (!mailto) return props.job.apply_email ? `mailto:${props.job.apply_email}` : undefined;
  return locale.value === 'en' ? mailto.en : mailto.zh;
});

// Show English when an English version exists and English is active; otherwise always show Chinese so the page is never blank
const showEn = computed(() => Boolean(props.job.en) && locale.value === 'en');
const showZh = computed(() => !showEn.value);
const tocItems = computed(() => (showEn.value && props.job.en?.toc?.length ? props.job.en.toc : props.job.toc) ?? []);
const tocLanguage = computed(() => showEn.value ? 'en' : 'zh');
const jobTags = computed(() => showEn.value && props.job.en?.tags?.length ? props.job.en.tags : props.job.tags);
</script>

<style scoped lang="scss">
.job-detail__header {
  margin-bottom: clamp(1.25rem, 3vw, 2rem);
}

.job-detail__facts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.9rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

.job-detail__fact {
  position: relative;
  min-width: 0;
  overflow-wrap: anywhere;
}

.job-detail__fact + .job-detail__fact::before {
  margin-inline-end: 0.9rem;
  color: var(--ef-ink-tertiary);
  content: "·";
}

.job-detail__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin-top: 0.75rem;
}

.job-detail__alert {
  margin-bottom: clamp(1.25rem, 3vw, 2rem);
}

.job-detail__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 16rem;
  grid-template-rows: auto;
  gap: clamp(1.5rem, 4vw, 3rem);
  align-items: start;
}

.job-detail__main {
  grid-column: 1;
  grid-row: 1;
  min-width: 0;
}

.job-detail__aside {
  position: sticky;
  top: 6rem;
  grid-column: 2;
  grid-row: 1;
  min-width: 0;
}

.job-detail__layout:not(.has-toc) {
  grid-template-columns: minmax(0, 1fr);
  max-width: 58rem;
}

.job-detail__layout:not(.has-toc) .job-detail__main {
  grid-column: 1;
}

.job-toc__body {
  padding: 0.5rem 0.75rem;
}

/* Mobile TOC: the desktop panel hides below the breakpoint, this endfield accordion takes its place */
.job-detail__aside .job-toc-mobile {
  display: none;
}

.job-detail__article :deep(.ef-panel-body) {
  padding: clamp(1rem, 2.5vw, 1.75rem);
}

/* Reading width only; the rhythm lives in ProseBody */
.job-prose :deep(.job-content) {
  max-width: 48rem;   /* same reading width as blog/news bodies, so a line never runs past 60+ Chinese characters */
}

.job-apply {
  margin-top: clamp(1.5rem, 3vw, 2rem);
}

.job-apply__inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem 1.5rem;
}

.job-apply__copy {
  min-width: 0;
}

.job-apply__note {
  margin: 0;
  font-size: var(--ef-text-sm);
  line-height: 1.6;
  color: var(--ef-ink-secondary);
}

.job-apply__email {
  margin: 0.25rem 0 0;
  font-family: var(--ef-font-mono);
  font-size: var(--ef-text-sm);
  color: var(--ef-ink);
  overflow-wrap: anywhere;
}

.job-apply__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.job-detail__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-top: clamp(1.5rem, 3vw, 2rem);
  padding-top: 1.25rem;
  border-top: 1px solid var(--ef-line);
}

@media (max-width: 980px) {
  .job-detail__layout,
  .job-detail__layout.has-toc {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 1.25rem;
    max-width: none;
  }

  .job-detail__aside {
    position: static;
    width: 100%;
  }

  .job-toc-panel {
    display: none;
  }

  .job-detail__aside .job-toc-mobile {
    display: block;
  }
}
</style>
