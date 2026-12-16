<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Activities & joint programs page shell: fetches the prerendered /api/tasks snapshot and displays partner/joint-program groups.
Usage:
  /activities/ is rendered directly by the Nuxt route and takes no params.
-->
<template>
  <main id="main" class="mfcp-page">
    <ActivitiesPage v-if="data" :payload="data" />
  </main>
</template>

<script setup lang="ts">
import type {TasksPayload} from '~/components/tasks/useTasksPage';
import ActivitiesPage from '~/components/activities/ActivitiesPage.vue';

const {data} = await useAsyncData<TasksPayload>('mfcp-activities-page', () => $fetch('/api/tasks'));

usePageBody({page: 'activities', className: 'activities-page'});
usePageSeo({titleKey: 'meta.title.activities', descriptionKey: 'meta.description', path: 'activities/'});
</script>
