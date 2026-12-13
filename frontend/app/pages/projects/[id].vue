<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Project roadmap detail route /projects/<id>/: page shell + a single roadmap.
Usage: /projects/zephyr/
-->
<template>
  <main id="main">
    <div class="mfcp-container mfcp-page">
      <ProjectRoadmap v-if="roadmap" :roadmap="roadmap" :blogs="blogs" :groups="groups" />
    </div>
  </main>
</template>

<script setup lang="ts">
import type {Roadmap, BlogPost, TaskGroupItem} from '~~/shared/types';

const route = useRoute();
const id = String(route.params.id ?? '');
const {data} = await useAsyncData<{roadmap: Roadmap; blogs: BlogPost[]; groups?: TaskGroupItem[]}>(`mfcp-roadmap-${id}`, () => $fetch(`/api/projects/${encodeURIComponent(id)}`));
const roadmap = computed(() => data.value?.roadmap);
const blogs = computed(() => data.value?.blogs ?? []);
const groups = computed(() => data.value?.groups ?? []);
if (!roadmap.value) throw createError({statusCode: 404});

const {t, localized} = useI18n();
usePageBody({page: 'project-roadmap', className: 'projects-page'});
usePageSeo({
  title: computed(() => `${localized(roadmap.value?.localizedTitle)} · ${t('meta.suffix.projects')}`),
  description: computed(() => localized(roadmap.value?.localizedSummary) || roadmap.value?.summary || ''),
  path: `projects/${id}/`,
  type: 'article',
});
</script>
