<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

A single event replay card: date, duration, title, replay link and an optional slides link.
Rendered by EventsPage with v-for inside the current carousel group; the card doesn't manage grouping or paging itself.
Usage:
  <EventCard :replay="replay" />
-->
<template>
  <article class="event-card">
    <!-- Top row: the date anchors the card with tabular figures, the duration becomes a tag -->
    <div class="event-card__head">
      <time class="event-card__date" :datetime="replay.date" :data-date="replay.date">
        <span class="event-card__month">{{ month }}</span>
        <span class="event-card__day">{{ day }}</span>
        <span class="event-card__year">{{ year }}</span>
      </time>
      <Tag variant="outline" size="sm" numeric>{{ replay.duration }}</Tag>
    </div>

    <h3 class="event-card__title">
      <a class="event-card__link" :href="replay.url" target="_blank" rel="noopener noreferrer">
        {{ localized(replay.title) }}
      </a>
    </h3>

    <!-- Bottom row: watch replay is the primary action, slides the secondary one -->
    <div class="event-card__actions">
      <a class="event-card__watch" :href="replay.url" target="_blank" rel="noopener noreferrer">
        <PlayMark size="sm" />
        <span>{{ t('events.watch') }}</span>
        <ArrowCorner />
      </a>
      <a
        v-if="replay.slides"
        class="event-card__slides"
        :href="asset(replay.slides.replace(/^\.\//, ''))"
        target="_blank"
        rel="noopener noreferrer"
      >
        {{ t('events.slides') }}
      </a>
    </div>
  </article>
</template>

<script setup lang="ts">
import type {EventReplay} from '~~/shared/types';
import {ArrowCorner, PlayMark, Tag} from 'endfield-ui';

const props = defineProps<{replay: EventReplay}>();

const {t, localized, formatDate} = useI18n();
const asset = useAsset();   // slides live under public/slides/

// The date splits into month, day and year: the large day anchors the card, and the month follows the locale
const month = computed(() => formatDate(props.replay.date, {month: 'short'}));
const day = computed(() => formatDate(props.replay.date, {day: '2-digit'}));
const year = computed(() => formatDate(props.replay.date, {year: 'numeric'}));
</script>

<style scoped lang="scss">
/* --- Card: vertical rule + border; on hover the left edge turns into the signal color --- */
.event-card {
  position: relative;
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1rem;
  padding: clamp(1rem, 2vw, 1.5rem);
  border: 1px solid var(--ef-line);
  background: var(--ef-surface);
  transition:
    background-color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard);
}

.event-card::before {
  position: absolute;
  top: -1px;
  bottom: -1px;
  left: -1px;
  width: 2px;
  background: var(--ef-line-strong);
  content: '';
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard);
}

.event-card:hover {
  border-color: var(--ef-line-strong);
  background: var(--ef-surface-raised);
}

.event-card:hover::before {
  background: var(--ef-action);
}

/* --- Top row --- */
.event-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.event-card__date {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 0.375rem;
  font-family: var(--ef-font-tech);
  font-variant-numeric: tabular-nums;
}

.event-card__month {
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
  text-transform: uppercase;
}

.event-card__day {
  font-size: var(--ef-text-3xl);
  font-weight: 500;
  line-height: 1;
  color: var(--ef-ink);
}

.event-card__year {
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-tertiary);
}

/* --- Title --- */
.event-card__title {
  margin: 0;
  font-size: var(--ef-text-lg);
  font-weight: 500;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.event-card__link {
  color: inherit;
  text-decoration: none;
}

.event-card__link:hover {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.event-card__link:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}

/* --- Bottom row: always pinned to the card bottom so cards in a row align --- */
.event-card__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1rem;
  margin-top: auto;
  padding-top: 0.875rem;
  border-top: 1px solid var(--ef-line);
}

.event-card__watch {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink);
  text-decoration: none;
}

.event-card__watch:hover {
  color: var(--ef-accent-ink);
}

.event-card__watch:focus-visible,
.event-card__slides:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}

.event-card__slides {
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
  text-decoration: none;
  border-bottom: 1px solid var(--ef-line-strong);
}

.event-card__slides:hover {
  color: var(--ef-ink);
  border-bottom-color: var(--ef-ink);
}
</style>
