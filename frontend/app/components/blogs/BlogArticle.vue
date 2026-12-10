<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Blog detail: page header, bilingual body, endfield table of contents, resource links and an image lightbox.
The Chinese body always renders; when an English version exists it renders too, switched with the site language via data-lang-block.
#section-* / #en-section-* anchors still switch language and scroll into place via useAnchorLanguage.

Usage:
  <BlogArticle :post="post" />
-->
<template>
  <article class="blog-article">
    <PageHeader
      :meta="labels.meta"
      :title="localized(post.localizedTitle)"
      :description="localized(post.localizedSummary)"
      divider
      class="blog-post-header"
    >
      <template #breadcrumb>
        <Breadcrumb :aria-label="t('blogs.breadcrumb')">
          <BreadcrumbItem :as="NuxtLink" href="/">{{ t('blogs.home') }}</BreadcrumbItem>
          <BreadcrumbItem :as="NuxtLink" href="/blogs/">{{ t('nav.blogs') }}</BreadcrumbItem>
          <BreadcrumbItem current>{{ labels.crumb }}</BreadcrumbItem>
        </Breadcrumb>
      </template>

      <template #actions>
        <Button
          v-if="post.video_url"
          variant="text"
          size="sm"
          :href="post.video_url"
          target="_blank"
          rel="noopener noreferrer"
        >{{ t('blogs.watchReplay') }}</Button>
        <Button
          v-if="post.slides_path"
          variant="text"
          size="sm"
          :href="asset(post.slides_path)"
          target="_blank"
          rel="noopener noreferrer"
        >{{ t('blogs.downloadSlides') }}</Button>
      </template>

      <div class="blog-meta">
        <span>{{ t('blogs.author') }} <strong>{{ localized(post.localizedAuthor) }}</strong></span>
        <span aria-hidden="true">/</span>
        <time :datetime="post.published_at" :data-date="post.published_at">{{ formatDate(post.published_at) }}</time>
        <span aria-hidden="true">/</span>
        <span>{{ localized(post.readingTime) }}</span>
      </div>

      <ul v-if="post.tags.length" class="blog-detail__tags" :aria-label="t('blogs.tags')">
        <li v-for="tag in post.tags" :key="tag"><Tag size="sm" variant="outline">{{ tag }}</Tag></li>
      </ul>
    </PageHeader>

    <!-- With a table of contents the left side is a sticky TOC; the body keeps a 46rem reading width -->
    <div class="blog-layout" :class="{'has-toc': activeToc.length}">
      <aside v-if="activeToc.length" class="blog-toc-sidebar">
        <Panel class="blog-toc-panel">
          <PanelBody>
            <Toc :key="`${locale}-${post.slug}`" :title="`// ${t('blogs.toc')}`" :offset="112">
              <TocItem v-for="entry in activeToc" :key="entry.id" :href="`#${entry.id}`">{{ entry.text }}</TocItem>
            </Toc>
          </PanelBody>
        </Panel>
      </aside>

      <div ref="bodyRef" class="blog-article__body" @click="onArticleClick" @keydown="onArticleKeydown">
        <ProseBody
          :html="post.html"
          lang="zh-CN"
          class="blog-body"
          :data-lang-block="post.en ? 'zh' : undefined"
        />
        <ProseBody
          v-if="post.en"
          :html="post.en.html"
          lang="en"
          class="blog-body"
          data-lang-block="en"
        />

        <footer class="blog-article__footer">
          <Button variant="text" :as="NuxtLink" to="/blogs/">{{ t('blogs.back') }}</Button>
          <Button variant="text" href="#top">{{ t('blogs.top') }}</Button>
        </footer>
      </div>
    </div>

    <!-- Lightbox: click any image in the body to open; click the large image, close button or backdrop to close -->
    <Dialog
      v-model:open="lightboxOpen"
      id="blog-lightbox"
      :title="t('blogs.lightbox')"
      :close-label="t('blogs.closeLightbox')"
      size="lg"
      class="blog-lightbox"
      @update:open="onLightboxOpen"
    >
      <figure class="blog-lightbox__figure">
        <img
          id="blog-lightbox-image"
          :src="lightboxSrc"
          :alt="lightboxAlt"
          @click="closeLightbox"
        >
        <figcaption v-if="lightboxCaption" id="blog-lightbox-caption">{{ lightboxCaption }}</figcaption>
      </figure>
      <template #footer>
        <Button id="blog-lightbox-close" @click="closeLightbox">{{ t('blogs.closeLightbox') }}</Button>
      </template>
    </Dialog>
  </article>
</template>

<script setup lang="ts">
import {Breadcrumb, BreadcrumbItem, Button, Dialog, PageHeader, Panel, PanelBody, Tag, Toc, TocItem} from 'endfield-ui';
import {NuxtLink} from '#components';
import type {BlogPost} from '~~/shared/types';
import ProseBody from '~/components/content/ProseBody.vue';

const props = defineProps<{post: BlogPost}>();   // the detail page has already loaded the post; this only renders it and handles interaction
const {t, localized, formatDate, locale} = useI18n();
const asset = useAsset();   // prefix slide paths with /mfcp/
useAnchorLanguage(() => Boolean(props.post.en));   // direct #en-section-* links switch to English and scroll

// --- Table of contents: swaps with the language; anchors still target ids in the body ---
const activeToc = computed(() => locale.value === 'en' && props.post.en ? props.post.en.toc : props.post.toc);

// --- Local microcopy: page meta and breadcrumb tail, kept in sync across en/zh ---
const labels = computed(() => locale.value === 'en'
  ? {meta: '// MISSION FORGE　FIELD NOTES', crumb: 'Article'}
  : {meta: '// MISSION FORGE　技术博客', crumb: '文章'});

// --- Image lightbox: the body is v-html, so delegate events on the container ---
const bodyRef = ref<HTMLElement | null>(null);
const lightboxOpen = ref(false);
const lightboxSrc = ref('');
const lightboxAlt = ref('');
const lightboxCaption = ref('');
let lastFocused: HTMLElement | null = null;

const openLightbox = (image: HTMLImageElement) => {
  lightboxSrc.value = image.currentSrc || image.src;   // currentSrc also covers responsive images
  lightboxAlt.value = image.alt;
  lightboxCaption.value = image.closest('figure')?.querySelector('figcaption')?.textContent?.trim() ?? '';
  lastFocused = image;
  lightboxOpen.value = true;
};

const onArticleClick = (event: MouseEvent) => {
  const target = event.target as Element | null;
  const image = target?.closest<HTMLImageElement>('.blog-article__body .mfcp-prose img');
  if (image) openLightbox(image);
};

// Keyboard users must be able to open the lightbox too: Enter / Space on body images
const onArticleKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const target = event.target as Element | null;
  const image = target?.closest<HTMLImageElement>('.blog-article__body .mfcp-prose img');
  if (!image) return;
  event.preventDefault();
  openLightbox(image);
};

// After v-html renders, add tabindex and accessible names to body images; skip images already inside a link so tab stops are not duplicated
const prepareLightboxImages = async () => {
  await nextTick();
  bodyRef.value?.querySelectorAll<HTMLImageElement>('.mfcp-prose img').forEach(image => {
    if (image.closest('a')) return;
    image.tabIndex = 0;
    image.setAttribute('role', 'button');
    image.setAttribute('aria-label', image.alt ? `${t('blogs.lightbox')}：${image.alt}` : t('blogs.lightbox'));
  });
};

const closeLightbox = async () => {
  lightboxOpen.value = false;
  await nextTick();
  lastFocused?.focus({preventScroll: true});   // return focus to the triggering image after closing
};

// Esc, the backdrop and the top-right close all go through Dialog's update:open; finish here in one place
const onLightboxOpen = (open: boolean) => {
  lightboxOpen.value = open;
  if (!open) void closeLightbox();
};

onMounted(prepareLightboxImages);
watch(() => [locale.value, props.post], prepareLightboxImages, {flush: 'post'});
</script>

<style scoped lang="scss">
.blog-article {
  width: 100%;
}

.blog-post-header {
  max-width: 72rem;
  margin-inline: auto;
}

.blog-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.25rem 0.5rem;
  color: var(--ef-ink-secondary);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  line-height: 1.7;

  strong {
    color: var(--ef-ink);
    font-weight: 500;
  }
}

.blog-detail__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0.75rem 0 0;
  padding: 0;
  list-style: none;
}

/* --- Table of contents and body ------------------------------------ */
.blog-layout {
  width: 100%;
  max-width: 46rem;
  margin: clamp(2rem, 4vw, 3rem) auto 0;
}

.blog-layout.has-toc {
  display: grid;
  max-width: 72rem;
  grid-template-columns: 14rem minmax(0, 46rem);
  align-items: start;
  justify-content: center;
  gap: clamp(2rem, 4vw, 4rem);
}

.blog-toc-sidebar {
  position: sticky;
  top: 6.5rem;   // sticky site header height plus a little slack
}

.blog-article__body {
  min-width: 0;
}

/* Body images can open the lightbox; language blocks are handled by the global rule at the end of the file */
.blog-article__body :deep(.mfcp-prose img) {
  cursor: zoom-in;
}

.blog-article__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-block-start: 3rem;
  padding-block-start: 1.5rem;
  border-block-start: 1px solid var(--ef-line);
}

/* --- Lightbox ------------------------------------------------------ */
.blog-lightbox :deep(.ef-dialog__content) {
  padding: 1rem;
  background: var(--ef-surface-sunken);
}

.blog-lightbox__figure {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  margin: 0;
}

.blog-lightbox__figure img {
  display: block;
  width: auto;
  max-width: 100%;
  max-height: 62vh;
  object-fit: contain;
  cursor: zoom-out;
}

.blog-lightbox__figure figcaption {
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
  line-height: 1.6;
  text-align: center;
}

/* --- Narrow screens: TOC folds above the body and scrolls on its own -- */
@media (max-width: 1100px) {
  .blog-layout.has-toc {
    display: block;
    max-width: 46rem;
  }

  .blog-toc-sidebar {
    position: static;
    max-height: 12rem;
    margin-block-end: 2rem;
    overflow-y: auto;
  }
}
</style>

<style>
/*
Chinese and English bodies are shown or hidden based only on <html lang>. The selectors are scoped to the blog body container,
so this global rule does not affect other bilingual pages such as news or jobs.
*/
html[lang="en"] .blog-article__body [data-lang-block="zh"],
html[lang="zh-CN"] .blog-article__body [data-lang-block="en"] {
  display: none;
}
</style>
