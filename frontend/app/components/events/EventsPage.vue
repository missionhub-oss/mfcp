<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Events page: page header, next-event schedule strip, grouped replay carousel and collection link; data comes from /api/events.
Rendered by pages/events/index.vue; groups are chunked server-side and the client only pages through them.
Usage: <EventsPage />
-->
<template>
  <div class="events">
    <!-- Page header: title and description; the community CTA sits in the schedule strip below to avoid two primary buttons on one screen -->
    <div class="mfcp-container">
      <PageHeader meta="// MISSIONHUB · MFCP" :title="t('events.title')" :description="t('events.description')" divider />
    </div>

    <!-- Schedule strip: fixed time + join community; same content as the legacy site's schedule bar -->
    <div class="mfcp-container events__schedule-wrap">
      <Panel class="events__schedule">
        <div class="events__schedule-grid">
          <div class="events__schedule-copy">
            <p class="events__kicker">
              <span class="events__dot" aria-hidden="true"></span>
              <span>{{ t('events.schedule_label') }}</span>
            </p>
            <p class="events__time">{{ t('events.schedule') }}</p>
          </div>
          <Button variant="action" :href="communityUrl" target="_blank" rel="noopener noreferrer">
            <span>{{ t('nav.join') }}</span>
            <template #icon-end><ArrowCorner /></template>
          </Button>
        </div>
      </Panel>
    </div>

    <!-- Replays: every group is in the DOM, only the is-active one is visible; paging just changes group -->
    <section class="mfcp-container events__replays" aria-labelledby="event-list-title">
      <div class="events__head">
        <SectionTitle id="event-list-title" variant="plain" :level="2">
          {{ t('events.replays') }}
        </SectionTitle>

        <div class="events__controls">
          <!-- Keyboard hint is visual only; the real controls are the two buttons below -->
          <span class="events__hint" aria-hidden="true">
            <Kbd>←</Kbd>
            <Kbd>→</Kbd>
            <span>{{ words.hint }}</span>
          </span>

          <!-- Paging is hidden with a single group; status text is announced via aria-live -->
          <nav v-if="groups.length > 1" id="event-pagination" class="events__pager" :aria-label="t('events.groupLabel')">
            <span id="event-status" class="events__status" role="status" aria-live="polite">{{ statusText }}</span>
            <Button
              id="event-previous"
              variant="control"
              aria-controls="event-carousel"
              :disabled="group === 0"
              @click="previous"
            >
              <template #icon-start><ChevronLeft /></template>
              {{ t('events.previousGroup') }}
            </Button>
            <Button
              id="event-next"
              variant="control"
              aria-controls="event-carousel"
              :disabled="group === groups.length - 1"
              @click="next"
            >
              {{ t('events.nextGroup') }}
              <template #icon-end><ChevronRight /></template>
            </Button>
          </nav>
        </div>
      </div>

      <EmptyState v-if="!groups.length" :title="words.empty" :bordered="false" />

      <!-- Carousel region: once tabbed into, ← → / Home / End page through groups -->
      <div
        id="event-carousel"
        ref="carouselRef"
        class="events__carousel"
        data-event-carousel
        role="region"
        :aria-label="t('events.replays')"
        tabindex="0"
        @keydown.left.prevent="keyboardPrevious"
        @keydown.right.prevent="keyboardNext"
        @keydown.home.prevent="keyboardFirst"
        @keydown.end.prevent="keyboardLast"
      >
        <div
          v-for="(slide, slideIndex) in groups"
          :key="slideIndex"
          class="events__slide"
          :class="{'is-active': slideIndex === group}"
          data-event-slide
        >
          <div class="events__grid">
            <EventCard v-for="replay in slide" :key="replay.url + replay.date" :replay="replay" />
          </div>
        </div>
      </div>

      <!-- Full replay collection lives on Bilibili and opens in a new tab -->
      <p class="events__note">
        <a class="events__collection" :href="collectionUrl" target="_blank" rel="noopener noreferrer">
          <span>{{ t('events.collection') }}</span>
          <ArrowCorner />
        </a>
      </p>
    </section>
  </div>
</template>

<script setup lang="ts">
// --- endfield components: page header, panel, section title, pager buttons ---
import type {EventReplay} from '~~/shared/types';
import {ArrowCorner, Button, ChevronLeft, ChevronRight, EmptyState, Kbd, PageHeader, Panel, SectionTitle} from 'endfield-ui';
import {communityUrl} from '~/utils/content';

// --- Data ---
const {t, locale} = useI18n();

// groups are chunked server-side at 6 per page, matching the legacy carousel page size
const {data} = await useAsyncData('mfcp-events', () => $fetch<{
  events: {collection_url: string; replays: EventReplay[]};
  groups: EventReplay[][];
}>('/api/events'));

const groups = computed(() => data.value?.groups ?? []);
const collectionUrl = computed(() => data.value?.events.collection_url ?? '');
const group = ref(0);   // current group index, zero-based

// Status text reuses the {current}/{total} placeholders from the copy table; fill in the real page numbers here
const statusText = computed(() => t('events.groupStatus')
  .replace('{current}', String(group.value + 1))
  .replace('{total}', String(groups.value.length)));

// The keyboard hint is new UI copy and follows the locale
const words = computed(() => locale.value === 'en'
  ? {hint: 'page', empty: 'No replays published yet.'}
  : {hint: '翻页', empty: '还没有发布活动回放。'});

// --- Paging: stops at the ends; button disabled state also follows the current group ---
const carouselRef = ref<HTMLElement | null>(null);

// At the ends, return focus to the carousel: a disabled button can't be pressed again and focus would be lost inside a hidden card
const keepFocusInCarousel = () => {
  carouselRef.value?.focus({preventScroll: true});
};

const previous = () => {
  if (group.value === 0) return;
  group.value -= 1;
  if (group.value === 0) keepFocusInCarousel();
};

const next = () => {
  if (group.value === groups.value.length - 1) return;
  group.value += 1;
  if (group.value === groups.value.length - 1) keepFocusInCarousel();
};

// Keyboard Home / End jump straight to the first and last group
const keyboardFirst = () => {
  group.value = 0;
  keepFocusInCarousel();
};

const keyboardLast = () => {
  group.value = Math.max(0, groups.value.length - 1);
  keepFocusInCarousel();
};

// Arrow-key paging keeps focus in the carousel so it never sits on a card that was just hidden
const keyboardPrevious = () => {
  previous();
  keepFocusInCarousel();
};

const keyboardNext = () => {
  next();
  keepFocusInCarousel();
};
</script>

<style scoped lang="scss">
/* --- Page header and schedule strip --- */
.events__schedule-wrap {
  margin-top: clamp(1.75rem, 3vw, 2.5rem);
}

.events__schedule-grid {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1.25rem 2rem;
  padding: clamp(1rem, 2.4vw, 1.75rem);
}

.events__schedule-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.375rem;
}

.events__kicker {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}

.events__dot {
  width: 0.375rem;
  height: 0.375rem;
  flex-shrink: 0;
  background: var(--ef-action);
}

.events__time {
  margin: 0;
  font-family: var(--ef-font-display);
  font-size: clamp(1.5rem, 3vw, 2.25rem);
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
}

/* --- Replays --- */
.events__replays {
  margin-top: clamp(2.5rem, 5vw, 4rem);
}

.events__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem 2rem;
}

.events__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1rem;
}

.events__hint {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-tertiary);
}

.events__hint > span:last-child {
  margin-left: 0.25rem;
}

.events__pager {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

/* Without JS the pager is hidden and every group is laid out in full (same as the legacy site) */
html:not([data-enhanced]) .events__pager {
  display: none;
}

.events__status {
  min-width: 7rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
  font-variant-numeric: tabular-nums;
}

/* Group container: the whole block is focusable, and arrow keys work once focused */
.events__carousel {
  margin-top: clamp(1.25rem, 2.4vw, 1.75rem);
}

.events__carousel:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: 4px;
}

.events__slide {
  display: block;
}

/* Groups only show one at a time with JS; without JS all groups are laid out, as on the legacy site */
html[data-enhanced] .events__slide {
  display: none;
}

html[data-enhanced] .events__slide.is-active {
  display: block;
  animation: ef-fade-in var(--ef-duration-base) var(--ef-ease-exit) both;
}

.events__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr));
  gap: clamp(0.75rem, 1.6vw, 1.125rem);
}

/* --- Collection link --- */
.events__note {
  margin: clamp(1.25rem, 2.4vw, 1.75rem) 0 0;
}

.events__collection {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding-bottom: 0.25rem;
  border-bottom: 1px solid var(--ef-line-strong);
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
  text-decoration: none;
}

.events__collection:hover {
  color: var(--ef-ink);
  border-bottom-color: var(--ef-ink);
}

.events__collection:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}

/* --- Narrow screens: title and pager each take a row, keycap hint hidden --- */
@media (max-width: 760px) {
  .events__hint {
    display: none;
  }

  .events__head {
    align-items: flex-start;
  }

  .events__controls,
  .events__pager {
    width: 100%;
  }

  .events__status {
    min-width: 0;
    flex-basis: 100%;
  }
}
</style>
