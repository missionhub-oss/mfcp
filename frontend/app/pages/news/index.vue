<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

News list route /news/: page shell only; all content is delegated to NewsIndex.
The page uses endfield's container and vertical spacing, and no longer loads legacy page styles.

Usage:
  /news/
-->
<template>
  <main id="main" class="mfcp-container mfcp-page">
    <NewsIndex />
  </main>
</template>

<script setup lang="ts">
usePageBody({page: 'news', className: 'mfcp-news-page'});
usePageSeo({titleKey: 'meta.title.news', descriptionKey: 'news.description', path: 'news/'});
</script>
