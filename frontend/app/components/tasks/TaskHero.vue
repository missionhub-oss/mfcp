<!--
Task page header: PageHeader holds the title, description and "Propose a task".
Rendered at the top of Tasks.vue.
Usage:
  <TaskHero />
-->
<template>
  <section class="task-hero">
    <PageHeader
      divider
      :description="t('tasks.description')"
    >
      <template #title><span id="tasks-title" tabindex="-1">{{ t('tasks.title') }}</span></template>
      <template #actions>
        <Button
          variant="control"
          :href="`${repositoryUrl}/issues/new?template=01-task.yml`"
          target="_blank"
          rel="noopener noreferrer"
        >{{ t('tasks.propose') }}</Button>
      </template>
    </PageHeader>
  </section>
</template>

<script setup lang="ts">
import {Button, PageHeader} from 'endfield-ui';
import {repositoryUrl} from '~/utils/content';

const {t} = useI18n();
</script>

<style scoped lang="scss">
.task-hero {
  display: flex;
  flex-direction: column;
}
</style>
