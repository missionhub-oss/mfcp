<!--
Task page header: title, prominent Open Source Contribution Guide action, and "Propose a task".
Rendered at the top of Tasks.vue.
Usage:
  <TaskHero />
-->
<template>
  <section class="task-hero">
    <PageHeader>
      <template #title><span id="tasks-title" tabindex="-1">{{ t('tasks.title') }}</span></template>
      <template #actions>
        <div class="task-hero__actions">
          <Button
            id="tasks-guide-overview-link"
            variant="action"
            :as="NuxtLink"
            to="/projects/"
          >
            {{ t('projects.title') }}
            <template #icon-end><ArrowRight :size="15" /></template>
          </Button>
          <Button
            variant="control"
            :href="`${repositoryUrl}/issues/new?template=01-task.yml`"
            target="_blank"
            rel="noopener noreferrer"
          >{{ t('tasks.propose') }}</Button>
        </div>
      </template>
    </PageHeader>
  </section>
</template>

<script setup lang="ts">
import {NuxtLink} from '#components';
import {ArrowRight, Button, PageHeader} from 'endfield-ui';
import {repositoryUrl} from '~/utils/content';

const {t} = useI18n();
</script>

<style scoped lang="scss">
.task-hero {
  display: flex;
  flex-direction: column;
}

.task-hero__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
</style>
