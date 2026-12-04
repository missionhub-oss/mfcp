<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

News list card: MediaCard handles cover, category, date and title; summary and read link sit below.
Rendered by NewsIndex in a v-for; news bodies are Chinese-only, so the whole card is lang="zh-CN".

Usage:
  <NewsCard v-for="post in cards" :key="post.slug" :post="post" />
-->
<template>
  <article class="news-tile" lang="zh-CN">
    <MediaCard
      :href="articlePath(post)"
      :as="NuxtLink"
      :title="post.title"
      :date="formatDate(post.date)"
      ratio="16/9"
      :level="3"
    >
      <template #media>
        <PartnerLogo v-if="post.category === 'partner' && post.partner" :cover="post.cover" :partner="post.partner" size="card" />
        <img
          v-else
          :src="asset(post.cover.src)"
          alt=""
          :width="post.cover.width"
          :height="post.cover.height"
          loading="lazy"
          decoding="async"
        >
      </template>
      <template #tag>
        <Tag size="sm" :variant="post.category === 'partner' ? 'outline' : 'accent'">{{ category(post.category) }}</Tag>
      </template>
    </MediaCard>

    <p class="news-tile__summary">{{ post.summary }}</p>
    <Button
      variant="text"
      size="sm"
      :as="NuxtLink"
      :to="articlePath(post)"
      class="news-tile__action"
    >{{ t('news.read') }}</Button>
  </article>
</template>

<script setup lang="ts">
import {Button, MediaCard, Tag} from 'endfield-ui';
import {NuxtLink} from '#components';
import type {NewsArticle} from '~~/shared/types';
import PartnerLogo from './PartnerLogo.vue';

defineProps<{
  post: NewsArticle;   // one news post; partner posts use the partner logo as cover
}>();

const {t, formatDate} = useI18n();
const asset = useAsset();   // prefix images with /mfcp/
const category = (value: string) => t(`news.category.${value}`);   // community / partner
const articlePath = (post: NewsArticle) => `/news/${post.slug}/`;   // trailing slash is the site convention
</script>

<style scoped lang="scss">
.news-tile {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.75rem;
}

.news-tile__summary {
  flex: 1;
  margin: 0;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
  line-height: 1.75;
}

.news-tile__action {
  align-self: flex-start;
}

/* Fit partner logos with contain so the mark is never cropped */
.news-tile :deep(.partner-logo) {
  height: 100%;
}
</style>
