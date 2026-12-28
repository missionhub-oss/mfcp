<!--
Task plaza page shell: fetch the full /api/tasks snapshot, then hand the payload to Tasks.
Flush top/bottom padding lets the 3-zone theatrical stage span cleanly beneath the sticky top bar.
Usage:
  /tasks/ is rendered directly by the Nuxt route and takes no params.
-->
<template>
  <main id="main" class="tasks-page-shell">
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

<style scoped lang="scss">
.tasks-page-shell {
  padding: 0;
}
</style>
