<!--
Leaderboard route /leaderboard/: the hall of fame and ranking tabs share one page.
Tab state stays out of the route and only writes #hall / #ranking; entering with #contributor-<login> locates the person directly.
Usage: /leaderboard/, /leaderboard/#hall
-->
<template>
  <main id="main" class="mfcp-container mfcp-page lb-page">
    <!-- The header swaps title and description with the current tab, so the panels do not repeat the intro -->
    <PageHeader
      meta="// MISSIONHUB · MFCP"
      :title="pageTitle"
      :description="pageDescription"
      divider
    >
      <template #title><span id="hall-title">{{ pageTitle }}</span></template>
    </PageHeader>

    <!-- Two tabs: Tabs provides tablist semantics and arrow / Home / End roaming -->
    <Tabs v-model="activeTab" variant="wedge" class="lb-tabs" @update:model-value="onTabChange">
      <TabList :aria-label="t('hall.tabsLabel')">
        <Tab value="hall" id="hall-tab-hall" data-leaderboard-tab="hall">{{ t('hall.tab.hall') }}</Tab>
        <Tab value="ranking" id="hall-tab-ranking" data-leaderboard-tab="ranking">{{ t('hall.tab.ranking') }}</Tab>
      </TabList>

      <!-- Both panels stay mounted and Tabs controls visibility with hidden; deep links and tab switches never refetch -->
      <TabPanel value="hall" class="lb-panel">
        <LeaderboardHall :active="activeTab === 'hall'" />
      </TabPanel>
      <TabPanel value="ranking" class="lb-panel">
        <LeaderboardRanking :active="activeTab === 'ranking'" />
      </TabPanel>
    </Tabs>
  </main>
</template>

<script setup lang="ts">
import {PageHeader, Tab, TabList, TabPanel, Tabs} from 'endfield-ui';

const {t} = useI18n();
usePageBody({page: 'leaderboard', className: 'leaderboard-page'});
usePageSeo({titleKey: 'meta.title.leaderboard', descriptionKey: 'hall.description', path: 'leaderboard/'});

// Default to the ranking; the hall of fame is the second choice
const activeTab = ref<'hall' | 'ranking'>('ranking');

// Header follows the tab: the existing i18n keys already provide both sets of title and description
const pageTitle = computed(() => activeTab.value === 'hall' ? t('hall.title') : t('ranking.title'));
const pageDescription = computed(() => activeTab.value === 'hall' ? t('hall.description') : t('ranking.description'));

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
  padding-top: clamp(1.25rem, 2.8vw, 2rem);
}

.lb-tabs {
  margin-top: clamp(1rem, 2vw, 1.5rem);
}

.lb-panel {
  padding-top: clamp(1rem, 2vw, 1.5rem);
}
</style>
