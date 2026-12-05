<!--
Task plaza page shell: fetch the full /api/tasks snapshot, then hand the payload to Tasks.
Data arrives during server prerender, so Tasks and its children never request the initial list.
Usage:
  /tasks/ is rendered directly by the Nuxt route and takes no params.
-->
<template>
  <main id="main" class="mfcp-page">
    <Tasks v-if="data" :payload="data" />
  </main>
</template>

<script setup lang="ts">
import type {TasksPayload} from '~/components/tasks/useTasksPage';
import Tasks from '~/components/tasks/Tasks.vue';

const {data} = await useAsyncData<TasksPayload>('mfcp-tasks-page', () => $fetch('/api/tasks'));

usePageBody({page: 'tasks', className: 'tasks-plaza'});
usePageSeo({titleKey: 'meta.title.tasks', descriptionKey: 'tasks.description', path: 'tasks/'});
</script>
