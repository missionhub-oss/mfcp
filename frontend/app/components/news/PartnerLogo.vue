<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Partner logo: places an SVG / PNG logo on a consistent dark background with padding.
Shared by the news list, featured story and news detail; sizes are maintained only here.

Usage:
  <PartnerLogo :cover="post.cover" :partner="post.partner" size="card" />
  <PartnerLogo :cover="article.cover" :partner="article.partner" size="detail" />
-->
<template>
  <span class="partner-logo" :class="[`partner-${partner}`, `partner-logo--${size}`]">
    <img
      :src="asset(cover.src)"
      :alt="cover.alt ?? ''"
      :width="cover.width"
      :height="cover.height"
      :data-logo="partner"
      :loading="size === 'card' ? 'lazy' : undefined"
      decoding="async"
    >
  </span>
</template>

<script setup lang="ts">
import type {NewsArticle} from '~~/shared/types';

withDefaults(defineProps<{
  cover: Pick<NewsArticle['cover'], 'src' | 'width' | 'height' | 'alt'>;   // build already provides the original dimensions
  partner: string;   // partner slug, used to pick each logo's width
  size?: 'card' | 'feature' | 'detail';   // three paddings: card, feature, detail
}>(), {
  size: 'card',
});

const asset = useAsset();   // prefix public/ paths with /mfcp/
</script>

<style scoped lang="scss">
/* The outer size controls the padding between the dark panel and the logo; the three variants only change padding */
.partner-logo {
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
  padding: clamp(1rem, 3vw, 2rem);
  background: var(--ef-surface-sunken);
}

.partner-logo--feature {
  padding: clamp(1.5rem, 5vw, 3.5rem);
}

.partner-logo--card {
  aspect-ratio: 16 / 9;   /* a square logo must not stretch the news card's 16:9 cover */
}

.partner-logo--detail {
  padding: clamp(2rem, 6vw, 4.5rem);
}

.partner-logo img {
  display: block;
  width: auto;
  height: auto;
  max-width: min(78%, 18rem);
  max-height: 100%;
  object-fit: contain;
}

/* Logos have very different native ratios; reuse the widths already tuned on the site */
.partner-hust img {
  max-width: min(94%, 250px);
}

.partner-ghfind img,
.partner-cnb img {
  max-width: 104px;
}

.partner-humanfia img {
  max-width: 96px;
}

.partner-rustsbi img,
.partner-openruyi img,
.partner-dsh-go img {
  max-width: 144px;
}

.partner-dsh-tui img {
  max-width: 170px;
}
</style>
