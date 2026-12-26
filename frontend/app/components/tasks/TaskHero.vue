<!--
Task page header: title, description, "Propose a task" and one line of contribution guide links.
Rendered at the top of Tasks.vue; the guide line links to the overall guide and to each project's guide.
Usage:
  <TaskHero :projects="projects" />
-->
<template>
  <section class="task-hero">
    <PageHeader :description="t('tasks.description')">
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

    <nav id="tasks-guide-entry" class="task-hero__guides" :aria-label="t('projects.title')">
      <NuxtLink id="tasks-guide-overview-link" to="/projects/" class="task-hero__guide task-hero__guide--overview">
        {{ t('projects.title') }}
      </NuxtLink>
      <NuxtLink
        v-for="project in projects"
        :key="project.id"
        :to="`/projects/${project.id}/`"
        class="task-hero__guide"
        :data-guide-project="project.id"
      >{{ project.name }}</NuxtLink>
    </nav>
  </section>
</template>

<script setup lang="ts">
import {Button, PageHeader} from 'endfield-ui';
import {repositoryUrl} from '~/utils/content';
import type {ProjectFacet} from './useTasksPage';

defineProps<{
  projects: ProjectFacet[];
}>();

const {t} = useI18n();
</script>

<style scoped lang="scss">
.task-hero {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.task-hero__guides {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.375rem 1rem;
  font-size: var(--ef-text-sm);
}

.task-hero__guide {
  color: var(--ef-ink-secondary);
  text-decoration: none;

  &:hover {
    color: var(--ef-ink);
    text-decoration: underline;
    text-underline-offset: 0.25em;
  }

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: 2px;
  }
}

.task-hero__guide--overview {
  font-weight: 600;
  color: var(--ef-accent-ink);
}
</style>
