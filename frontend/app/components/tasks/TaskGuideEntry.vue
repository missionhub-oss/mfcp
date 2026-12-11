<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Contribution guide entry inside Task Plaza: prominent overall link to /projects/ plus per-project contribution guide shortcuts.
Rendered by Tasks.vue right beneath the header so new contributors can read the overall guide or jump straight to a project guide.
Usage:
  <TaskGuideEntry :projects="projects" />
-->
<template>
  <Panel id="tasks-guide-entry" class="task-guide" aria-labelledby="tasks-guide-title">
    <PanelBody class="task-guide__body">
      <div class="task-guide__main">
        <div class="task-guide__copy">
          <div class="task-guide__heading">
            <h2 id="tasks-guide-title" class="task-guide__title">{{ t('projects.title') }}</h2>
            <Tag variant="accent" size="sm">{{ t('tasks.guide.badge') }}</Tag>
          </div>
          <p class="task-guide__desc">{{ t('projects.description') }}</p>
        </div>

        <Button
          id="tasks-guide-overview-link"
          variant="action"
          :as="NuxtLink"
          to="/projects/"
        >
          {{ t('tasks.guide.cta') }}
          <template #icon-end><ArrowRight :size="16" /></template>
        </Button>
      </div>

      <div v-if="projects.length" class="task-guide__projects">
        <span class="task-guide__projects-label">{{ t('tasks.guide.byProject') }}</span>
        <nav class="task-guide__project-links" :aria-label="t('tasks.guide.byProject')">
          <NuxtLink
            v-for="project in projects"
            :key="project.id"
            :to="`/projects/${project.id}/`"
            class="task-guide__project-link"
            :data-guide-project="project.id"
          >
            <span>{{ project.name }}</span>
            <ArrowRight :size="13" aria-hidden="true" />
          </NuxtLink>
        </nav>
      </div>
    </PanelBody>
  </Panel>
</template>

<script setup lang="ts">
import {NuxtLink} from '#components';
import {ArrowRight, Button, Panel, PanelBody, Tag} from 'endfield-ui';
import type {ProjectFacet} from './useTasksPage';

defineProps<{
  projects: ProjectFacet[];
}>();

const {t} = useI18n();
</script>

<style scoped lang="scss">
.task-guide {
  border-top: 3px solid var(--ef-action);
  background: var(--ef-surface-raised);
}

.task-guide__body {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.task-guide__main {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.875rem 1.5rem;
}

.task-guide__copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.25rem;
}

.task-guide__heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.task-guide__title {
  margin: 0;
  font-size: var(--ef-text-lg);
  font-weight: 700;
  line-height: 1.25;
  color: var(--ef-ink);
}

.task-guide__desc {
  margin: 0;
  font-size: var(--ef-text-sm);
  line-height: 1.55;
  color: var(--ef-ink-secondary);
}

.task-guide__projects {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
  padding-top: 0.875rem;
  border-top: 1px solid var(--ef-line);
}

.task-guide__projects-label {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}

.task-guide__project-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.task-guide__project-link {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.3125rem 0.6875rem;
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface);
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
  font-weight: 500;
  line-height: 1.3;
  text-decoration: none;
  transition:
    border-color var(--ef-duration-fast) var(--ef-ease-standard),
    color var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard);
}

.task-guide__project-link:hover {
  border-color: var(--ef-action);
  color: var(--ef-accent-ink);
  background: var(--ef-surface-sunken);
}

.task-guide__project-link:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}
</style>
