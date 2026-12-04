<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Job detail route /jobs/<slug>/: page shell + a single job detail.
Usage: /jobs/linux-bsp-engineer/
-->
<template>
  <main id="main">
    <div class="mfcp-container mfcp-page">
      <JobDetail v-if="job" :job="job" />
    </div>
  </main>
</template>

<script setup lang="ts">
import type {Job} from '~~/shared/types';

const route = useRoute();
const slug = String(route.params.slug ?? '');
const {data} = await useAsyncData<{job: Job}>(`mfcp-job-${slug}`, () => $fetch(`/api/jobs/${encodeURIComponent(slug)}`));
const job = computed(() => data.value?.job);
if (!job.value) throw createError({statusCode: 404});

const {t, localized} = useI18n();
usePageBody({page: 'jobs', className: 'jobs-page'});
usePageSeo({
  title: computed(() => `${localized(job.value?.localizedTitle)} · ${localized(job.value?.localizedCompany)} · ${t('meta.suffix.jobs')}`),
  description: computed(() => localized(job.value?.localizedSummary) || job.value?.summary || ''),
  path: `jobs/${slug}/`,
  type: 'article',
  publishedTime: computed(() => job.value?.published_at ?? ''),
});
</script>
