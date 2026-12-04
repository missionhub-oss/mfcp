<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

News list: PageHeader introduces the page, the first post is the featured story, the rest fill a MediaCard grid.
Data still comes from /api/news; EmptyState stands in when there is no news.

Usage:
  <NewsIndex />
-->
<template>
  <PageHeader
    :meta="labels.meta"
    :title="t('news.title')"
    :description="t('news.description')"
    divider
  />

  <!-- Featured story: image and copy side by side; the title is the only keyboard entry -->
  <section v-if="featured" class="news-feature" aria-labelledby="news-feature-title">
    <Panel class="news-feature__panel">
      <div class="news-feature__grid">
        <NuxtLink
          class="news-feature__media"
          :to="articlePath(featured)"
          tabindex="-1"
          aria-hidden="true"
        >
          <PartnerLogo v-if="featured.category === 'partner' && featured.partner" :cover="featured.cover" :partner="featured.partner" size="feature" />
          <img
            v-else
            :src="asset(featured.cover.src)"
            alt=""
            :width="featured.cover.width"
            :height="featured.cover.height"
            decoding="async"
          >
        </NuxtLink>

        <div class="news-feature__copy" lang="zh-CN">
          <div class="mfcp-cluster">
            <Tag variant="accent" size="sm">{{ labels.featured }}</Tag>
            <Tag variant="outline" size="sm">{{ category(featured.category) }}</Tag>
          </div>
          <h2 id="news-feature-title" class="news-feature__title">
            <NuxtLink :to="articlePath(featured)">{{ featured.title }}</NuxtLink>
          </h2>
          <p class="news-feature__summary">{{ featured.summary }}</p>
          <div class="news-feature__foot">
            <time class="mfcp-mono" :datetime="featured.date" :data-date="featured.date">{{ formatDate(featured.date) }}</time>
            <Button variant="text" :as="NuxtLink" :to="articlePath(featured)">{{ t('news.read') }}</Button>
          </div>
        </div>
      </div>
    </Panel>
  </section>

  <!-- Other news: one to three cards per row, summary and read link below MediaCard -->
  <section v-if="cards.length" class="news-list mfcp-section" aria-labelledby="news-list-title">
    <div class="news-list__head">
      <h2 id="news-list-title">{{ t('news.more') }}</h2>
      <span class="mfcp-mono" aria-hidden="true">// {{ String(cards.length).padStart(2, '0') }}</span>
    </div>
    <div class="mfcp-grid">
      <NewsCard v-for="post in cards" :key="post.slug" :post="post" />
    </div>
  </section>

  <EmptyState
    v-if="!news.length"
    class="mfcp-section"
    :title="labels.emptyTitle"
    :description="labels.emptyDescription"
    :level="2"
  />
</template>

<script setup lang="ts">
import {Button, EmptyState, PageHeader, Panel, Tag} from 'endfield-ui';
import {NuxtLink} from '#components';
import type {NewsArticle} from '~~/shared/types';
import NewsCard from './NewsCard.vue';
import PartnerLogo from './PartnerLogo.vue';

// --- Data ---
const {data} = await useAsyncData('mfcp-news', () => $fetch<{news: NewsArticle[]}>('/api/news'));   // prerendered at build time; key kept separate from the page's
const {t, formatDate, locale} = useI18n();
const asset = useAsset();

const news = computed(() => data.value?.news ?? []);
const featured = computed(() => news.value.find((post) => post.featured) ?? null);   // only the first featured post
const cards = computed(() => news.value.filter((post) => post.slug !== featured.value?.slug));

// --- Local microcopy: endfield page meta and empty state, kept in sync across en/zh ---
const labels = computed(() => locale.value === 'en'
  ? {
      meta: `// MISSION FORGE　NEWSROOM　${String(news.value.length).padStart(2, '0')}`,
      featured: 'FEATURED',
      emptyTitle: 'No news yet',
      emptyDescription: 'Community updates and partner announcements will appear here.',
    }
  : {
      meta: `// MISSION FORGE　新闻档案　${String(news.value.length).padStart(2, '0')}`,
      featured: '焦点',
      emptyTitle: '暂无新闻',
      emptyDescription: '新的社区动态与合作伙伴消息会出现在这里。',
    });

const category = (value: string) => t(`news.category.${value}`);   // community / partner
const articlePath = (post: NewsArticle) => `/news/${post.slug}/`;
</script>

<style scoped lang="scss">
/* --- Featured story ------------------------------------------------ */
.news-feature {
  margin-top: clamp(2rem, 4vw, 3rem);
}

.news-feature__panel {
  overflow: clip;
}

.news-feature__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
}

.news-feature__media {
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

.news-feature__copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1rem;
  padding: clamp(1.25rem, 4vw, 2.75rem);
}

.news-feature__title {
  margin: 0;
  font-size: clamp(var(--ef-text-xl), 2.4vw, var(--ef-text-3xl));
  font-weight: 700;
  line-height: 1.3;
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

.news-feature__summary {
  flex: 1;
  margin: 0;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
  line-height: 1.8;
}

.news-feature__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-block-start: 1rem;
  border-block-start: 1px solid var(--ef-line);
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-xs);
}

/* --- Other news ---------------------------------------------------- */
.news-list__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  margin-block-end: 1.5rem;
  padding-block-end: 0.75rem;
  border-block-end: 1px solid var(--ef-line);

  h2 {
    margin: 0;
    font-size: var(--ef-text-xl);
    font-weight: 700;
    line-height: 1.3;
  }

  span {
    color: var(--ef-ink-tertiary);
    font-size: var(--ef-text-xs);
  }
}

/* --- Narrow screens: image above, copy below ----------------------- */
@media (max-width: 900px) {
  .news-feature__grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .news-feature__media {
    min-height: 0;
    aspect-ratio: 16 / 9;
  }
}
</style>
