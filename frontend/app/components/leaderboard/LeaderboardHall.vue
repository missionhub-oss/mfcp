<!--
Hall of fame panel: contributor / ambassador card wall, one of two tabs on the leaderboard page.
pages/leaderboard.vue passes active to toggle visibility; data reuses the same key from /api/leaderboard.
Usage: <LeaderboardHall :active="activeTab === 'hall'" />
-->
<template>
  <!-- The whole block is hidden when inactive; the outer TabPanel hides it once more -->
  <section id="hall-of-fame" class="lb-hall" :hidden="!active" aria-labelledby="hall-title">
    <!-- Inductee count: a lightweight archive entry for the page -->
    <div class="lb-hall-bar">
      <p class="lb-hall-count"><span class="lb-number">{{ entries.length }}</span> {{ c.count }}</p>
    </div>

    <!-- Single-row seamless auto-scrolling marquee when there is data; otherwise use the empty state below -->
    <div
      v-if="entries.length"
      class="lb-hall-marquee"
      :class="{'is-scrolling': entries.length > 1}"
      :style="{'--lb-hall-duration': `${entries.length * 6}s`}"
    >
      <div class="lb-hall-track">
        <div class="lb-hall-group">
          <AmbassadorCard v-for="person in entries" :key="person.github" :person="person" class="lb-hall-card" />
        </div>
        <div v-if="entries.length > 1" class="lb-hall-group" aria-hidden="true">
          <AmbassadorCard v-for="person in entries" :key="`dup-${person.github}`" :person="person" class="lb-hall-card" />
        </div>
      </div>
    </div>
    <EmptyState v-else id="hall-empty" :title="t('hall.empty')" :bordered="true" :animate="false" />

    <!-- Self-nomination link at the bottom, pointing to the community -->
    <div class="lb-hall-apply">
      <Button variant="text" :href="communityUrl" target="_blank" rel="noopener noreferrer">{{ t('hall.apply') }}</Button>
    </div>
  </section>
</template>

<script setup lang="ts">
import {Button, EmptyState} from 'endfield-ui';
import AmbassadorCard from './AmbassadorCard.vue';
import {communityUrl} from '~/utils/content';
import type {HallOfFameEntry} from '~~/shared/types';

defineProps<{active: boolean}>();   // Visibility follows the page tab state
const {t, locale} = useI18n();
// Same key as LeaderboardRanking: both share one /api/leaderboard result, no duplicate request
const {data} = await useAsyncData<{hallOfFame: {entries: HallOfFameEntry[]}}>('mfcp-leaderboard', () => $fetch('/api/leaderboard'));
const entries = computed(() => data.value?.hallOfFame.entries ?? []);

// Local microcopy: hall of fame panel only, not written to site/content.mjs
const c = computed(() => locale.value === 'zh'
  ? {count: '位入选成员'}
  : {count: 'members inducted'});
</script>

<style scoped lang="scss">
.lb-hall {
  min-width: 0;
}

.lb-hall-bar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-bottom: 1rem;
}

.lb-hall-count {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

.lb-number {
  font-size: var(--ef-text-xl);
  font-weight: 700;
  color: var(--ef-ink);
  margin-right: 0.25rem;
}

.lb-hall-marquee {
  overflow-x: auto;
  overflow-y: hidden;
  padding: 0.25rem 0 0.5rem;
  scrollbar-width: thin;
}

.lb-hall-marquee.is-scrolling {
  overflow: hidden;
  -webkit-mask-image: linear-gradient(to right, transparent, #000 2rem, #000 calc(100% - 2rem), transparent);
  mask-image: linear-gradient(to right, transparent, #000 2rem, #000 calc(100% - 2rem), transparent);
}

.lb-hall-track {
  display: flex;
  width: max-content;
}

.lb-hall-marquee.is-scrolling .lb-hall-track {
  animation: lb-hall-marquee var(--lb-hall-duration, 30s) linear infinite;
  will-change: transform;
}

.lb-hall-marquee.is-scrolling:hover .lb-hall-track,
.lb-hall-marquee.is-scrolling:focus-within .lb-hall-track {
  animation-play-state: paused;
}

.lb-hall-group {
  display: flex;
  flex-shrink: 0;
  gap: 1rem;
  padding-right: 1rem;
}

.lb-hall-card {
  flex: 0 0 17.5rem;
  width: 17.5rem;
}

@keyframes lb-hall-marquee {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(-50%, 0, 0);
  }
}

.lb-hall-apply {
  display: flex;
  justify-content: flex-end;
  margin-top: 1.5rem;
}

@media (max-width: 700px) {
  .lb-hall-card {
    flex-basis: 15.5rem;
    width: 15.5rem;
  }

  .lb-hall-marquee.is-scrolling {
    -webkit-mask-image: linear-gradient(to right, transparent, #000 1rem, #000 calc(100% - 1rem), transparent);
    mask-image: linear-gradient(to right, transparent, #000 1rem, #000 calc(100% - 1rem), transparent);
  }

  .lb-hall-bar {
    justify-content: flex-start;
  }

  .lb-hall-apply {
    justify-content: flex-start;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lb-hall-marquee.is-scrolling {
    overflow-x: auto;
    -webkit-mask-image: none;
    mask-image: none;
  }

  .lb-hall-marquee.is-scrolling .lb-hall-track {
    animation: none;
  }

  .lb-hall-group[aria-hidden='true'] {
    display: none;
  }
}
</style>
