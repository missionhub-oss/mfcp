<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

News detail route /news/[slug]/: loads one news post by slug, throws 404 when not found.
Data fetching, SEO and page markup stay in the route layer; rendering is delegated to NewsArticle.

Usage:
  /news/2026-11-14-beijing-meetup/
-->
<template>
  <main id="main" class="mfcp-container mfcp-page">
    <NewsArticle v-if="article" :article="article" />
  </main>
</template>

<script setup lang="ts">
import type {NewsArticle} from '~~/shared/types';
import {siteUrl} from '~/utils/content';

const route = useRoute();
const slug = String(route.params.slug ?? '');
const {data} = await useAsyncData<{article: NewsArticle}>(`mfcp-news-${slug}`, () => $fetch(`/api/news/${encodeURIComponent(slug)}`));
const article = computed(() => data.value?.article);
if (!article.value) throw createError({statusCode: 404});

const {t, localized} = useI18n();
const image = computed(() => article.value?.cover?.src ? new URL(article.value.cover.src, siteUrl).href : undefined);
usePageBody({page: 'news', className: 'mfcp-news-page'});
usePageSeo({
  title: computed(() => `${localized(article.value?.localizedTitle) || article.value?.title || 'News'} · ${t('meta.suffix.news')}`),
  description: computed(() => localized(article.value?.localizedSummary) || article.value?.summary || ''),
  path: `news/${slug}/`,
  type: 'article',
  image,
  publishedTime: computed(() => article.value?.published_at ?? ''),
});
</script>
