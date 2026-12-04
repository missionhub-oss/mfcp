<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Single project roadmap: breadcrumb, title, bilingual body, related blogs, project links, task filters and next-step guidance.
Rendered by pages/projects/[id].vue after it finds the roadmap; related blogs are matched by slug from the full blog list.
Usage: <ProjectRoadmap :roadmap="roadmap" :blogs="blogs" />
-->
<template>
  <PageHeader
    class="roadmap-detail__header"
    :meta="headerMeta"
    :description="localized(roadmap.localizedSubtitle)"
    divider
  >
    <template #breadcrumb>
      <Breadcrumb :aria-label="t('projects.breadcrumb')" data-i18n-aria-label="projects.breadcrumb">
        <BreadcrumbItem :as="NuxtLink" href="/">{{ t('projects.home') }}</BreadcrumbItem>
        <BreadcrumbItem :as="NuxtLink" href="/projects/">{{ t('nav.projects') }}</BreadcrumbItem>
        <BreadcrumbItem current>{{ roadmap.name }}</BreadcrumbItem>
      </Breadcrumb>
    </template>

    <template #title>
      <span :data-en="roadmap.localizedTitle.en" :data-zh="roadmap.localizedTitle.zh">{{ localized(roadmap.localizedTitle) }}</span>
    </template>

    <template #actions>
      <Button variant="action" :as="NuxtLink" :to="taskPlazaUrl">{{ t('projects.openPlaza') }}</Button>
      <Button v-if="primaryRepo" variant="control" :href="primaryRepo.url" target="_blank" rel="noopener noreferrer">
        {{ primaryRepo.label }}
      </Button>
    </template>

  </PageHeader>

  <div class="roadmap-layout" :class="{'has-toc': tocItems.length}">
    <aside v-if="tocItems.length" class="roadmap-aside">
      <Panel class="roadmap-toc-panel">
        <PanelHeader variant="line" :level="2">{{ t('projects.toc') }}</PanelHeader>
        <PanelBody class="roadmap-toc__body">
          <Toc :key="`desktop-${tocLanguage}`" :aria-label="t('projects.toc')" :offset="96">
            <TocItem v-for="item in tocItems" :key="`desktop-${item.id}`" :href="`#${item.id}`">{{ item.text }}</TocItem>
          </Toc>
        </PanelBody>
      </Panel>

      <details class="roadmap-toc-collapsible">
        <summary>{{ t('projects.toc') }}</summary>
        <Toc :key="`mobile-${tocLanguage}`" :aria-label="t('projects.toc')" :offset="96">
          <TocItem v-for="item in tocItems" :key="`mobile-${item.id}`" :href="`#${item.id}`">{{ item.text }}</TocItem>
        </Toc>
      </details>
    </aside>

    <div class="roadmap-main">
      <Panel class="roadmap-detail__article">
        <PanelHeader variant="band" :level="2" :extra="localized(roadmap.readingTime)">{{ localCopy.roadmap[locale] }}</PanelHeader>
        <PanelBody class="roadmap-prose">
          <!-- Body is generated and sanitized by the build script; both languages live in the DOM and are shown by current language -->
          <div
            v-show="showZh"
            class="roadmap-content"
            :data-lang-block="roadmap.en ? 'zh' : undefined"
            lang="zh-CN"
            v-html="roadmap.html"
          ></div>
          <div
            v-if="roadmap.en"
            v-show="showEn"
            class="roadmap-content"
            data-lang-block="en"
            lang="en"
            v-html="roadmap.en.html"
          ></div>
        </PanelBody>
      </Panel>

      <Panel v-if="hasLinks" class="roadmap-quicklinks">
        <PanelHeader variant="line">{{ t('projects.quickAccess') }}</PanelHeader>
        <PanelBody>
          <div v-if="upstreamRepos.length" class="roadmap-quicklinks__group">
            <h3 class="roadmap-quicklinks__title">{{ t('projects.upstreamRepos') }}</h3>
            <ul class="roadmap-quicklinks__list">
              <li v-for="repo in upstreamRepos" :key="repo.url">
                <a :href="repo.url" target="_blank" rel="noopener noreferrer">
                  <span>{{ repo.label }}</span><span aria-hidden="true">↗</span>
                </a>
              </li>
            </ul>
          </div>

          <div v-if="quickLinks.length" class="roadmap-quicklinks__group">
            <h3 class="roadmap-quicklinks__title">{{ t('projects.quickLinks') }}</h3>
            <ul class="roadmap-quicklinks__list">
              <li v-for="link in quickLinks" :key="link.url">
                <a :href="link.url" target="_blank" rel="noopener noreferrer">
                  <span>{{ link.label }}</span><span aria-hidden="true">↗</span>
                </a>
              </li>
            </ul>
          </div>
        </PanelBody>
      </Panel>

      <Panel v-if="taskTags.length" class="roadmap-filters">
        <PanelHeader variant="line">{{ t('projects.quickViews') }}</PanelHeader>
        <PanelBody>
          <div class="roadmap-filters__list">
            <NuxtLink v-for="tag in taskTags" :key="tag.query" :to="`/tasks/?${tag.query}`">
              <Tag variant="outline">{{ tag.label }}</Tag>
            </NuxtLink>
          </div>
        </PanelBody>
      </Panel>

      <Panel class="roadmap-next-steps">
        <PanelHeader variant="line">{{ localCopy.nextSteps[locale] }}</PanelHeader>
        <PanelBody>
          <Steps :current="0" :aria-label="localCopy.nextSteps[locale]" :status-labels="stepStatusLabels">
            <Step :title="localCopy.step1Title[locale]" :description="localCopy.step1Body[locale]" />
            <Step
              :title="localCopy.step2Title[locale]"
              :description="localCopy.step2Body[locale]"
              :as="NuxtLink"
              :to="taskPlazaUrl"
            />
            <Step
              :title="localCopy.step3Title[locale]"
              :description="localCopy.step3Body[locale]"
              :href="primaryRepo?.url"
              :target="primaryRepo ? '_blank' : undefined"
              :rel="primaryRepo ? 'noopener noreferrer' : undefined"
            />
          </Steps>
        </PanelBody>
      </Panel>

      <!-- Related blogs: only show slugs that can be found in the blog data -->
      <section v-if="relatedBlogs.length" class="roadmap-related-posts" aria-labelledby="related-blogs-title">
        <SectionTitle id="related-blogs-title" variant="plain" :level="2">{{ t('projects.relatedBlogs') }}</SectionTitle>
        <div class="roadmap-related-posts__grid">
          <MediaCard
            v-for="post in relatedBlogs"
            :key="post.slug"
            ratio="16/9"
            :as="NuxtLink"
            :href="`/blogs/${post.slug}/`"
            :src="asset(`blogs/${post.cover.src}`)"
            :alt="post.cover_alt || ''"
            :title="localized(post.localizedTitle)"
            :category="localized(post.localizedAuthor)"
            :date="formatDate(post.published_at)"
            :level="3"
          >
            <template #tag>
              <Tag variant="outline" size="sm">{{ localized(post.readingTime) }}</Tag>
            </template>
          </MediaCard>
        </div>
      </section>

      <footer class="roadmap-detail__footer">
        <Button variant="text" :as="NuxtLink" to="/projects/">{{ t('projects.backAll') }}</Button>
        <Button variant="text" href="#top">{{ t('blogs.top') }}</Button>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import {NuxtLink} from '#components';
import {Breadcrumb, BreadcrumbItem, Button, MediaCard, PageHeader, Panel, PanelBody, PanelHeader, SectionTitle, Step, Steps, Tag, Toc, TocItem} from 'endfield-ui';
import type {Roadmap, BlogPost} from '~~/shared/types';

const props = defineProps<{roadmap: Roadmap; blogs: BlogPost[]}>();   // the parent page fetches the blog list once, avoiding a request per post
const {t, localized, formatDate, locale} = useI18n();
const asset = useAsset();   // related blog covers live under public/blogs/ and need the deploy prefix
useAnchorLanguage(() => Boolean(props.roadmap.en));   // direct #en-section-* links switch to English and scroll

// --- Local microcopy: section names and next-step guidance missing from the existing i18n table ---
const localCopy = {
  roadmap: {zh: '路线图', en: 'Roadmap'},
  nextSteps: {zh: '接下来', en: 'Next steps'},
  step1Title: {zh: '读完路线图', en: 'Read the roadmap'},
  step1Body: {zh: '了解方向、上游流程与 AI 使用规范。', en: 'Understand the direction, upstream workflow and AI rules.'},
  step2Title: {zh: '挑一个开放任务', en: 'Pick an open task'},
  step2Body: {zh: '申领边界清晰的任务，并在 Issue 下介绍自己。', en: 'Claim a scoped task, then introduce yourself in the issue.'},
  step3Title: {zh: '向上游提交', en: 'Ship upstream'},
  step3Body: {zh: '提交 PR、跟进评审，并留下可复用的笔记。', en: 'Open PRs, follow reviews, and record reusable notes.'},
};

const taskPlazaUrl = computed(() => `/tasks/?project=${encodeURIComponent(props.roadmap.id)}&status=available`);
const stepStatusLabels = computed(() => locale.value === 'en'
  ? {done: 'Completed', current: 'Current step', invalid: 'Invalid'}
  : {done: '已完成', current: '当前步骤', invalid: '有误'});

const headerMeta = computed(() => `// ${t('projects.updated')} ${formatDate(props.roadmap.updated_at)} · ${localized(props.roadmap.readingTime)}`);

// Show English when an English version exists and English is active; without English, always show Chinese
const showEn = computed(() => Boolean(props.roadmap.en) && locale.value === 'en');
const showZh = computed(() => !showEn.value);
const tocItems = computed(() => (showEn.value && props.roadmap.en?.toc?.length ? props.roadmap.en.toc : props.roadmap.toc) ?? []);
const tocLanguage = computed(() => showEn.value ? 'en' : 'zh');

// Repos, links and task filters follow the language; without English, keep the Chinese arrays
const upstreamRepos = computed(() => (showEn.value && props.roadmap.en?.upstream_repos?.length ? props.roadmap.en.upstream_repos : props.roadmap.upstream_repos) ?? []);
const quickLinks = computed(() => (showEn.value && props.roadmap.en?.quick_links?.length ? props.roadmap.en.quick_links : props.roadmap.quick_links) ?? []);
const taskTags = computed(() => (showEn.value && props.roadmap.en?.task_tags?.length ? props.roadmap.en.task_tags : props.roadmap.task_tags) ?? []);
const primaryRepo = computed(() => upstreamRepos.value[0]);
const hasLinks = computed(() => upstreamRepos.value.length > 0 || quickLinks.value.length > 0);

// The roadmap stores only slugs; replace them with full blog objects and drop slugs that cannot be found
const relatedBlogs = computed(() => props.roadmap.related_blogs
  .map(slug => props.blogs.find(blog => blog.slug === slug))
  .filter((post): post is BlogPost => Boolean(post)));
</script>

<style scoped lang="scss">
.roadmap-detail__header {
  margin-bottom: clamp(1.5rem, 3.5vw, 2.5rem);
}

.roadmap-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 16rem;
  gap: clamp(1.5rem, 4vw, 3rem);
  align-items: start;
}

.roadmap-main {
  grid-column: 1;
  grid-row: 1;
  min-width: 0;
}

.roadmap-aside {
  position: sticky;
  top: 6rem;
  grid-column: 2;
  grid-row: 1;
  min-width: 0;
}

.roadmap-layout:not(.has-toc) {
  grid-template-columns: minmax(0, 1fr);
  max-width: 58rem;
}

.roadmap-layout:not(.has-toc) .roadmap-main {
  grid-column: 1;
}

.roadmap-toc__body {
  padding: 0.5rem 0.75rem;
}

.roadmap-toc__body :deep(.ef-toc) {
  max-height: calc(100vh - 12rem);
  overflow-y: auto;
  overscroll-behavior: contain;
}

.roadmap-toc-collapsible {
  display: none;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
}

.roadmap-toc-collapsible summary {
  padding: 0.85rem 1rem;
  font-size: var(--ef-text-sm);
  font-weight: 500;
  color: var(--ef-ink);
  cursor: pointer;
}

.roadmap-toc-collapsible :deep(.ef-toc) {
  padding: 0 1rem 1rem;
}

.roadmap-detail__article :deep(.ef-panel-body) {
  padding: clamp(1rem, 2.5vw, 1.75rem);
}

.roadmap-prose :deep(.roadmap-content) {
  max-width: 48rem;   /* same reading width as blog/news bodies, so a line never runs past 60+ Chinese characters */
  font-size: var(--ef-text-base);
  line-height: 1.8;
  color: var(--ef-ink);
  overflow-wrap: anywhere;
}

.roadmap-prose :deep(.roadmap-content > :first-child) {
  margin-top: 0;
}

.roadmap-prose :deep(.roadmap-content p) {
  margin-block: 0 1.15rem;
}

.roadmap-prose :deep(.roadmap-content h2) {
  margin: 2.5rem 0 1rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--ef-line);
  font-size: var(--ef-text-2xl);
  font-weight: 700;
  line-height: 1.3;
  scroll-margin-top: 6rem;
}

.roadmap-prose :deep(.roadmap-content h2:first-child) {
  margin-top: 0;
  padding-top: 0;
  border-top: 0;
}

.roadmap-prose :deep(.roadmap-content h3) {
  margin: 2rem 0 0.75rem;
  font-size: var(--ef-text-lg);
  font-weight: 700;
  line-height: 1.4;
  scroll-margin-top: 6rem;
}

.roadmap-prose :deep(.roadmap-content a) {
  color: var(--ef-ink);
  text-decoration: underline;
  text-decoration-color: var(--ef-line-strong);
  text-underline-offset: 0.25em;
}

.roadmap-prose :deep(.roadmap-content a:hover) {
  color: var(--ef-accent-ink);
  text-decoration-color: var(--ef-accent-ink);
}

.roadmap-prose :deep(.roadmap-content strong) {
  color: var(--ef-ink);
  font-weight: 700;
}

.roadmap-prose :deep(.roadmap-content ul),
.roadmap-prose :deep(.roadmap-content ol) {
  margin: 0 0 1.25rem;
  padding-inline-start: 1.5em;
}

.roadmap-prose :deep(.roadmap-content li) {
  margin-bottom: 0.5rem;
  line-height: 1.75;
}

.roadmap-prose :deep(.roadmap-content blockquote) {
  margin: 1.5rem 0;
  padding: 1rem 1.25rem;
  border-inline-start: 3px solid var(--ef-action);
  background: var(--ef-surface-sunken);
  color: var(--ef-ink-secondary);
}

.roadmap-prose :deep(.roadmap-content blockquote p:last-child) {
  margin-bottom: 0;
}

.roadmap-prose :deep(.roadmap-callout) {
  margin: 1.5rem 0;
  padding: 1rem 1.25rem;
  border-inline-start: 3px solid var(--ef-action);
  background: var(--ef-surface-raised);
}

.roadmap-prose :deep(.roadmap-callout.is-warning),
.roadmap-prose :deep(.roadmap-callout.is-caution) {
  border-inline-start-color: var(--ef-warning);
}

.roadmap-prose :deep(.roadmap-callout.is-important) {
  border-inline-start-color: var(--ef-danger);
}

.roadmap-prose :deep(.roadmap-callout-title) {
  margin: 0 0 0.35rem;
  color: var(--ef-accent-ink);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  font-weight: 700;
}

.roadmap-prose :deep(.roadmap-callout.is-warning .roadmap-callout-title),
.roadmap-prose :deep(.roadmap-callout.is-caution .roadmap-callout-title) {
  color: var(--ef-warning);
}

.roadmap-prose :deep(.roadmap-callout.is-important .roadmap-callout-title) {
  color: var(--ef-danger);
}

.roadmap-prose :deep(.roadmap-content code) {
  padding: 0.1em 0.35em;
  background: var(--ef-surface-sunken);
  font-family: var(--ef-font-mono);
  font-size: 0.9em;
}

.roadmap-prose :deep(.roadmap-content pre) {
  overflow: auto;
  margin: 1.5rem 0;
  padding: 1rem 1.25rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-sunken);
  font-size: var(--ef-text-sm);
  line-height: 1.65;
}

.roadmap-prose :deep(.roadmap-content pre code) {
  padding: 0;
  background: none;
}

.roadmap-prose :deep(.roadmap-content img) {
  display: block;
  max-width: 100%;
  height: auto;
}

.roadmap-prose :deep(.roadmap-table-scroll) {
  overflow-x: auto;
  margin: 1.5rem 0;
}

.roadmap-prose :deep(.roadmap-content table) {
  width: 100%;
  min-width: 40rem;   /* keep horizontal scroll on narrow screens rather than one character per line */
  border-collapse: collapse;
  font-size: var(--ef-text-sm);
  line-height: 1.6;
}

.roadmap-prose :deep(.roadmap-content th),
.roadmap-prose :deep(.roadmap-content td) {
  padding: 0.7rem 0.85rem;
  border-bottom: 1px solid var(--ef-line);
  text-align: left;
  vertical-align: top;
  overflow-wrap: normal;
  word-break: normal;
}

.roadmap-prose :deep(.roadmap-content th) {
  background: var(--ef-surface-muted);
  font-weight: 700;
}

.roadmap-quicklinks,
.roadmap-filters,
.roadmap-next-steps {
  margin-top: clamp(1.25rem, 3vw, 2rem);
}

.roadmap-quicklinks :deep(.ef-panel-body) {
  display: grid;
  gap: 1.25rem;
}

.roadmap-quicklinks__title {
  margin: 0 0 0.5rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  font-weight: 700;
  color: var(--ef-ink-secondary);
  letter-spacing: 0.04em;
}

.roadmap-quicklinks__list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 0.35rem;
}

.roadmap-quicklinks__list a {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding-block: 0.35rem;
  border-bottom: 1px solid var(--ef-line);
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
  text-decoration: none;
  overflow-wrap: anywhere;
}

.roadmap-quicklinks__list li:last-child a {
  border-bottom: 0;
}

.roadmap-quicklinks__list a:hover {
  color: var(--ef-accent-ink);
}

.roadmap-quicklinks__list a span:first-child {
  min-width: 0;
  overflow-wrap: anywhere;
}

.roadmap-filters__list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.roadmap-filters__list a {
  text-decoration: none;
}

.roadmap-filters__list a:hover :deep(.ef-tag) {
  border-color: var(--ef-accent-ink);
}

.roadmap-related-posts {
  margin-top: clamp(2rem, 5vw, 3.5rem);
}

.roadmap-related-posts__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(1rem, 2.5vw, 1.75rem);
  margin-top: 1.25rem;
}

.roadmap-detail__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-top: clamp(2rem, 4vw, 3rem);
  padding-top: 1.25rem;
  border-top: 1px solid var(--ef-line);
}

@media (max-width: 980px) {
  .roadmap-layout,
  .roadmap-layout.has-toc {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 1.25rem;
    max-width: none;
  }

  .roadmap-aside {
    position: static;
    width: 100%;
  }

  .roadmap-toc-panel {
    display: none;
  }

  .roadmap-toc-collapsible {
    display: block;
  }
}

@media (max-width: 720px) {
  .roadmap-related-posts__grid {
    grid-template-columns: 1fr;
  }
}
</style>
