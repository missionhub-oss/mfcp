<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Blog detail route /blogs/[slug]/: loads one blog post by slug, throws 404 when not found.
Data fetching, SEO and page markup stay in the route layer; rendering is delegated to BlogArticle.

Usage:
  /blogs/humanize-runtime-and-flow-science/
-->
<template>
  <main id="main" class="mfcp-container mfcp-page">
    <BlogArticle v-if="post" :post="post" />
  </main>
</template>

<script setup lang="ts">
import type {BlogPost} from '~~/shared/types';
import {siteUrl} from '~/utils/content';

const route = useRoute();
const slug = String(route.params.slug ?? '');
const {data} = await useAsyncData<{post: BlogPost}>(`mfcp-blog-${slug}`, () => $fetch(`/api/blogs/${encodeURIComponent(slug)}`));
const post = computed(() => data.value?.post);
if (!post.value) throw createError({statusCode: 404});

const {t, localized} = useI18n();
const image = computed(() => post.value?.cover?.src ? new URL(`blogs/${post.value.cover.src}`, siteUrl).href : undefined);
usePageBody({page: 'blogs', className: 'mfcp-blogs-page'});
usePageSeo({
  title: computed(() => `${localized(post.value?.localizedTitle)} · ${t('meta.suffix.blogs')}`),
  description: computed(() => localized(post.value?.localizedSummary) || post.value?.summary || ''),
  path: `blogs/${slug}/`,
  type: 'article',
  image,
  publishedTime: computed(() => post.value?.published_at ?? ''),
});
</script>
