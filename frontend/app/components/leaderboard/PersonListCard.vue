<!--
Single-person detail: ghfind cards and contribution timeline, plus XP / tasks / PRs and next-level criteria.
Placed by LeaderboardRanking in the expanded area of an AccordionItem; can also be previewed alone in the gallery.
Usage: <PersonListCard :person="person" />
-->
<template>
  <div ref="root" class="lb-detail">
    <!-- Left column: open-source footprint and contribution history -->
    <Panel class="lb-ghfind">
      <PanelHeader variant="line" :level="4">
        <span class="lb-wordmark">ghfind</span>
        <template #extra><span class="lb-handle">@{{ person.login }}</span></template>
      </PanelHeader>

      <PanelBody class="lb-ghfind-body">
        <div class="lb-ghfind-badge-row">
          <span class="lb-ghfind-badge">
            <img :src="`https://ghfind.com/api/badge/${person.login}?lang=${locale}`" data-ghfind-image="badge" :alt="t('ghfind.badgeAlt')" height="20" loading="lazy" decoding="async" @load="syncGhfindImage" @error="syncGhfindImage">
            <span class="lb-fallback" data-ghfind-fallback hidden>{{ t('ghfind.unavailable') }}</span>
          </span>
          <p class="lb-invitation">{{ t('ghfind.invitation') }}</p>
        </div>

        <a class="lb-ghfind-card" :href="`https://ghfind.com/u/${person.login}`" target="_blank" rel="noopener noreferrer">
          <img :src="`https://ghfind.com/api/card/mini/${person.login}?variant=bars&theme=dark&lang=${locale}`" data-ghfind-image="card" :alt="t('ghfind.cardAlt')" width="440" height="200" loading="lazy" decoding="async" @load="syncGhfindImage" @error="syncGhfindImage">
          <span class="lb-card-fallback" data-ghfind-fallback hidden><span class="lb-wordmark">ghfind</span>{{ t('ghfind.cardUnavailable') }}</span>
        </a>

        <div class="lb-links">
          <Button variant="text" size="sm" :href="`https://ghfind.com/u/${person.login}`" target="_blank" rel="noopener noreferrer">{{ t('ghfind.visit') }}</Button>
          <Button variant="text" size="sm" :href="person.githubUrl" target="_blank" rel="noopener noreferrer">GitHub</Button>
          <Button variant="text" size="sm" :href="person.recordUrl" target="_blank" rel="noopener noreferrer">{{ t('profile.record') }}</Button>
        </div>

        <p class="lb-section-label">// {{ t('profile.history') }}</p>
        <Timeline v-if="person.history.length" :max-height="280" :aria-label="t('profile.history')">
          <TimelineItem v-for="(event, index) in person.history" :key="`${event.at}-${event.href}`" :status="index === 0 ? 'current' : 'past'" :date="formatDate(event.at, {year: 'numeric', month: 'short', day: 'numeric'})">
            <template #title>
              <a class="lb-history-link" :href="event.href" target="_blank" rel="noopener noreferrer">{{ localized(event.title) }} <span aria-hidden="true">↗</span></a>
            </template>
          </TimelineItem>
        </Timeline>
        <p v-else class="lb-muted">{{ t('profile.noHistory') }}</p>
      </PanelBody>
    </Panel>

    <!-- Right column: stats and level-up criteria -->
    <Panel class="lb-progress">
      <PanelHeader variant="line" :level="4">
        {{ t('profile.next') }} L{{ person.nextLevel ?? person.level + 1 }}
        <template #extra><Tag variant="outline" numeric>L{{ person.level }}</Tag></template>
      </PanelHeader>

      <PanelRows>
        <PanelRow label="XP">{{ person.stats.experience }}</PanelRow>
        <PanelRow :label="t('profile.tasks')">{{ person.stats.tasks }}</PanelRow>
        <PanelRow :label="t('profile.prs')">{{ person.stats.pull_requests }}</PanelRow>
      </PanelRows>

      <PanelBody class="lb-criteria">
        <template v-if="person.criteria.length">
          <div v-for="criterion in person.criteria" :key="criterion.key" class="lb-criterion">
            <div class="lb-criterion-head">
              <span>{{ t(`criterion.${criterion.key}`) }}</span>
              <span class="lb-number">{{ criterion.current }} / {{ criterion.required }}</span>
            </div>
            <Progress :value="criterion.value" :max="Math.max(criterion.required, 1)" size="sm" :aria-label="t(`criterion.${criterion.key}`)" />
          </div>
          <p class="lb-criteria-note">{{ t('profile.progressNote') }}<template v-if="person.level === 2"> {{ t('profile.review') }}</template></p>
        </template>
        <p v-else class="lb-muted">{{ person.level >= 4 ? t('profile.l4') : t('profile.progressNote') }}</p>
      </PanelBody>
    </Panel>
  </div>
</template>

<script setup lang="ts">
import {Button, Panel, PanelBody, PanelHeader, PanelRow, PanelRows, Progress, Tag, Timeline, TimelineItem} from 'endfield-ui';
import type {Participant} from '~~/shared/types';

defineProps<{person: Participant}>();   // The leaderboard entry comes from the parent; this component only renders it

const {t, localized, formatDate, locale} = useI18n();
const root = ref<HTMLDivElement | null>(null);

// --- Show a text fallback when the ghfind badge or card fails to load ---
function syncGhfindImage(event: Event) {
  const image = event.currentTarget as HTMLImageElement;
  const failed = image.complete && image.naturalWidth === 0;
  image.hidden = failed;
  const fallback = image.parentElement?.querySelector<HTMLElement>('[data-ghfind-fallback]');
  if (fallback) fallback.hidden = !failed;
}

// --- Fix up external images that failed before listeners were bound, after mount ---
onMounted(() => {
  root.value?.querySelectorAll<HTMLImageElement>('[data-ghfind-image]').forEach(image => {
    const failed = image.complete && image.naturalWidth === 0;
    image.hidden = failed;
    const fallback = image.parentElement?.querySelector<HTMLElement>('[data-ghfind-fallback]');
    if (fallback) fallback.hidden = !failed;
  });
});
</script>

<style scoped lang="scss">
.lb-detail {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
  gap: 1rem;
  padding-top: 0.5rem;
  align-items: start;
}

.lb-wordmark {
  font-family: var(--ef-font-display);
  font-size: var(--ef-text-base);
  font-weight: 800;
  letter-spacing: 0.02em;
}

.lb-handle {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.lb-ghfind-body {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.lb-ghfind-badge-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
}

.lb-ghfind-badge {
  display: inline-flex;
  min-height: 20px;
  align-items: center;
}

.lb-ghfind-badge img {
  display: block;
  width: auto;
  height: 20px;
}

.lb-invitation {
  margin: 0;
  font-size: var(--ef-text-xs);
  line-height: 1.6;
  color: var(--ef-ink-secondary);
}

.lb-ghfind-card {
  display: block;
  overflow: hidden;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-sunken);
}

.lb-ghfind-card img {
  display: block;
  width: 100%;
  height: auto;
}

.lb-card-fallback {
  display: flex;
  min-height: 8rem;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 1.5rem;
  font-size: var(--ef-text-sm);
  line-height: 1.6;
  text-align: center;
  color: var(--ef-ink-secondary);
}

.lb-card-fallback .lb-wordmark {
  font-size: var(--ef-text-2xl);
}

.lb-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
}

.lb-section-label {
  margin: 0.5rem 0 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.lb-history-link {
  color: inherit;
  text-decoration: none;
}

.lb-history-link:hover {
  color: var(--ef-accent-ink);
}

.lb-muted {
  margin: 0;
  font-size: var(--ef-text-sm);
  line-height: 1.6;
  color: var(--ef-ink-secondary);
}

.lb-criteria {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.lb-criterion {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.lb-criterion-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  font-size: var(--ef-text-sm);
}

.lb-number {
  flex-shrink: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.lb-criteria-note {
  margin: 0;
  font-size: var(--ef-text-xs);
  line-height: 1.6;
  color: var(--ef-ink-secondary);
}

.lb-detail [hidden] {
  display: none !important;
}

@media (max-width: 900px) {
  .lb-detail {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
