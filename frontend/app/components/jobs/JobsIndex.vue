<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Jobs list: page header, search, company/industry filters, result count, job cards and empty states.
Filters are restored from the URL on first load and written back to ?company=, ?industry= and ?q= after user action.
Usage: <JobsIndex />
-->
<template>
  <PageHeader
    class="jobs-header"
    :meta="headerMeta"
    :title="t('jobs.title')"
    :description="t('jobs.description')"
    divider
  />

  <template v-if="jobs.length">
    <!-- Filters: FilterChip for company/industry, Input for search; without JS a one-line open-role summary remains -->
    <Panel class="jobs-filters" role="region" :aria-label="t('jobs.filter.label')" data-i18n-aria-label="jobs.filter.label">
      <PanelBody>
        <div class="jobs-filters__search">
          <Input variant="outline"
            input-id="job-search"
            type="search"
            autocomplete="off"
            size="md"
            :model-value="state.query"
            :placeholder="t('jobs.filter.search')"
            :aria-label="t('jobs.filter.search')"
            data-i18n-placeholder="jobs.filter.search"
            @update:model-value="onSearchInput"
          >
            <template #start>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="m16 16 5 5" />
              </svg>
            </template>
          </Input>
        </div>

        <div v-if="facets.companies.length" class="jobs-filters__row">
          <span class="jobs-filters__label">{{ t('jobs.filter.company') }}</span>
          <div class="jobs-chips" role="group" :aria-label="t('jobs.filter.company')" data-i18n-aria-label="jobs.filter.company">
            <FilterChip
              :selected="state.company === 'all'"
              data-job-company="all"
              @click="selectCompany('all')"
            >
              {{ t('jobs.filter.all') }}<span class="jobs-chip__count">{{ jobs.length }}</span>
            </FilterChip>
            <FilterChip
              v-for="company in facets.companies"
              :key="company.value"
              :selected="state.company === company.value"
              :data-job-company="company.value"
              @click="selectCompany(company.value)"
            >
              {{ localized(company.label) }}<span class="jobs-chip__count">{{ company.count }}</span>
            </FilterChip>
          </div>
        </div>

        <div v-if="facets.industries.length" class="jobs-filters__row">
          <span class="jobs-filters__label">{{ t('jobs.filter.industry') }}</span>
          <div class="jobs-chips" role="group" :aria-label="t('jobs.filter.industry')" data-i18n-aria-label="jobs.filter.industry">
            <FilterChip
              :selected="state.industry === 'all'"
              data-job-industry="all"
              @click="selectIndustry('all')"
            >
              {{ t('jobs.filter.all') }}<span class="jobs-chip__count">{{ jobs.length }}</span>
            </FilterChip>
            <FilterChip
              v-for="industry in facets.industries"
              :key="industry.value"
              :selected="state.industry === industry.value"
              :data-job-industry="industry.value"
              @click="selectIndustry(industry.value)"
            >
              {{ localized(industry.label) }}<span class="jobs-chip__count">{{ industry.count }}</span>
            </FilterChip>
          </div>
        </div>

        <div class="jobs-filters__footer">
          <p class="jobs-filters__count" role="status" aria-live="polite">
            {{ t('jobs.filter.showing') }} <strong id="jobs-visible-count">{{ visibleJobs.length }}</strong> / {{ jobs.length }} {{ t('jobs.filter.unit') }}
          </p>
          <Button
            v-if="filtered"
            id="jobs-reset-filters"
            data-jobs-reset
            variant="control"
            size="sm"
            @click="reset"
          >
            {{ t('jobs.filter.reset') }}
          </Button>
        </div>
      </PanelBody>
    </Panel>

    <div v-if="visibleJobs.length" class="jobs-grid">
      <JobCard v-for="job in visibleJobs" :key="job.slug" :job="job" />
    </div>

    <EmptyState
      v-else
      id="jobs-filter-empty"
      class="jobs-empty"
      :title="t('jobs.filter.empty')"
      :description="emptyHint"
      :level="2"
    >
      <template #action>
        <Button variant="control" data-jobs-reset @click="reset">{{ t('jobs.filter.reset') }}</Button>
      </template>
    </EmptyState>
  </template>

  <!-- Data itself is empty: kept separate from "no matches" -->
  <EmptyState
    v-else
    class="jobs-empty"
    :title="t('jobs.emptyTitle')"
    :description="t('jobs.emptyBody')"
    :level="2"
  >
    <template #action>
      <Button variant="action" :href="communityUrl" target="_blank" rel="noopener noreferrer">
        {{ t('nav.join') }}
      </Button>
    </template>
  </EmptyState>
</template>

<script setup lang="ts">
import {Button, EmptyState, FilterChip, Input, PageHeader, Panel, PanelBody} from 'endfield-ui';
import type {Job, Localized} from '~~/shared/types';
import {communityUrl} from '~/utils/content';   // point to the community when there are no jobs
import {searchIndex} from './JobCard.vue';      // card and filters share the same search text

// --- API shape: matches the return value of server/api/jobs.get.ts one-to-one ---
interface JobFacet {
  value: string;
  label: Localized;
  count: number;
}

interface JobsPayload {
  jobs: Job[];
  facets: {companies: JobFacet[]; industries: JobFacet[]};
  openCount: number;
}

// --- Local microcopy: two extra notes missing from the existing i18n table ---
const localCopy = {
  emptyHint: {
    zh: '换个关键词，或清空公司、行业筛选再试。',
    en: 'Try another keyword, or clear the company and industry filters.',
  },
};

const {t, localized, locale} = useI18n();
const route = useRoute();
const {data} = await useAsyncData<JobsPayload>('mfcp-jobs', () => $fetch('/api/jobs'));

const jobs = computed(() => data.value?.jobs ?? []);
const facets = computed(() => data.value?.facets ?? {companies: [], industries: []});   // filter chips and their counts
const openCount = computed(() => data.value?.openCount ?? 0);   // only counts status=open; used when JS is off
const headerMeta = computed(() => `// MFCP · ${openCount.value} ${t('jobs.countOpen')}`);
const emptyHint = computed(() => localCopy.emptyHint[locale.value]);

// --- Filter state: all means no filter ---
const state = reactive({
  company: 'all',
  industry: 'all',
  query: '',
});

// Show only when all three conditions match: company, industry, search term; an empty search term means no filter
const visibleJobs = computed(() => {
  const query = state.query.trim().toLowerCase();
  return jobs.value.filter(job => {
    const matchCompany = state.company === 'all' || job.company === state.company;
    const matchIndustry = state.industry === 'all' || job.industry === state.industry;
    const matchQuery = !query || searchIndex(job).includes(query);
    return matchCompany && matchIndustry && matchQuery;
  });
});

// Show "Reset" whenever any filter is active
const filtered = computed(() => state.company !== 'all' || state.industry !== 'all' || Boolean(state.query.trim()));

// Write the current filters back to the URL so they can be shared and restored on reload; only overwrite known filter keys and keep external params such as brand/utm
const syncUrl = () => {
  if (!import.meta.client) return;
  const params = new URLSearchParams(location.search);
  for (const key of ['company', 'industry', 'q']) params.delete(key);
  if (state.company !== 'all') params.set('company', state.company);
  if (state.industry !== 'all') params.set('industry', state.industry);
  const query = state.query.trim();
  if (query) params.set('q', query);
  const qs = params.toString();
  history.replaceState(history.state, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`);   // replace does not add a history entry
};

// --- Filter actions: like the old site, only write the URL after user action ---
const selectCompany = (value: string) => {
  state.company = value !== 'all' && state.company === value ? 'all' : value;
  syncUrl();
};
const selectIndustry = (value: string) => {
  state.industry = value !== 'all' && state.industry === value ? 'all' : value;
  syncUrl();
};
const onSearchInput = (value: string | number) => {
  state.query = String(value);
  syncUrl();
};
const reset = () => {
  state.company = 'all';
  state.industry = 'all';
  state.query = '';
  syncUrl();
};

// --- Restore filters from the route query on entry; accept only values that exist in the data ---
const applyUrlFilters = () => {
  const read = (value: unknown) => Array.isArray(value) ? String(value[0] ?? '') : String(value ?? '');
  const company = read(route.query.company);
  const industry = read(route.query.industry);
  const query = read(route.query.q);
  state.company = company && facets.value.companies.some(item => item.value === company) ? company : 'all';
  state.industry = industry && facets.value.industries.some(item => item.value === industry) ? industry : 'all';
  state.query = query.trim();
};

watch(() => route.query, applyUrlFilters, {immediate: true, deep: true});
</script>

<style scoped lang="scss">
.jobs-header {
  margin-bottom: clamp(1.75rem, 4vw, 2.75rem);
}

.jobs-filters {
  margin-bottom: clamp(1.5rem, 3vw, 2rem);
}

.jobs-filters :deep(.ef-panel-body) {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: clamp(1rem, 2vw, 1.5rem);
}

.jobs-filters__search {
  width: min(100%, 40rem);
}

.jobs-filters__row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 0.75rem 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--ef-line);
}

.jobs-filters__label {
  flex: 0 0 4.5rem;
  padding-top: 0.45rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.jobs-chips {
  display: flex;
  flex: 1 1 18rem;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.jobs-chip__count {
  margin-inline-start: 0.45em;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  opacity: 0.72;
}

.jobs-filters__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid var(--ef-line);
}

.jobs-filters__count {
  margin: 0;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

.jobs-filters__count strong {
  font-family: var(--ef-font-tech);
  font-weight: 700;
  color: var(--ef-ink);
}

.jobs-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(1rem, 2vw, 1.5rem);
}

.jobs-empty {
  margin-top: 0.5rem;
}

@media (max-width: 900px) {
  .jobs-grid {
    grid-template-columns: 1fr;
  }

  .jobs-filters__row {
    flex-direction: column;
    align-items: stretch;
  }

  .jobs-filters__label {
    flex: none;
    padding-top: 0;
  }

  .jobs-chips {
    flex: 0 0 auto;
  }
}
</style>
