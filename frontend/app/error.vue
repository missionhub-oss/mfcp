<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Error page: 404 and ordinary service errors share one endfield-ui shell.
Nuxt does not render the default layout on error, so AppHeader / AppFooter / AccountDialog are mounted by hand here;
the page keeps #not-found-box, #link-home, #link-profile and the hidden reveal logic for the static 404 and the interaction tests.
-->
<template>
  <div class="mfcp-shell">
    <a class="mfcp-skip-link" href="#main">{{ t('nav.skip') }}</a>
    <AppHeader />
    <AccountDialog />

    <main id="main" class="error-page">
      <!-- hidden until the client theme and brand are ready, so the first paint does not flash the default colors -->
      <div id="not-found-box" class="error-page__inner" :hidden="!revealed">
        <PageHeader
          class="error-page__header"
          :meta="headerMeta"
          :description="copy.description"
          divider
        >
          <template #title>
            <span>{{ titleParts.main }}</span>
            <span v-if="titleParts.sub" class="error-page__title-dot" aria-hidden="true"> · </span>
            <span v-if="titleParts.sub" class="error-page__title-en">{{ titleParts.sub }}</span>
          </template>
        </PageHeader>

        <div class="error-page__grid">
          <Panel class="error-page__panel">
            <PanelHeader variant="band" :level="2" :extra="`HTTP ${statusCode}`">
              {{ copy.panelTitle }}
            </PanelHeader>

            <PanelBody class="error-page__body">
              <p class="error-page__signal">{{ copy.signal }}</p>
              <p class="error-page__hint">{{ copy.hint }}</p>

              <dl class="error-page__readout">
                <div class="error-page__row">
                  <dt>{{ copy.routeLabel }}</dt>
                  <dd>{{ revealed ? route.fullPath : '—' }}</dd>
                </div>
                <div class="error-page__row">
                  <dt>{{ copy.statusLabel }}</dt>
                  <dd>{{ statusCode }}</dd>
                </div>
                <div class="error-page__row">
                  <dt>{{ copy.shellLabel }}</dt>
                  <dd class="error-page__ok">{{ copy.shellValue }}</dd>
                </div>
              </dl>

              <ButtonGroup class="error-page__actions" align="start" gap="md">
                <Button id="link-home" variant="action" size="lg" :as="NuxtLink" to="/">
                  <span>{{ copy.home }}</span>
                  <template #icon-end><ArrowCorner /></template>
                </Button>
                <Button id="link-profile" variant="control" size="lg" :as="NuxtLink" to="/profile/">
                  <span>{{ copy.profile }}</span>
                </Button>
              </ButtonGroup>
            </PanelBody>
          </Panel>

          <!-- Right-hand beacon plate: pure decoration, skipped by screen readers; collapses into the same column on narrow screens -->
          <aside class="error-page__aside" aria-hidden="true">
            <CornerBrackets size="md" class="error-page__frame">
              <div class="error-page__plate">
                <p class="error-page__plate-meta">
                  <span class="error-page__dot"></span>
                  <span>MFCP // NAV BEACON</span>
                </p>

                <GhostText variant="outline" class="error-page__code">{{ statusCode }}</GhostText>

                <p class="error-page__plate-foot">
                  <span>{{ copy.shellLabel }}</span>
                  <span class="error-page__plate-state">{{ copy.shellValue }}</span>
                </p>
              </div>
            </CornerBrackets>
          </aside>
        </div>

        <section class="error-page__routes" aria-labelledby="error-routes-title">
          <SectionTitle id="error-routes-title" variant="plain" :level="2">
            {{ copy.routes }}
          </SectionTitle>

          <div class="error-page__route-links">
            <Button variant="text" :as="NuxtLink" to="/tasks/">{{ t('nav.tasks') }}</Button>
            <Button variant="text" :as="NuxtLink" to="/leaderboard/">{{ t('nav.ranking') }}</Button>
            <Button variant="text" :as="NuxtLink" to="/jobs/">{{ t('nav.jobs') }}</Button>
            <Button variant="text" :as="NuxtLink" to="/blogs/">{{ t('nav.blogs') }}</Button>
          </div>
        </section>
      </div>
    </main>

    <AppFooter />
  </div>
</template>

<script setup lang="ts">
/*
 * The error page replaces App.vue, so brand, theme, locale and the local session must all be re-initialized here;
 * otherwise a 404 falls back to endfield's default signal yellow/dark, or the header cannot read the signed-in account.
 */
import {NuxtLink} from '#components';
import {
  ArrowCorner,
  Button,
  ButtonGroup,
  CornerBrackets,
  GhostText,
  PageHeader,
  Panel,
  PanelBody,
  PanelHeader,
  SectionTitle,
  useTheme as useEndfieldTheme,
} from 'endfield-ui';
import {THEME_COLORS} from '~~/theme';
import AppFooter from '~/components/layout/AppFooter.vue';
import AppHeader from '~/components/layout/AppHeader.vue';
import AccountDialog from '~/components/account/AccountDialog.vue';

const props = defineProps<{error?: {statusCode?: number; statusMessage?: string}}>();

const {t, locale, initLocale} = useI18n();
const {init: initAccount} = useAccount();
const {resolvedTheme} = useEndfieldTheme();   // read ef-theme so the error page keeps the selected theme

const statusCode = computed(() => props.error?.statusCode ?? 404);
const notFound = computed(() => statusCode.value === 404);
const revealed = ref(false);
const route = useRoute();

// The title follows the locale: English shows English only, Chinese keeps the bilingual pair; add at most one noindex, error pages should stay out of search indexes
const titleParts = computed(() => {
  const main = locale.value === 'en'
    ? (notFound.value ? 'Page Not Found' : 'Service Error')
    : (notFound.value ? '页面未找到' : '服务暂时不可用');
  const sub = locale.value === 'en' ? '' : (notFound.value ? 'Page Not Found' : 'Service Error');
  return {main, sub};
});
const headerMeta = computed(() => notFound.value
  ? '// MFCP · NAVIGATION / 404'
  : `// MFCP · SYSTEM FAULT / ${statusCode.value}`);

// The error page has no dedicated copy keys, so keep a small local set per language instead of adding error-only keys to content.mjs
const copy = computed(() => {
  if (locale.value === 'en') {
    return notFound.value
      ? {
        description: 'No MFCP page or contributor record matches this address. Head home or look up a GitHub username.',
        panelTitle: 'Signal report',
        signal: 'Signal lost. There is no archive at the requested coordinates.',
        hint: 'Check that the address is complete, or re-enter the site from one of the routes below.',
        routeLabel: 'REQUEST',
        statusLabel: 'STATUS',
        shellLabel: 'SHELL',
        shellValue: 'ONLINE',
        home: 'Back home',
        profile: 'Look up a profile',
        routes: 'Continue exploring',
      }
      : {
        description: 'The service failed while handling this request. Try again shortly; if the problem persists, report it in the community.',
        panelTitle: 'System fault',
        signal: 'Signal fault. The page was interrupted before it could render.',
        hint: 'Try again shortly, or return home and continue from another route.',
        routeLabel: 'REQUEST',
        statusLabel: 'STATUS',
        shellLabel: 'SHELL',
        shellValue: 'DEGRADED',
        home: 'Back home',
        profile: 'Look up a profile',
        routes: 'Continue exploring',
      };
  }

  return notFound.value
    ? {
      description: '未找到对应的 MFCP 页面或贡献者履历，请返回首页或通过 GitHub 用户名查询。',
      panelTitle: '信号报告',
      signal: '信号中断：请求的坐标没有对应的档案。',
      hint: '检查地址是否完整，或从下方入口重新进入站点。',
      routeLabel: '请求',
      statusLabel: '状态',
      shellLabel: '壳层',
      shellValue: '在线',
      home: '返回首页',
      profile: '查询开源履历',
      routes: '继续探索',
    }
    : {
      description: '服务处理请求时出错，请稍后重试；如果问题持续存在，请在社区中反馈。',
      panelTitle: '系统故障',
      signal: '信号异常：页面在渲染前被中断。',
      hint: '请稍后重试，或返回首页从其他入口继续。',
      routeLabel: '请求',
      statusLabel: '状态',
      shellLabel: '壳层',
      shellValue: '降级',
      home: '返回首页',
      profile: '查询开源履历',
      routes: '继续探索',
    };
});

useHead({
  title: computed(() => locale.value === 'en'
    ? (notFound.value ? 'Page not found · MFCP' : 'Service error · MFCP')
    : (notFound.value ? 'MFCP · 页面未找到' : 'MFCP · 服务错误')),
  htmlAttrs: {
    lang: computed(() => locale.value === 'en' ? 'en' : 'zh-CN'),
  },
  meta: [
    {name: 'robots', content: 'noindex,nofollow'},
    {name: 'theme-color', content: computed(() => resolvedTheme.value === 'light' ? THEME_COLORS.light : THEME_COLORS.dark)},
  ],
});

onMounted(() => {
  initLocale();   // restore the local locale choice before revealing the box, so English users never see a flash of Chinese
  initAccount();
  revealed.value = true;   // show the box only after client styles and theme are ready
});
</script>

<style scoped lang="scss">
/* --- Layout: the shell fills a screen and the error block centers horizontally and vertically in the rest --- */
.error-page {
  display: flex;
  flex: 1 0 auto;
  flex-direction: column;
  justify-content: center;
  overflow: clip;
  padding-block: clamp(2rem, 6vw, 4.5rem) clamp(1.5rem, 4vw, 3rem);
  background: var(--ef-surface);
  color: var(--ef-ink);
}

.error-page__inner {
  width: min(calc(100% - var(--mfcp-gutter) * 2), 70rem);
  margin-inline: auto;
}

.error-page__header {
  margin-bottom: clamp(1.5rem, 4vw, 2.5rem);
}

.error-page__title-en {
  white-space: nowrap;
}

/* --- Main panel and beacon plate: two columns on desktop, one on narrow screens --- */
.error-page__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(0, 0.85fr);
  gap: clamp(1rem, 2.4vw, 1.75rem);
  align-items: stretch;
}

.error-page__panel {
  min-width: 0;
}

.error-page__body {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
  padding: clamp(1.25rem, 3vw, 2rem);
}

/* The signal bar on the left uses the brand action color while body text stays regular ink; no dark blocks copied from the old 404 */
.error-page__signal {
  margin: 0;
  padding-left: 0.875rem;
  border-left: 3px solid var(--ef-action);
  font-size: var(--ef-text-lg);
  font-weight: 700;
  line-height: 1.5;
}

.error-page__hint {
  margin: 0;
  max-width: 56ch;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
  line-height: 1.7;
}

/* --- Diagnostic readout: three hairline cells, collapsing to one column on narrow screens --- */
.error-page__readout {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1px;
  margin: 0.5rem 0 0;
  border: 1px solid var(--ef-line);
  background: var(--ef-line);
}

.error-page__row {
  min-width: 0;
  padding: 0.75rem 0.875rem;
  background: var(--ef-surface);
}

.error-page__row dt {
  color: var(--ef-ink-secondary);
  font-family: var(--ef-font-mono);
  font-size: var(--ef-text-micro);
  letter-spacing: 0.12em;
}

.error-page__row dd {
  margin: 0.3rem 0 0;
  color: var(--ef-ink);
  font-family: var(--ef-font-mono);
  font-size: var(--ef-text-xs);
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.error-page__ok {
  color: var(--ef-accent-ink);
}

.error-page__actions {
  margin-top: 0.5rem;
}

/* --- Beacon plate: one surface layer below, corner brackets in the brand action color --- */
.error-page__frame {
  --bracket-color: var(--ef-action);
  --bracket-offset: 6px;
  height: 100%;
}

.error-page__plate {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 1rem;
  min-height: 100%;
  padding: clamp(1.25rem, 3vw, 2rem);
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-sunken);
  overflow: hidden;
}

.error-page__plate-meta {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--ef-accent-ink);
  font-family: var(--ef-font-mono);
  font-size: var(--ef-text-micro);
  font-weight: 700;
  letter-spacing: 0.12em;
}

.error-page__dot {
  width: 0.45rem;
  height: 0.45rem;
  background: var(--ef-action);
}

.error-page__code {
  --ghost-ink: var(--ef-line-strong);
  margin-block: auto;
  font-size: clamp(5rem, 9vw, 8rem);
  text-align: right;
}

.error-page__plate-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin: 0;
  padding-top: 0.75rem;
  border-top: 1px solid var(--ef-line);
  color: var(--ef-ink-secondary);
  font-family: var(--ef-font-mono);
  font-size: var(--ef-text-micro);
  letter-spacing: 0.1em;
}

.error-page__plate-state {
  color: var(--ef-accent-ink);
}

/* --- Continue exploring: reuses the section-title bar, links flow in a wrapping row --- */
.error-page__routes {
  margin-top: clamp(2rem, 5vw, 3rem);
}

.error-page__route-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1rem;
  margin-top: 0.75rem;
}

/* --- Responsive: once single-column the beacon plate compresses into one horizontal readout, with no horizontal scroll at 390 --- */
@media (max-width: 900px) {
  .error-page__grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .error-page__plate {
    min-height: 13rem;
  }
}

@media (max-width: 600px) {
  .error-page__readout {
    grid-template-columns: minmax(0, 1fr);
  }

  /* Chinese and English titles take one line each, so Page / Not / Found never breaks mid-phrase */
  .error-page__title-dot {
    display: none;
  }

  .error-page__title-en {
    display: block;
    margin-top: 0.25rem;
  }

  .error-page__code {
    font-size: clamp(4.5rem, 18vw, 6rem);
  }
}

@media (max-width: 420px) {
  .error-page__actions :deep(.ef-button) {
    width: 100%;
    justify-content: center;
  }
}
</style>
