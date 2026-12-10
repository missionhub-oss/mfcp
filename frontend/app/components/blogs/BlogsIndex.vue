<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Blog list: PageHeader sets the desk, then Panel cards in reverse chronological order with even-index covers on the right.
Data still comes from /api/blogs; EmptyState stands in when there are no posts.

Usage:
  <BlogsIndex />
-->
<template>
  <PageHeader
    :meta="labels.meta"
    :title="t('blogs.title')"
    :description="t('blogs.description')"
    divider
  />

  <div v-if="blogs.length" class="blogs-feed mfcp-section">
    <BlogCard v-for="(item, index) in blogs" :key="item.slug" :item="item" :index="index" />
  </div>

  <EmptyState
    v-else
    class="mfcp-section"
    :title="labels.emptyTitle"
    :description="labels.emptyDescription"
    :level="2"
  />
</template>

<script setup lang="ts">
import {EmptyState, PageHeader} from 'endfield-ui';
import type {BlogPost} from '~~/shared/types';
import BlogCard from './BlogCard.vue';

// --- Data ---
const {data} = await useAsyncData('mfcp-blogs', () => $fetch<{blogs: BlogPost[]}>('/api/blogs'));
const {t, locale} = useI18n();

const blogs = computed(() => data.value?.blogs ?? []);   // already sorted newest first at build time

// --- Local microcopy: page meta and empty state, kept in sync across en/zh ---
const labels = computed(() => locale.value === 'en'
  ? {
      meta: `// MISSION FORGE　FIELD NOTES　${String(blogs.value.length).padStart(2, '0')}`,
      emptyTitle: 'No posts yet',
      emptyDescription: 'Technical write-ups from MFCP sharing sessions will appear here.',
    }
  : {
      meta: `// MISSION FORGE　技术博客　${String(blogs.value.length).padStart(2, '0')}`,
      emptyTitle: '暂无文章',
      emptyDescription: 'MFCP 开源实践分享的技术整理会出现在这里。',
    });
</script>

<style scoped lang="scss">
.blogs-feed {
  display: flex;
  flex-direction: column;
  gap: clamp(1.5rem, 3vw, 2.5rem);
}
</style>
