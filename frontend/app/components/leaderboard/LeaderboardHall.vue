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

    <!-- Lay out the cards when there is data; otherwise use the empty state below -->
    <div v-if="entries.length" class="lb-hall-grid">
      <AmbassadorCard v-for="person in entries" :key="person.github" :person="person" />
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

.lb-hall-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
}

.lb-hall-apply {
  display: flex;
  justify-content: flex-end;
  margin-top: 1.5rem;
}

@media (max-width: 1199px) {
  .lb-hall-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 700px) {
  .lb-hall-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .lb-hall-bar {
    justify-content: flex-start;
  }

  .lb-hall-apply {
    justify-content: flex-start;
  }
}
</style>
