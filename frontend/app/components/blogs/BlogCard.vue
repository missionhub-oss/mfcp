<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Blog list card: half cover, half copy inside a Panel; even-index posts use grid order to move the image to the right.
Tags, author, date and reading time all come from bilingual fields merged at build time.

Usage:
  <BlogCard v-for="(item, index) in blogs" :key="item.slug" :item="item" :index="index" />
-->
<template>
  <article class="blog-card" :class="{'is-reversed': index % 2 === 1}">
    <Panel class="blog-card__panel">
      <div class="blog-card__grid">
        <NuxtLink
          class="blog-card__media"
          :to="`/blogs/${item.slug}/`"
          tabindex="-1"
          aria-hidden="true"
        >
          <img
            :src="asset(`blogs/${item.cover.src}`)"
            alt=""
            :width="item.cover.width"
            :height="item.cover.height"
            :loading="index === 0 ? undefined : 'lazy'"
            decoding="async"
          >
        </NuxtLink>

        <div class="blog-card__copy">
          <ul v-if="item.tags.length" class="blog-card__tags" :aria-label="t('blogs.tags')">
            <li v-for="tag in item.tags" :key="tag"><Tag size="sm" variant="outline">{{ tag }}</Tag></li>
          </ul>

          <h2 class="blog-card__title">
            <NuxtLink :to="`/blogs/${item.slug}/`">{{ localized(item.localizedTitle) }}</NuxtLink>
          </h2>
          <p class="blog-card__summary">{{ localized(item.localizedSummary) }}</p>

          <p class="blog-card__meta">
            <span>{{ t('blogs.author') }} <strong>{{ localized(item.localizedAuthor) }}</strong></span>
            <span aria-hidden="true">/</span>
            <time :datetime="item.published_at" :data-date="item.published_at">{{ formatDate(item.published_at) }}</time>
            <span aria-hidden="true">/</span>
            <span>{{ localized(item.readingTime) }}</span>
          </p>

          <Button
            variant="text"
            size="sm"
            :as="NuxtLink"
            :to="`/blogs/${item.slug}/`"
            class="blog-card__action"
          >{{ t('blogs.read') }}</Button>
        </div>
      </div>
    </Panel>
  </article>
</template>

<script setup lang="ts">
import {Button, Panel, Tag} from 'endfield-ui';
import {NuxtLink} from '#components';
import type {BlogPost} from '~~/shared/types';

defineProps<{
  item: BlogPost;   // one blog post; Chinese and English fields are merged at build time
  index: number;    // list position, decides whether the cover sits left or right
}>();

const {t, localized, formatDate} = useI18n();
const asset = useAsset();   // images live under public/blogs/ and need the /mfcp/ prefix
</script>

<style scoped lang="scss">
.blog-card__panel {
  overflow: clip;
}

.blog-card__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
}

.blog-card.is-reversed .blog-card__grid {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
}

.blog-card__media {
  display: block;
  min-height: 20rem;
  background: var(--ef-surface-sunken);

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.blog-card.is-reversed .blog-card__media {
  order: 2;
}

.blog-card.is-reversed .blog-card__copy {
  order: 1;
}

.blog-card__copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1rem;
  padding: clamp(1.25rem, 4vw, 2.5rem);
}

.blog-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.blog-card__title {
  margin: 0;
  font-size: clamp(var(--ef-text-lg), 2vw, var(--ef-text-2xl));
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;

  a {
    color: inherit;
    text-decoration: none;
  }

  a:hover {
    color: var(--ef-accent-ink);
  }
}

.blog-card__summary {
  flex: 1;
  margin: 0;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
  line-height: 1.8;
  text-align: justify;
  text-justify: inter-ideograph;
}

.blog-card__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.25rem 0.5rem;
  margin: 0;
  color: var(--ef-ink-secondary);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  line-height: 1.6;

  strong {
    color: var(--ef-ink);
    font-weight: 500;
  }
}

.blog-card__action {
  align-self: flex-start;
}

/* --- Narrow screens: image on top, copy below, alternating reversal dropped -- */
@media (max-width: 900px) {
  .blog-card__grid,
  .blog-card.is-reversed .blog-card__grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .blog-card__media,
  .blog-card.is-reversed .blog-card__media {
    order: 0;
    min-height: 0;
    aspect-ratio: 16 / 9;
  }

  .blog-card.is-reversed .blog-card__copy {
    order: 0;
  }
}
</style>
