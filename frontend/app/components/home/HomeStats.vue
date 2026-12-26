<!--
Home stats strip: community members, contributors, total tasks and in-progress tasks; all four cells are clickable.
Rendered by pages/index.vue; a trailing "+" marks an approximate member count, and the first cell jumps to the join section on this page.
Usage: <HomeStats />
-->
<template>
  <section class="home-stats" :aria-label="label">
    <div class="mfcp-container home-stats__grid">
      <!-- Community members: a "+" is appended when approximate is true; an on-page anchor, no navigation -->
      <a class="home-stats__item" href="#join">
        <Stat :label="t('stats.community')">
          <template #value>
            <RollingNumber :value="community?.members ?? 0" :format="memberFormat" />
          </template>
        </Stat>
        <span class="home-stats__arrow" aria-hidden="true"><ArrowCorner :size="14" /></span>
      </a>

      <!-- Contributor leaderboard: opens in a new tab so the home page stays visible -->
      <NuxtLink class="home-stats__item" to="/leaderboard/" target="_blank" rel="noopener noreferrer">
        <Stat :label="t('stats.people')">
          <template #value><RollingNumber :value="stats?.participants ?? 0" /></template>
        </Stat>
        <span class="home-stats__arrow" aria-hidden="true"><ArrowCorner :size="14" /></span>
      </NuxtLink>

      <!-- All tasks: the plain /tasks/ page starts from the available ones -->
      <NuxtLink class="home-stats__item" to="/tasks/?status=all" target="_blank" rel="noopener noreferrer">
        <Stat :label="t('stats.tasks')">
          <template #value><RollingNumber :value="stats?.tasks ?? 0" /></template>
        </Stat>
        <span class="home-stats__arrow" aria-hidden="true"><ArrowCorner :size="14" /></span>
      </NuxtLink>

      <!-- In progress: opens the task page with status=claimed already applied -->
      <NuxtLink class="home-stats__item" to="/tasks/?status=claimed" target="_blank" rel="noopener noreferrer">
        <Stat :label="t('stats.inProgress')">
          <template #value><RollingNumber :value="stats?.inProgressTasks ?? 0" /></template>
        </Stat>
        <span class="home-stats__arrow" aria-hidden="true"><ArrowCorner :size="14" /></span>
      </NuxtLink>
    </div>
  </section>
</template>

<script setup lang="ts">
// --- endfield components: stat block + numbers that roll in on viewport entry ---
import {ArrowCorner, RollingNumber, Stat} from 'endfield-ui';

// --- Data comes from the same /api/meta the layout already fetched; no extra request here ---
const {t, locale} = useI18n();
const {data: site} = await useSiteMeta();
const community = computed(() => site.value?.community);
const stats = computed(() => site.value?.stats);

// The member count may be approximate; RollingNumber calls this every frame, so the plus sign follows the data
const memberFormat = (value: number) => `${Math.round(value)}${community.value?.approximate ? '+' : ''}`;

// The strip has no visible heading; a localized short phrase tells screen readers what this block is
const label = computed(() => locale.value === 'en' ? 'Program data' : '项目数据');
</script>

<style scoped lang="scss">
/* --- Strip: a line above and below, four cells split by vertical rules --- */
.home-stats {
  border-bottom: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
}

.home-stats__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.home-stats__item {
  position: relative;
  display: block;
  min-width: 0;
  padding: clamp(1.25rem, 2.6vw, 2rem) clamp(1rem, 2vw, 1.75rem);
  border-left: 1px solid var(--ef-line);
  color: var(--ef-ink);
  text-decoration: none;
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard);
}

.home-stats__item:first-child {
  border-left: 0;
  padding-left: 0;
}

.home-stats__item:hover,
.home-stats__item:focus-visible {
  background: var(--ef-surface-muted);
}

/* On hover, swap the stat block's left ink line for the signal color */
.home-stats__item:hover :deep(.ef-stat),
.home-stats__item:focus-visible :deep(.ef-stat) {
  border-left-color: var(--ef-action);
}

.home-stats__item:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: -2px;
}

.home-stats__arrow {
  position: absolute;
  top: clamp(1.25rem, 2.6vw, 2rem);
  right: clamp(1rem, 2vw, 1.75rem);
  display: flex;
  color: var(--ef-ink-tertiary);
  transition: color var(--ef-duration-fast) var(--ef-ease-standard);
}

.home-stats__item:hover .home-stats__arrow,
.home-stats__item:focus-visible .home-stats__arrow {
  color: var(--ef-accent-ink);
}

/* --- Narrow screens: two columns, first column loses its indent, rows get horizontal rules --- */
@media (max-width: 800px) {
  .home-stats__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .home-stats__item {
    padding-inline: 1rem;
  }

  /* Two columns need a smaller number size, otherwise 2100+ wraps before the plus sign */
  .home-stats__item :deep(.ef-stat__value) {
    font-size: var(--ef-text-3xl);
  }

  .home-stats__item:nth-child(odd) {
    border-left: 0;
    padding-left: 0;
  }

  .home-stats__item:nth-child(n + 3) {
    border-top: 1px solid var(--ef-line);
  }
}

@media (max-width: 420px) {
  .home-stats__item :deep(.ef-stat__value) {
    font-size: var(--ef-text-2xl);
  }
}

@media (max-width: 360px) {
  .home-stats__grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .home-stats__item {
    padding-left: 0;
    border-top: 1px solid var(--ef-line);
    border-left: 0;
  }

  .home-stats__item:first-child {
    border-top: 0;
  }
}
</style>
