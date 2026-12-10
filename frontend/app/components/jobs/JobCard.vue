<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Single job card: industry/company, publish date, title, summary, tags and role metadata.
Rendered by JobsIndex in a v-for; filtering still happens in the list, the card only displays.
Usage:
  <JobCard v-for="job in visibleJobs" :key="job.slug" :job="job" />
-->
<template>
  <Panel
    class="jobs-card"
    :class="{'is-closed': job.status === 'closed', 'is-featured': job.featured}"
    :data-company="job.company"
    :data-industry="job.industry || ''"
    :data-search="searchIndex(job)"
  >
    <article class="jobs-card__body">
      <div class="jobs-card__top">
        <span class="jobs-card__code">// {{ localized(job.localizedCompany) }}<template v-if="job.localizedIndustry"> · {{ localized(job.localizedIndustry) }}</template></span>
        <span class="jobs-card__aside">
          <Tag v-if="job.status === 'closed'" variant="inverse" size="sm">{{ t('jobs.status.closed') }}</Tag>
          <Tag v-else-if="job.featured" variant="accent" size="sm">{{ localCopy.featured[locale] }}</Tag>
          <time class="jobs-card__date" :datetime="job.published_at" :data-date="job.published_at">{{ formatDate(job.published_at) }}</time>
        </span>
      </div>

      <h2 class="jobs-card__title">
        <NuxtLink :to="`/jobs/${job.slug}/`">{{ localized(job.localizedTitle) }}</NuxtLink>
      </h2>
      <p class="jobs-card__summary">{{ localized(job.localizedSummary) }}</p>

      <div v-if="jobTags.length" class="jobs-card__tags">
        <Tag v-for="tag in jobTags.slice(0, 4)" :key="tag" variant="outline" size="sm">{{ tag }}</Tag>
      </div>

      <div class="jobs-card__foot">
        <p class="jobs-card__meta">
          <span>{{ localized(job.localizedLocation) }}</span>
          <span aria-hidden="true">·</span>
          <span>{{ t(`jobs.type.${job.employment_type}`) }}</span>
          <template v-if="job.localizedSalary"><span aria-hidden="true">·</span><span>{{ localized(job.localizedSalary) }}</span></template>
        </p>
        <span class="jobs-card__arrow" aria-hidden="true"><ArrowRight :size="18" /></span>
      </div>
    </article>
  </Panel>
</template>

<script lang="ts">
import type {Job} from '~~/shared/types';

// Combine the job's Chinese and English fields, tags and summary into one lowercase string; search only looks at this
export const searchIndex = (job: Job) => [
  job.localizedTitle?.zh,
  job.localizedTitle?.en,
  job.localizedCompany?.zh,
  job.localizedCompany?.en,
  job.localizedIndustry?.zh,
  job.localizedIndustry?.en,
  job.localizedLocation?.zh,
  job.localizedLocation?.en,
  ...(job.tags ?? []),
  job.localizedSummary?.zh,
  job.localizedSummary?.en,
].filter((value): value is string => typeof value === 'string').join(' ').toLowerCase();
</script>

<script setup lang="ts">
import {ArrowRight, Panel, Tag} from 'endfield-ui';

const props = defineProps<{job: Job}>();

const {t, localized, formatDate, locale} = useI18n();

// --- Local microcopy: the existing i18n table has no "Featured" term ---
const localCopy = {
  featured: {zh: '重点岗位', en: 'Featured'},
};

// Follow the language when English tags exist; otherwise keep the Chinese tags
const jobTags = computed(() => locale.value === 'en' && props.job.en?.tags?.length ? props.job.en.tags : props.job.tags);
</script>

<style scoped lang="scss">
.jobs-card {
  position: relative;
  min-width: 0;
  border-top: 3px solid var(--ef-action);
}

.jobs-card__body {
  display: flex;
  flex-direction: column;
  height: 100%;
  gap: 0.75rem;
  padding: clamp(1.15rem, 2vw, 1.5rem);
}

.jobs-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.jobs-card__code {
  overflow: hidden;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.jobs-card__aside {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.5rem;
}

.jobs-card__date {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.jobs-card__title {
  margin: 0;
  font-size: var(--ef-text-xl);
  font-weight: 700;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.jobs-card__title a {
  color: var(--ef-ink);
  text-decoration: none;
  outline: none;
}

.jobs-card__title a::after {
  position: absolute;
  inset: 0;
  content: "";
}

.jobs-card__summary {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  font-size: var(--ef-text-sm);
  line-height: 1.65;
  color: var(--ef-ink-secondary);
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.jobs-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.jobs-card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: auto;
  padding-top: 0.85rem;
  border-top: 1px solid var(--ef-line);
}

.jobs-card__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  margin: 0;
  font-size: var(--ef-text-xs);
  line-height: 1.5;
  color: var(--ef-ink-secondary);
}

.jobs-card__arrow {
  display: flex;
  flex-shrink: 0;
  color: var(--ef-accent-ink);
  line-height: 1;
}

.jobs-card.is-closed {
  border-top-color: var(--ef-line-strong);
}

.jobs-card.is-closed .jobs-card__body {
  opacity: 0.62;
}

.jobs-card:hover {
  border-color: var(--ef-line-strong);
  border-top-color: var(--ef-action);
}

.jobs-card.is-closed:hover {
  border-top-color: var(--ef-line-strong);
}

.jobs-card:has(.jobs-card__title a:focus-visible) {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}

@media (max-width: 600px) {
  .jobs-card__summary {
    -webkit-line-clamp: 2;
  }
}
</style>
