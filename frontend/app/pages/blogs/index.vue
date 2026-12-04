<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Blog list route /blogs/: page shell only; all content is delegated to BlogsIndex.
The page uses endfield's container and vertical spacing, and no longer loads legacy page styles.

Usage:
  /blogs/
-->
<template>
  <main id="main" class="mfcp-container mfcp-page">
    <BlogsIndex />
  </main>
</template>

<script setup lang="ts">
usePageBody({page: 'blogs', className: 'mfcp-blogs-page'});
usePageSeo({titleKey: 'meta.title.blogs', descriptionKey: 'blogs.description', path: 'blogs/'});
</script>
