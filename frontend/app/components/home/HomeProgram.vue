<!--
Home "growth path": intro and rules links on the left, four-stage growth timeline in the middle, project cards at the bottom.
Rendered by pages/index.vue; project names come from /api/meta and stage copy lives in the copy table.
Usage: <HomeProgram />
-->
<template>
  <section id="program" class="home-program" :aria-label="t('program.title')">
    <div class="mfcp-container">
      <!-- Title and intro: section title on the left, description and two external links on the right -->
      <div class="home-program__intro">
        <SectionTitle latin="Growth Path" meta="// MFCP PROGRAM" :level="2">
          {{ t('program.title') }}
        </SectionTitle>

        <div class="home-program__lede">
          <p>{{ t('program.description') }}</p>
          <ButtonGroup align="start" gap="md">
            <Button variant="text" :href="guideUrl" target="_blank" rel="noopener noreferrer">
              {{ t('program.guide') }}
            </Button>
            <Button variant="text" :href="rulesUrl" target="_blank" rel="noopener noreferrer">
              {{ t('levels.rules') }}
            </Button>
          </ButtonGroup>
        </div>
      </div>

      <!-- Growth timeline: four stages with four keywords each; the first stage is the entry point -->
      <Panel class="home-program__roadmap">
        <PanelHeader variant="line" :level="3">
          {{ words.stages }}
          <template #extra>
            <Tag variant="outline" size="sm" numeric>{{ pad(stagesList.length) }}</Tag>
          </template>
        </PanelHeader>

        <div class="home-program__roadmap-body">
          <div class="home-program__timeline">
            <Timeline line="dashed" :aria-label="t('roadmap.aria')">
              <TimelineItem
                v-for="(stage, index) in stagesList"
                :key="stage.badge"
                :status="index === 0 ? 'current' : 'upcoming'"
                :date="t(stage.badge)"
                :title="t(stage.title)"
              >
                <div class="home-program__stage">
                  <p class="home-program__stage-sub">{{ t(stage.sub) }}</p>
                  <ul class="home-program__tags">
                    <li v-for="tag in stage.tags" :key="tag.key">
                      <NuxtLink v-if="tag.to" class="home-program__tag-link" :to="tag.to">
                        <Tag variant="outline" size="sm">{{ t(tag.key) }}</Tag>
                      </NuxtLink>
                      <Tag v-else variant="outline" size="sm">{{ t(tag.key) }}</Tag>
                    </li>
                  </ul>
                </div>
              </TimelineItem>
            </Timeline>
          </div>

          <!-- Level scale on the right: decorative only; it stretches the panel and gives L0→L4 depth -->
          <aside class="home-program__levels" aria-hidden="true">
            <GhostText variant="outline" class="home-program__levels-mark">L0—L4</GhostText>
            <ol class="home-program__levels-scale">
              <li v-for="(stage, index) in stagesList" :key="stage.badge">
                <span class="home-program__levels-bar" :style="{'--level': index + 1}"></span>
                <span>{{ t(stage.badge) }}</span>
              </li>
            </ol>
          </aside>
        </div>
      </Panel>

      <!-- Project cards: the id also sets the detail page URL; the whole card is clickable -->
      <div class="home-program__projects">
        <SectionTitle variant="plain" :level="3">{{ words.projects }}</SectionTitle>

        <div class="home-program__project-grid">
          <NuxtLink
            v-for="(project, index) in projects"
            :key="project.id"
            class="home-program__project"
            :to="`/projects/${project.id}/`"
          >
            <span class="home-program__project-bar" aria-hidden="true"></span>
            <span class="home-program__project-index" aria-hidden="true">{{ pad(index + 1) }}</span>
            <h4 class="home-program__project-name">{{ project.name }}</h4>
            <p class="home-program__project-copy">{{ t(`tracks.${project.id}`) }}</p>
            <span class="home-program__project-meta">
              <Tag variant="muted" size="sm">{{ words.track }}</Tag>
              <span class="home-program__project-cta">
                {{ t('tracks.roadmapCta') }}
                <ArrowCorner />
              </span>
            </span>
          </NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
// --- endfield components: section title, panel, timeline and tags ---
import {ArrowCorner, Button, ButtonGroup, GhostText, Panel, PanelHeader, SectionTitle, Tag, Timeline, TimelineItem} from 'endfield-ui';
import {repositoryUrl} from '~/utils/content';   // practice guide lives at docs/program.md in the repository

// All timeline copy comes from the copy table; this only sets the order and three internal links
type StageTag = {key: string; to?: string};
type Stage = {badge: string; title: string; sub: string; tags: StageTag[]};
const stagesList = computed<Stage[]>(() => [
  {
    badge: 'roadmap.s0.badge', title: 'roadmap.s0.title', sub: 'roadmap.s0.sub',
    tags: [
      {key: 'roadmap.s0.t1', to: '/tasks/'},
      {key: 'roadmap.s0.t2', to: '/profile/'},
      {key: 'roadmap.s0.t3'},
      {key: 'roadmap.s0.t4'},
    ],
  },
  {
    badge: 'roadmap.s1.badge', title: 'roadmap.s1.title', sub: 'roadmap.s1.sub',
    tags: [
      {key: 'roadmap.s1.t1'},
      {key: 'roadmap.s1.t2'},
      {key: 'roadmap.s1.t3'},
      {key: 'roadmap.s1.t4'},
    ],
  },
  {
    badge: 'roadmap.s2.badge', title: 'roadmap.s2.title', sub: 'roadmap.s2.sub',
    tags: [
      {key: 'roadmap.s2.t1'},
      {key: 'roadmap.s2.t2'},
      {key: 'roadmap.s2.t3', to: '/profile/'},
      {key: 'roadmap.s2.t4'},
    ],
  },
  {
    badge: 'roadmap.s3.badge', title: 'roadmap.s3.title', sub: 'roadmap.s3.sub',
    tags: [
      {key: 'roadmap.s3.t1'},
      {key: 'roadmap.s3.t2'},
      {key: 'roadmap.s3.t3'},
      {key: 'roadmap.s3.t4'},
    ],
  },
]);

const {t, locale} = useI18n();
const {data: site} = await useSiteMeta();
const projects = computed(() => site.value?.projects ?? []);   // order matches the home project grid and is decided by site/content.mjs
const rulesUrl = computed(() => site.value?.rulesUrl ?? '');   // rules page URL comes with the build data
const guideUrl = `${repositoryUrl}/blob/main/docs/program.md`;

// Panel title and project subheading are new UI copy, used directly after localization
const words = computed(() => locale.value === 'en'
  ? {stages: 'Growth stages', projects: 'Open projects', track: 'Track'}
  : {stages: '成长阶段', projects: '参与项目', track: '赛道'});

// Stage and project numbers share zero padding so one place never shows 1 and another 01
const pad = (value: number) => String(value).padStart(2, '0');
</script>

<style scoped lang="scss">
.home-program {
  padding-block: clamp(3rem, 7vw, 6rem);
  border-bottom: 1px solid var(--ef-line);
}

/* --- Title and intro --- */
.home-program__intro {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: clamp(1.5rem, 5vw, 5rem);
  align-items: start;
}

.home-program__lede {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1.25rem;
}

.home-program__lede p {
  max-width: 62ch;
  margin: 0;
  font-size: var(--ef-text-base);
  line-height: 1.8;
  color: var(--ef-ink-secondary);
}

/* --- Growth timeline --- */
.home-program__roadmap {
  margin-top: clamp(2rem, 4vw, 3rem);
}

/* Keep PanelHeader breathing room aligned with the panel body */
.home-program__roadmap :deep(.ef-panel-header) {
  padding-block: 0.75rem;
}

.home-program__roadmap-body {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: clamp(1rem, 3vw, 2.5rem);
}

.home-program__timeline {
  min-width: 0;
  padding: clamp(1rem, 2.6vw, 2rem);
}

/* --- Level scale on the right --- */
.home-program__levels {
  display: flex;
  min-width: 0;
  flex-direction: column;
  justify-content: center;
  gap: 1.5rem;
  padding: clamp(1rem, 2.6vw, 2rem);
  border-left: 1px solid var(--ef-line);
}

.home-program__levels-mark {
  font-size: clamp(2.25rem, 4.6vw, 4.25rem);
}

.home-program__levels-scale {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.home-program__levels-scale li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 1rem;
  align-items: center;
  padding-block: 0.625rem;
  border-top: 1px solid var(--ef-line);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.home-program__levels-bar {
  width: calc(var(--level) * 25%);
  height: 0.375rem;
  background: var(--ef-line-strong);
}

.home-program__levels-scale li:first-child .home-program__levels-bar {
  background: var(--ef-action);
}

.home-program__stage {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.home-program__stage-sub {
  margin: 0;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

.home-program__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.home-program__tag-link {
  display: inline-flex;
  text-decoration: none;
}

.home-program__tag-link:hover :deep(.ef-tag),
.home-program__tag-link:focus-visible :deep(.ef-tag) {
  border-color: var(--ef-accent-ink);
  color: var(--ef-accent-ink);
}

.home-program__tag-link:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}

/* --- Project cards --- */
.home-program__projects {
  margin-top: clamp(2.5rem, 5vw, 4rem);
}

.home-program__project-grid {
  --project-cols: 3;
  --project-gap: clamp(0.75rem, 1.6vw, 1.125rem);
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--project-gap);
  margin-top: 1.25rem;
}

.home-program__project {
  position: relative;
  display: flex;
  flex: 0 0 calc((100% - var(--project-gap) * (var(--project-cols) - 1)) / var(--project-cols));
  min-width: 0;
  flex-direction: column;
  gap: 0.5rem;
  padding: clamp(1rem, 2vw, 1.5rem);
  border: 1px solid var(--ef-line);
  background: var(--ef-surface);
  color: var(--ef-ink);
  text-decoration: none;
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard);
}

/* Top signal bar: fills in from the left on hover, matching MediaCard's hover line */
.home-program__project-bar {
  position: absolute;
  top: -1px;
  right: -1px;
  left: -1px;
  height: 2px;
  transform: scaleX(0);
  transform-origin: left;
  background: var(--ef-action);
  transition: transform var(--ef-duration-base) var(--ef-ease-standard);
}

.home-program__project:hover,
.home-program__project:focus-visible {
  border-color: var(--ef-line-strong);
  background: var(--ef-surface-raised);
}

.home-program__project:hover .home-program__project-bar,
.home-program__project:focus-visible .home-program__project-bar {
  transform: scaleX(1);
}

.home-program__project:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}

.home-program__project-index {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-tertiary);
}

.home-program__project-name {
  margin: 0;
  font-family: var(--ef-font-display);
  font-size: var(--ef-text-2xl);
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
}

.home-program__project-copy {
  margin: 0;
  font-size: var(--ef-text-sm);
  line-height: 1.7;
  color: var(--ef-ink-secondary);
}

.home-program__project-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: auto;
  padding-top: 1rem;
  border-top: 1px solid var(--ef-line);
}

.home-program__project-cta {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

.home-program__project:hover .home-program__project-cta,
.home-program__project:focus-visible .home-program__project-cta {
  color: var(--ef-ink);
}

/* --- Narrow screens: intro wraps below the title, timeline tags keep wrapping --- */
@media (max-width: 900px) {
  .home-program__intro {
    grid-template-columns: minmax(0, 1fr);
  }

  .home-program__roadmap-body {
    grid-template-columns: minmax(0, 1fr);
  }

  .home-program__levels {
    border-top: 1px solid var(--ef-line);
    border-left: 0;
  }

  .home-program__project-grid {
    --project-cols: 2;
  }
}

@media (max-width: 640px) {
  .home-program__timeline {
    padding: 1rem;
  }

  .home-program__levels {
    display: none;
  }

  .home-program__project-grid {
    --project-cols: 1;
  }

  .home-program__project-name {
    font-size: var(--ef-text-xl);
  }
}
</style>
