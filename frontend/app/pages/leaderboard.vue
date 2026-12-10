<!--
Open Source Dojo route /leaderboard/: Endfield-style dojo stage on top, with leaderboard (default) and Hall of Fame tabs below.
Tab state stays out of the route and only writes #ranking / #hall; entering with #contributor-<login> locates the person directly.
Usage: /leaderboard/, /leaderboard/#ranking, /leaderboard/#hall
-->
<template>
  <main id="main" class="mfcp-page mfcp-page--home lb-page">
    <DojoStage
      :people="allParticipants"
      :selected-level="selectedLevel"
      @select-level="onSelectLevel"
    />

    <div class="mfcp-container lb-body">
      <!-- Two tabs: leaderboard first (default), Hall of Fame second -->
      <Tabs v-model="activeTab" variant="wedge" class="lb-tabs" @update:model-value="onTabChange">
        <TabList :aria-label="t('hall.tabsLabel')">
          <Tab value="ranking" id="hall-tab-ranking" data-leaderboard-tab="ranking">{{ t('hall.tab.ranking') }}</Tab>
          <Tab value="hall" id="hall-tab-hall" data-leaderboard-tab="hall">{{ t('hall.tab.hall') }}</Tab>
        </TabList>

        <!-- Both panels stay mounted and Tabs controls visibility with hidden; deep links and tab switches never refetch -->
        <TabPanel value="ranking" class="lb-panel">
          <LeaderboardRanking
            :active="activeTab === 'ranking'"
            :selected-level="selectedLevel"
            @clear-level="selectedLevel = null"
          />
        </TabPanel>
        <TabPanel value="hall" class="lb-panel">
          <LeaderboardHall :active="activeTab === 'hall'" />
        </TabPanel>
      </Tabs>
    </div>
  </main>
</template>

<script setup lang="ts">
import {Tab, TabList, TabPanel, Tabs} from 'endfield-ui';
import DojoStage from '~/components/leaderboard/DojoStage.vue';
import type {Participant} from '~~/shared/types';

const {t} = useI18n();
usePageBody({page: 'leaderboard', className: 'leaderboard-page'});
usePageSeo({titleKey: 'meta.title.leaderboard', descriptionKey: 'ranking.description', path: 'leaderboard/'});

const {data} = await useAsyncData<{leaderboard: Participant[]; participants: Participant[]}>('mfcp-leaderboard', () => $fetch('/api/leaderboard'));
const allParticipants = computed(() => data.value?.participants ?? data.value?.leaderboard ?? []);

// Default to the contributor leaderboard inside the Open Source Dojo
const activeTab = ref<'hall' | 'ranking'>('ranking');
const selectedLevel = ref<number | null>(null);

function onSelectLevel(level: number) {
  const next = selectedLevel.value === level ? null : level;
  selectedLevel.value = next;
  if (activeTab.value !== 'ranking') onTabChange('ranking');
  if (next !== null && import.meta.client) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector('.lb-body')?.scrollIntoView({behavior: reduced ? 'auto' : 'smooth', block: 'start'});
  }
}

// Changing tabs only rewrites the hash, without adding a history entry
function onTabChange(value: string) {
  const tab = value === 'hall' ? 'hall' : 'ranking';
  activeTab.value = tab;
  if (import.meta.client) history.replaceState(null, '', tab === 'hall' ? '#hall' : '#ranking');
}

// Address bar hash to tab; #contributor- deep links also belong to the ranking
function syncFromHash() {
  const hash = import.meta.client ? location.hash : '';
  if (hash === '#hall') activeTab.value = 'hall';
  else if (hash === '#ranking' || hash === '#leaderboard' || hash.startsWith('#contributor-')) activeTab.value = 'ranking';
}

// endfield's Tab generates its id with useId; after hydration, restore the ids the legacy site tests expect.
// Update the panel's aria-labelledby in step so screen reader associations stay intact.
function restoreTabIds() {
  document.querySelectorAll<HTMLElement>('[data-leaderboard-tab]').forEach(tab => {
    const key = tab.dataset.leaderboardTab;
    if (!key) return;
    const panel = document.getElementById(tab.getAttribute('aria-controls') ?? '');
    tab.id = `hall-tab-${key}`;
    if (panel) panel.setAttribute('aria-labelledby', tab.id);
  });
}

onNuxtReady(() => {
  syncFromHash();   // Choose the tab from the hash once the router and panels are ready
  nextTick(restoreTabIds);
});

onMounted(() => {
  syncFromHash();
  nextTick(restoreTabIds);
  window.addEventListener('hashchange', syncFromHash);   // Manual hash edits and in-site anchor clicks stay in sync
});

onBeforeUnmount(() => {
  window.removeEventListener('hashchange', syncFromHash);
});
</script>

<style scoped lang="scss">
.lb-page {
  display: flex;
  flex-direction: column;
}

.lb-body {
  padding-top: clamp(1.5rem, 3vw, 2.25rem);
}

.lb-panel {
  padding-top: clamp(1.25rem, 2.5vw, 1.75rem);
}
</style>
