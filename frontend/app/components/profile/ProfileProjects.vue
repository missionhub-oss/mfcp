<template>
  <!-- Projects panel: registration hint when unregistered, declared and task-derived projects otherwise -->
  <ProfilePanel index="01" :title="t('account.section.projects')" :count="projects.length">
    <div class="dossier-projects__body">
      <div v-if="!person" class="dossier-projects__register">
        <EmptyState
          :title="t('account.unregistered')"
          :description="t('account.unregisteredBody')"
          :bordered="false"
          :animate="false"
        >
          <template #action>
            <Button variant="action" size="md" :href="registerUrl" target="_blank" rel="noopener noreferrer">
              {{ t('account.goRegister') }} ↗
            </Button>
          </template>
        </EmptyState>
        <div class="dossier-projects__snippet">
          <div class="dossier-projects__snippet-head">
            <code>participants/{{ login.toLowerCase() }}.json</code>
            <Button variant="control" size="sm" data-action="copy-snippet" @click="copySnippet">
              {{ copySnippetLabel || t('account.copySnippet') }}
            </Button>
          </div>
          <pre class="dossier-projects__snippet-code" data-register-json>{{ registrationSnippet }}</pre>
        </div>
      </div>

      <Accordion v-else-if="projects.length" class="dossier-projects__accordion" multiple>
        <AccordionItem
          v-for="project in projects"
          :key="project.id"
          :value="project.id"
          :title="localized(project.name)"
        >
          <template #extra>
            <Tag v-if="project.declared && project.role" variant="accent" size="sm">{{ localized(project.role) }}</Tag>
          </template>
          <div class="dossier-projects__detail">
            <p v-if="project.summary" class="dossier-projects__summary">{{ localized(project.summary) }}</p>
            <div class="dossier-projects__stats">
              <Tag v-if="project.ownedTotal" variant="muted" size="sm">
                {{ t('account.projects.owned') }} <strong>{{ project.ownedCompleted }}/{{ project.ownedTotal }}</strong>
              </Tag>
              <Tag v-if="project.mentoredTotal" variant="outline" size="sm">
                {{ t('account.projects.mentored') }} <strong>{{ project.mentoredCompleted }}/{{ project.mentoredTotal }}</strong>
              </Tag>
              <Tag v-if="project.upstreamPrs" variant="gain" size="sm">
                {{ t('account.projects.prs') }} <strong>{{ project.upstreamPrs }}</strong>
              </Tag>
              <Tag v-if="momentCount(project)" variant="solid" size="sm">
                {{ momentCount(project) }} {{ t(momentCount(project) === 1 ? 'account.projects.moment' : 'account.projects.moments') }}
              </Tag>
            </div>
            <div v-if="project.repositories?.length" class="dossier-projects__repos">
              <a
                v-for="repo in project.repositories"
                :key="repo"
                :href="`https://github.com/${repo}`"
                target="_blank"
                rel="noopener noreferrer"
              >{{ repo }} ↗</a>
            </div>
            <div class="dossier-projects__actions">
              <Button
                v-if="project.url"
                variant="text"
                size="sm"
                :href="project.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ text.openProject }}
                <template #icon-end><ArrowCorner /></template>
              </Button>
              <Button v-else variant="text" size="sm" :as="NuxtLink" :to="projectPath(project)">
                {{ text.openProject }}
                <template #icon-end><ArrowCorner /></template>
              </Button>
            </div>
          </div>
        </AccordionItem>
      </Accordion>

      <EmptyState v-else :title="t('account.projects.none')" :bordered="false" :animate="false" />
    </div>
  </ProfilePanel>
</template>

<script setup lang="ts">
/*
Projects panel: shows the registration JSON when unregistered, and the merged declared plus task-derived list when registered.
Usage example:
  <ProfileProjects :person="view.person" login="zevorn" :projects="projectItems"
    :moment-count="projectMomentCount" :project-path="projectPath"
    :registration-snippet="snippet" :register-url="registerUrl" />
*/
import {Accordion, AccordionItem, ArrowCorner, Button, EmptyState, Tag} from 'endfield-ui';
import {NuxtLink} from '#components';
import type {Participant} from '~~/shared/types';
import ProfilePanel from './ProfilePanel.vue';

const props = defineProps<{
  person: Participant | null;                          // registered profile; empty shows the registration hint
  login: string;                                       // builds participants/<login>.json when unregistered
  projects: Array<Record<string, any>>;                // project list already merged by useProfile
  momentCount: (project: Record<string, any>) => number; // moment count per project
  projectPath: (project: Record<string, any>) => string; // in-site URL opened from the project name
  registrationSnippet: string;                         // copy-ready registration JSON
  registerUrl: string;                                 // registration guide URL
}>();

const {t, locale, localized} = useI18n();
const copySnippetLabel = ref('');

// New microcopy stays in this component; the registration hint keeps reusing the existing account.* copy.
const text = computed(() => locale.value === 'zh'
  ? {openProject: '打开项目'}
  : {openProject: 'Open project'});

// The button keeps its label when copying fails; success only lights it up for 1.8s, same as before.
const copySnippet = async () => {
  try {
    await navigator.clipboard.writeText(props.registrationSnippet);
    copySnippetLabel.value = t('account.copied');
    window.setTimeout(() => { copySnippetLabel.value = ''; }, 1800);
  } catch {}
};
</script>

<style scoped>
.dossier-projects__body {
  padding: 0.85rem 1rem 1rem;
}

.dossier-projects__accordion :deep(.ef-accordion) {
  border-top: 0;
}

.dossier-projects__detail {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.dossier-projects__summary {
  margin: 0;
  font-size: var(--ef-text-sm);
  line-height: 1.6;
  color: var(--ef-ink-secondary);
}

.dossier-projects__stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.dossier-projects__stats strong {
  margin-left: 0.25rem;
  font-family: var(--ef-font-tech);
  font-variant-numeric: tabular-nums;
}

.dossier-projects__repos {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 1rem;
  padding-top: 0.65rem;
  border-top: 1px dashed var(--ef-line);
}

.dossier-projects__repos a {
  font-family: var(--ef-font-mono);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
  text-decoration: none;
  overflow-wrap: anywhere;
}

.dossier-projects__repos a:hover {
  color: var(--ef-accent-ink);
}

.dossier-projects__actions {
  display: flex;
  justify-content: flex-end;
}

.dossier-projects__register {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.dossier-projects__snippet {
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-sunken);
}

.dossier-projects__snippet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  padding: 0.6rem 0.75rem;
  border-bottom: 1px solid var(--ef-line);
}

.dossier-projects__snippet-head code {
  font-family: var(--ef-font-mono);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
  overflow-wrap: anywhere;
}

.dossier-projects__snippet-code {
  margin: 0;
  padding: 0.85rem;
  overflow-x: auto;
  font-family: var(--ef-font-mono);
  font-size: var(--ef-text-xs);
  line-height: 1.6;
  color: var(--ef-ink);
}
</style>
