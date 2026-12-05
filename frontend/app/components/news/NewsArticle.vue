<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

News detail: breadcrumb, page header, category and date, partner logo, then the body with the same rhythm as the list.
News bodies are Chinese-only; the English UI only switches buttons and labels, never the content.

Usage:
  <NewsArticle :article="article" />
-->
<template>
  <article class="news-article">
    <PageHeader
      :meta="labels.meta"
      divider
    >
      <template #breadcrumb>
        <Breadcrumb :aria-label="t('news.breadcrumb')">
          <BreadcrumbItem :as="NuxtLink" href="/">{{ t('news.home') }}</BreadcrumbItem>
          <BreadcrumbItem :as="NuxtLink" href="/news/">{{ t('nav.news') }}</BreadcrumbItem>
          <BreadcrumbItem current>{{ category(article.category) }}</BreadcrumbItem>
        </Breadcrumb>
      </template>

      <template #title>
        <span lang="zh-CN">{{ article.title }}</span>
      </template>

      <template #description>
        <span lang="zh-CN">{{ article.summary }}</span>
      </template>

      <div class="news-meta">
        <Tag variant="accent" size="sm">{{ category(article.category) }}</Tag>
        <span v-if="article.category === 'partner' && article.joined_at" class="news-meta__item">
          {{ t('news.joined') }}
          <time :datetime="article.joined_at">{{ localized(article.joinedLabel) }}</time>
        </span>
        <span v-else class="news-meta__item">
          {{ t('news.eventDate') }}
          <time :datetime="article.date" :data-date="article.date">{{ formatDate(article.date) }}</time>
        </span>
        <span class="news-meta__item">
          {{ t('news.published') }}
          <time :datetime="article.published_at" :data-date="article.published_at">{{ formatDate(article.published_at) }}</time>
        </span>
      </div>
    </PageHeader>

    <!-- Partner logo on its own layer so the SVG keeps its native ratio on the dark panel -->
    <Panel v-if="article.category === 'partner' && article.partner" class="news-article__partner">
      <PartnerLogo :cover="article.cover" :partner="article.partner" size="detail" />
    </Panel>

    <div class="news-article__body">
      <ProseBody :html="article.html" lang="zh-CN" class="news-body" />
    </div>

    <footer class="news-article__footer">
      <Button variant="text" :as="NuxtLink" to="/news/">{{ t('news.back') }}</Button>
    </footer>
  </article>
</template>

<script setup lang="ts">
import {Breadcrumb, BreadcrumbItem, Button, PageHeader, Panel, Tag} from 'endfield-ui';
import {NuxtLink} from '#components';
import type {NewsArticle} from '~~/shared/types';
import PartnerLogo from './PartnerLogo.vue';
import ProseBody from '~/components/content/ProseBody.vue';

defineProps<{article: NewsArticle}>();   // the detail page has already found the article by slug; this only renders it

const {t, localized, formatDate, locale} = useI18n();   // localized formats the partner join date
const category = (value: string) => t(`news.category.${value}`);   // community / partner

// --- Local microcopy: page meta, kept in sync across en/zh ---
const labels = computed(() => locale.value === 'en'
  ? {meta: '// MISSION FORGE　NEWSROOM'}
  : {meta: '// MISSION FORGE　新闻档案'});
</script>

<style scoped lang="scss">
.news-article {
  width: 100%;
  max-width: 48rem;
  margin-inline: auto;
}

.news-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1.25rem;
  color: var(--ef-ink-secondary);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  line-height: 1.7;
}

.news-meta__item time {
  color: var(--ef-ink);
  font-variant-numeric: tabular-nums;
}

.news-article__partner {
  margin-block: clamp(2rem, 4vw, 3rem);
}

.news-article__partner :deep(.partner-logo) {
  min-height: 14rem;
}

.news-article__body {
  margin-block-start: clamp(2rem, 4vw, 3rem);
}

.news-article__footer {
  display: flex;
  justify-content: flex-start;
  margin-block-start: 3rem;
  padding-block-start: 1.5rem;
  border-block-start: 1px solid var(--ef-line);
}
</style>
