<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Standalone activity detail page: renders a partner/joint-program Group at /activities/<number>/
with direct shareable URL, QR code, KPI progress, full program brief and ordered sub-tasks.
-->
<template>
  <main id="main" class="mfcp-page">
    <ActivityDetailPage
      v-if="group"
      :group="group"
      :subtasks="subtasks"
      :project-name="projectName"
    />
  </main>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import type {TaskGroupItem, TaskItem} from '~~/shared/types';
import type {TasksPayload} from '~/components/tasks/useTasksPage';
import ActivityDetailPage from '~/components/activities/ActivityDetailPage.vue';

const route = useRoute();
const groupNumber = Number(route.params.id);

const {data} = await useAsyncData<TasksPayload>('mfcp-activities-detail', () => $fetch('/api/tasks'));

const group = computed<TaskGroupItem | null>(() =>
  (data.value?.groups ?? []).find(item => item.number === groupNumber) ?? null,
);

if (!group.value) {
  throw createError({statusCode: 404, statusMessage: 'Activity not found'});
}

const subtasks = computed<TaskItem[]>(() =>
  (data.value?.items ?? [])
    .filter(item => item.groupNumber === groupNumber)
    .sort((left, right) => {
      const lo = left.groupOrder ?? Number.MAX_SAFE_INTEGER;
      const ro = right.groupOrder ?? Number.MAX_SAFE_INTEGER;
      return lo !== ro ? lo - ro : left.number - right.number;
    }),
);

const projectMap = computed(() =>
  new Map((data.value?.facets?.projects ?? []).map(project => [project.id, project.name])),
);

const projectName = (id: string) => projectMap.value.get(id) ?? id;

usePageBody({page: 'activities', className: 'activity-detail-page'});
usePageSeo({
  titleKey: 'meta.title.activities',
  descriptionKey: 'meta.description',
  path: `activities/${groupNumber}/`,
});
</script>
