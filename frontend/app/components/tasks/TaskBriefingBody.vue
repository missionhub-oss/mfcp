<!--
Themed mission briefing section cards: renders pre-split Markdown <h3> chapters as distinct Endfield Panels
(background, goals, acceptance criteria, requirements, references, contact, intro, general).
Preserves every original <h3> element verbatim inside ProseBody.
Usage:
  <TaskBriefingBody id="task-detail-body" :sections="sections" :fallback-html="emptyHtml" :lang="bodyLang" :issue-key="activeTask.number" />
-->
<template>
  <div :id="id" class="briefing-sections" :lang="lang">
    <template v-if="sections.length">
      <Panel
        v-for="(section, index) in sections"
        :key="`${issueKey}-${lang}-${index}`"
        class="briefing-card"
        :class="`briefing-card--${section.kind}`"
        :data-section="section.kind"
      >
        <PanelBody class="briefing-card__body">
          <span class="briefing-card__tag" aria-hidden="true">
            <span class="briefing-card__num">{{ String(index + 1).padStart(2, '0') }}</span>
            <span class="briefing-card__kind">{{ sectionTag(section.kind) }}</span>
          </span>
          <ProseBody class="briefing-card__prose" :html="section.html" :lang="lang" />
        </PanelBody>
      </Panel>
    </template>

    <Panel v-else-if="fallbackHtml" class="briefing-card briefing-card--general">
      <PanelBody class="briefing-card__body">
        <ProseBody class="briefing-card__prose" :html="fallbackHtml" :lang="lang" />
      </PanelBody>
    </Panel>
  </div>
</template>

<script setup lang="ts">
import {Panel, PanelBody} from 'endfield-ui';
import type {BriefSection, BriefSectionKind} from '~~/shared/types';
import ProseBody from '~/components/content/ProseBody.vue';

const props = defineProps<{
  id?: string;
  sections: BriefSection[];
  fallbackHtml?: string;
  lang: string;
  issueKey?: string | number;
}>();

const SECTION_TAGS: Record<BriefSectionKind, {zh: string; en: string}> = {
  intro: {zh: '概览', en: 'BRIEF'},
  background: {zh: '背景', en: 'CONTEXT'},
  goals: {zh: '目标', en: 'OBJECTIVES'},
  acceptance: {zh: '验收', en: 'ACCEPTANCE'},
  requirements: {zh: '要求', en: 'REQUIREMENTS'},
  references: {zh: '参考', en: 'REFERENCES'},
  contact: {zh: '联系', en: 'CONTACT'},
  general: {zh: '说明', en: 'DETAILS'},
};

function sectionTag(kind: BriefSectionKind) {
  const pair = SECTION_TAGS[kind] ?? SECTION_TAGS.general;
  return props.lang.startsWith('en') ? pair.en : pair.zh;
}
</script>

<style scoped lang="scss">
.briefing-sections {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.briefing-card {
  position: relative;
  min-width: 0;
  border: 1px solid var(--ef-line);
  border-left: 3px solid var(--ef-line-strong);
  background: var(--ef-surface);
  overflow: hidden;
  --card-accent: var(--ef-ink-secondary);
}

.briefing-card--background,
.briefing-card--intro {
  background: var(--ef-surface-sunken);
  border-left-color: var(--ef-ink-secondary);
  --card-accent: var(--ef-ink-secondary);
}

.briefing-card--goals {
  border-left-color: var(--ef-action);
  background: color-mix(in srgb, var(--ef-action) 4%, var(--ef-surface));
  --card-accent: var(--ef-accent-ink);
}

.briefing-card--acceptance {
  border-left-color: var(--ef-success);
  background: color-mix(in srgb, var(--ef-success) 4%, var(--ef-surface));
  --card-accent: var(--ef-success);
}

.briefing-card--references {
  border-left-color: var(--ef-info);
  background: color-mix(in srgb, var(--ef-info) 4%, var(--ef-surface));
  --card-accent: var(--ef-info);
}

.briefing-card--requirements {
  border-left-color: var(--ef-warning);
  background: color-mix(in srgb, var(--ef-warning) 4%, var(--ef-surface));
  --card-accent: var(--ef-warning);
}

.briefing-card--contact {
  border-left-color: var(--ef-line-strong);
  background: var(--ef-surface-sunken);
  --card-accent: var(--ef-ink-secondary);
}

.briefing-card__body {
  position: relative;
  min-width: 0;
  padding: 1rem 1.2rem;
}

.briefing-card__tag {
  position: absolute;
  top: 0.78rem;
  right: 1rem;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.14rem 0.48rem;
  border: 1px solid color-mix(in srgb, var(--card-accent) 32%, var(--ef-line));
  border-radius: 2px;
  background: color-mix(in srgb, var(--card-accent) 9%, var(--ef-surface));
  font-family: var(--ef-font-tech);
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--card-accent);
  pointer-events: none;
}

.briefing-card__num {
  font-variant-numeric: tabular-nums;
  opacity: 0.8;
}

.briefing-card__prose {
  min-width: 0;

  :deep(> h3:first-child) {
    margin-top: 0;
    margin-bottom: 0.75rem;
    padding-right: 5.5rem;
    padding-bottom: 0.55rem;
    border-bottom: 1px solid color-mix(in srgb, var(--card-accent) 24%, var(--ef-line));
    font-size: 1rem;
    font-weight: 700;
    color: var(--ef-ink);
  }

  :deep(> *:last-child) {
    margin-bottom: 0;
  }

  :deep(a) {
    overflow-wrap: anywhere;
  }

  :deep(pre) {
    max-width: 100%;
    overflow-x: auto;
  }

  :deep(table) {
    display: block;
    max-width: 100%;
    overflow-x: auto;
  }
}
</style>
