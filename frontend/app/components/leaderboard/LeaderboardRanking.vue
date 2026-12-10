<!--
Leaderboard panel: search by login, an expandable list of 10 people per page, pagination and empty state.
pages/leaderboard.vue passes active; a #contributor-<login> deep link jumps to that page and expands the person.
Usage: <LeaderboardRanking :active="activeTab === 'ranking'" />
-->
<template>
  <!-- The whole block is hidden when inactive; the outer TabPanel hides it once more -->
  <section ref="section" id="leaderboard" class="lb-ranking" :hidden="!active" aria-labelledby="ranking-title">
    <!-- The page header already shows the title and description; this is only a hidden heading for screen readers and paging focus -->
    <h2 id="ranking-title" ref="title" class="lb-sr" tabindex="-1">{{ t('ranking.title') }}</h2>

    <!-- Search and result status -->
    <div class="lb-toolbar">
      <div class="lb-status-group">
        <p class="lb-status" role="status" aria-live="polite">
          <span id="visible-count">{{ matches.length }}</span> {{ t('people.count') }}
          <span class="lb-status-divider" aria-hidden="true">/</span>
          <span>{{ pageLabel(page, pageCount) }}</span>
        </p>
        <Button
          v-if="selectedLevel !== null"
          variant="text"
          size="sm"
          class="lb-level-clear"
          @click="emit('clear-level')"
        >L{{ selectedLevel }} · {{ t('dojo.filterClear') }}</Button>
      </div>

      <Field class="lb-search" :label="t('people.search')" :help="c.searchHelp" control-id="search">
        <Input variant="outline" v-model="query" type="search" autocomplete="off" :placeholder="t('people.search')" size="md">
          <template #start>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>
          </template>
        </Input>
      </Field>
    </div>

    <!-- Site-wide totals, counting only the leaderboard returned by the current API -->
    <div class="lb-overview">
      <Stat :label="c.totalXp" :value="totalXp" />
      <Stat :label="c.totalTasks" :value="totalTasks" />
      <Stat :label="c.ranked" :value="people.length" />
    </div>

    <!-- List: one row per person; the title row is the summary, the expanded body goes to PersonListCard -->
    <Accordion v-if="matches.length" id="contributor-grid" v-model="openItems" multiple class="lb-list">
      <AccordionItem
        v-for="person in visiblePeople"
        :id="`contributor-${loginKey(person)}`"
        :key="person.id"
        :value="loginKey(person)"
        :data-login="loginKey(person)"
        :data-level="person.level"
        :data-xp="person.stats.experience"
        :data-rank="person.rank"
        class="lb-list-item"
      >
        <template #title>
          <span class="lb-person">
            <Tag class="lb-rank" :variant="isTop(person) ? 'accent' : 'outline'" numeric>{{ person.rank ?? '—' }}</Tag>
            <ProgressRing
              class="lb-ring"
              :value="levelProgress(person)"
              :size="52"
              :thickness="3"
              :aria-label="`${c.progressLabel} ${levelProgress(person)}%`"
            >
              <Avatar :name="person.login" :src="person.avatarUrl" alt="" size="md" />
            </ProgressRing>
            <span class="lb-identity">
              <strong>{{ person.login }}</strong>
              <span>L{{ person.level }} · {{ t(`level.${person.level}`) }}</span>
            </span>
            <span class="lb-metrics">
              <span class="lb-xp"><strong>{{ person.stats.experience }}</strong> XP</span>
              <span class="lb-task-count"><strong>{{ person.stats.tasks }}</strong> {{ t('profile.tasks') }}</span>
            </span>
          </span>
        </template>

        <PersonListCard :person="person" />
      </AccordionItem>
    </Accordion>

    <!-- Keep the pagination component but hide it with a single page, matching the old behavior -->
    <Pagination
      v-show="pageCount > 1"
      id="pagination"
      class="lb-pagination"
      :page="page"
      :page-count="pageCount"
      :prev-label="t('pagination.previous')"
      :next-label="t('pagination.next')"
      :page-label="pageLabel"
      :aria-label="t('pagination.label')"
      @update:page="goToPage"
    />

    <!-- No matches: explain why and offer a button to clear the search -->
    <EmptyState v-if="!matches.length" id="people-empty" :title="t('people.empty')" :description="c.emptyHint" :animate="false">
      <template #action>
        <Button id="clear-filters" variant="light" @click="clearSearch">{{ t('people.clear') }}</Button>
      </template>
    </EmptyState>

    <p class="lb-note">{{ t('ranking.note') }} {{ t('ghfind.note') }}</p>
  </section>
</template>

<script setup lang="ts">
import {
  Accordion,
  AccordionItem,
  Avatar,
  Button,
  EmptyState,
  Field,
  Input,
  Pagination,
  ProgressRing,
  Stat,
  Tag,
} from 'endfield-ui';
import PersonListCard from './PersonListCard.vue';
import type {Participant} from '~~/shared/types';

interface LeaderboardPayload {
  leaderboard: Participant[];
  participants?: Participant[];
}

const props = withDefaults(defineProps<{
  active: boolean;   // Visibility follows the page tab state
  selectedLevel?: number | null;
}>(), {
  selectedLevel: null,
});
const emit = defineEmits<{'clear-level': []}>();

// --- Pagination and data ---
const pageSize = 10;   // 10 people per page, same as the legacy site; changing this affects page count and deep links
const {t, locale} = useI18n();
const {data} = await useAsyncData<LeaderboardPayload>('mfcp-leaderboard', () => $fetch('/api/leaderboard'));   // Shares one request with the hall of fame
const people = computed(() => data.value?.leaderboard ?? []);
const allParticipants = computed(() => data.value?.participants ?? people.value);
const query = ref('');
const currentPage = ref(1);
const openItems = ref<string[]>([]);   // Logins currently expanded, handed to the Accordion's multiple mode
const section = ref<HTMLElement | null>(null);
const title = ref<HTMLElement | null>(null);
const route = useRoute();

// --- Local microcopy: leaderboard scope only, not written to site/content.mjs ---
const c = computed(() => locale.value === 'zh'
  ? {
      totalXp: '累计 XP',
      totalTasks: '验收任务',
      ranked: '榜上贡献者',
      searchHelp: '只匹配 GitHub 登录名。',
      emptyHint: '换一个登录名再试，或清除搜索。',
      progressLabel: '下一等级进度',
    }
  : {
      totalXp: 'Total XP',
      totalTasks: 'Accepted tasks',
      ranked: 'Ranked contributors',
      searchHelp: 'Matches GitHub logins only.',
      emptyHint: 'Try another login, or clear the search.',
      progressLabel: 'Progress to next level',
    });

// --- Search & optional dojo level filter: include unranked senior mentors when filtering by their level ---
const loginKey = (person: Participant) => String(person.login).toLowerCase();
const matches = computed(() => {
  const value = query.value.trim().toLowerCase();
  const source = props.selectedLevel === null ? people.value : allParticipants.value;
  return source.filter(person =>
    (props.selectedLevel === null || person.level === props.selectedLevel) &&
    loginKey(person).includes(value),
  );
});

// --- Pagination derived values ---
const pageCount = computed(() => Math.max(1, Math.ceil(matches.value.length / pageSize)));   // An empty list still counts as 1 page, avoiding 0/0
const page = computed(() => Math.min(currentPage.value, pageCount.value));   // A narrower search can push the current page out of range; clamp it here
const visiblePeople = computed(() => matches.value.slice((page.value - 1) * pageSize, page.value * pageSize));   // Render the current page only

// --- Header stats ---
const totalXp = computed(() => people.value.reduce((sum, person) => sum + person.stats.experience, 0));
const totalTasks = computed(() => people.value.reduce((sum, person) => sum + person.stats.tasks, 0));

// Avatar ring: average the completion of each next-level criterion into one percentage
function levelProgress(person: Participant) {
  if (!person.criteria.length) return 0;
  const ratios = person.criteria.map(criterion => criterion.required > 0
    ? Math.min(Math.max(criterion.current / criterion.required, 0), 1)
    : 1);
  return Math.round((ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length) * 100);
}

const isTop = (person: Participant) => (person.rank ?? 0) > 0 && (person.rank ?? 0) <= 3;

// Return to page one whenever the search or selected dojo rank changes
watch([query, () => props.selectedLevel], () => {currentPage.value = 1;}, {flush: 'sync'});

// --- Paging: clamp the boundary, move focus to the heading, then scroll the list back to the top ---
function goToPage(next: number) {
  currentPage.value = Math.max(1, Math.min(next, pageCount.value));
  title.value?.focus({preventScroll: true});   // Screen reader users hear the list heading first after paging
  section.value?.scrollIntoView({block: 'start'});
}

// Pager status text that follows the current locale; a computed keeps Pagination's aria-live in sync
const pageLabel = computed(() => (current: number, total: number) =>
  locale.value === 'zh' ? `第 ${current} / ${total} 页` : `Page ${current} of ${total}`);

// Return focus to the input after clearing the search so typing can continue
async function clearSearch() {
  query.value = '';
  emit('clear-level');
  currentPage.value = 1;
  await nextTick();
  document.getElementById('search')?.focus();
}

// --- Deep links: #contributor-<login> jumps to the page and expands that person ---
async function applyContributorHash(hash = '') {
  if (!import.meta.client) return;
  const value = hash || route.hash || location.hash;
  if (!value.startsWith('#contributor-')) return;
  let login = '';
  try {
    login = decodeURIComponent(value.slice('#contributor-'.length)).toLowerCase();
  } catch {
    return;   // Treat an invalid encoding as no match
  }
  const index = people.value.findIndex(person => loginKey(person) === login);
  if (index < 0) return;
  query.value = '';   // Clear the search and rank filter first, otherwise the target may be filtered out
  emit('clear-level');
  currentPage.value = Math.floor(index / pageSize) + 1;
  openItems.value = [login];   // Deep links expand the details directly
  await nextTick();
  const target = document.getElementById(`contributor-${login}`);
  if (!target) return;
  target.scrollIntoView({block: 'center'});
}

// --- Handle deep links after mount ---
onNuxtReady(() => nextTick(() => applyContributorHash()));   // Locate after the router restores the initial hash
watch(() => route.hash, () => nextTick(() => applyContributorHash()), {flush: 'post'});
watch(() => people.value.length, () => {
  if (route.hash.startsWith('#contributor-')) nextTick(() => applyContributorHash());   // Locate once the data has arrived
}, {flush: 'post'});
const onHashChange = () => applyContributorHash();

onMounted(() => {
  applyContributorHash();
  window.addEventListener('hashchange', onHashChange);   // In-page hash changes also locate
});

// --- Remove the hash listener on unmount ---
onBeforeUnmount(() => {
  window.removeEventListener('hashchange', onHashChange);
});
</script>

<style scoped lang="scss">
.lb-ranking {
  min-width: 0;
}

.lb-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.lb-toolbar {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 1.5rem 3rem;
}

.lb-status-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  margin-bottom: 0.35rem;
}

.lb-status {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  line-height: 1.6;
  color: var(--ef-ink-secondary);
}

.lb-status-divider {
  margin-inline: 0.5rem;
  color: var(--ef-ink-tertiary);
}

.lb-search {
  width: min(100%, 22rem);
  flex-shrink: 0;
}

.lb-overview {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(0.75rem, 2vw, 1.5rem);
  margin-top: clamp(1.5rem, 3vw, 2rem);
  padding-block: clamp(1rem, 2.5vw, 1.5rem);
  border-block: 1px solid var(--ef-line);
}

/* Avatar 0.1.0 keeps the initial on the same line after the image loads; stack the initial back beneath the image */
.lb-ring :deep(.ef-avatar__image) {
  position: relative;
  z-index: 1;
}

.lb-ring :deep(.ef-avatar__fallback) {
  position: absolute;
  inset: 0;
}

.lb-list {
  margin-top: clamp(1rem, 2.5vw, 1.5rem);
}

.lb-list-item {
  container-type: inline-size;
}

/* Summary row: rank, avatar ring, identity, XP and task count */
.lb-person {
  display: flex;
  width: 100%;
  min-width: 0;
  align-items: center;
  gap: clamp(0.5rem, 1.5vw, 1rem);
}

.lb-rank {
  flex-shrink: 0;
}

.lb-ring {
  flex-shrink: 0;
}

.lb-identity {
  display: flex;
  min-width: 0;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 0.2rem;
}

.lb-identity strong {
  overflow: hidden;
  font-size: var(--ef-text-base);
  font-weight: 600;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lb-identity span {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.lb-metrics {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: clamp(0.75rem, 2vw, 1.5rem);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
  white-space: nowrap;
}

.lb-metrics strong {
  font-size: var(--ef-text-lg);
  font-weight: 700;
  color: var(--ef-accent-ink);
}

.lb-task-count {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.1rem;
}

.lb-pagination {
  margin-top: clamp(1.25rem, 3vw, 2rem);
}

.lb-note {
  margin-top: 1.25rem;
  font-size: var(--ef-text-xs);
  line-height: 1.7;
  color: var(--ef-ink-tertiary);
}

@media (max-width: 900px) {
  .lb-toolbar {
    align-items: stretch;
    flex-direction: column;
    gap: 1rem;
  }

  .lb-search {
    width: 100%;
    max-width: 26rem;
  }
}

@media (max-width: 700px) {
  .lb-overview {
    gap: 0.5rem;
  }

  .lb-overview :deep(.ef-stat) {
    padding-left: 0.625rem;
  }

  .lb-overview :deep(.ef-stat__value) {
    font-size: var(--ef-text-2xl);
  }

  .lb-task-count {
    display: none;
  }

  .lb-metrics {
    gap: 0.5rem;
  }

  .lb-metrics strong {
    font-size: var(--ef-text-base);
  }

  .lb-list-item :deep(.ef-accordion-item__trigger) {
    padding-inline: 0.75rem;
  }
}
</style>
