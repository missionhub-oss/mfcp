<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Site footer: copyright year, GitHub repository and community entry, wrapped into a quiet closing band with endfield-ui's Panel.
Usage:
  <AppFooter :year="2026" />    <!-- falls back to the current year when omitted -->
-->
<template>
  <footer class="app-footer">
    <div class="mfcp-container">
      <Panel :bordered="false" class="app-footer__panel">
        <PanelBody class="app-footer__body">
          <div class="app-footer__identity">
            <p class="app-footer__mark">MFCP // MISSION FORGE CONTRIBUTOR PROGRAM</p>
            <p class="app-footer__copy">© {{ year }} MissionHub</p>
          </div>

          <nav class="app-footer__links" :aria-label="navLabel">
            <a :href="repositoryUrl" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
            <a :href="communityUrl" target="_blank" rel="noopener noreferrer">{{ t('nav.join') }}</a>
            <a :href="discordUrl" target="_blank" rel="noopener noreferrer">Discord ↗</a>
            <NuxtLink to="/projects/">{{ t('nav.projects') }}</NuxtLink>
            <NuxtLink to="/tasks/">{{ t('nav.tasks') }}</NuxtLink>
          </nav>
        </PanelBody>
      </Panel>
    </div>
  </footer>
</template>

<script setup lang="ts">
/*
 * The layout passes the rules year as the copyright year; the error page has no data and falls back to the current year.
 * The footer navigation is named separately so it does not clash with the header's "main navigation" landmark.
 */
import {Panel, PanelBody} from 'endfield-ui';
import {communityUrl, discordUrl, repositoryUrl} from '~/utils/content';

const props = defineProps<{year?: number}>();
const {t, locale} = useI18n();
const year = computed(() => props.year ?? new Date().getFullYear());
const navLabel = computed(() => locale.value === 'zh' ? '页脚导航' : 'Footer navigation');
</script>

<style scoped lang="scss">
.app-footer {
  flex-shrink: 0;
  padding-block: 1.5rem clamp(1.5rem, 3vw, 2rem);
  border-top: 1px solid var(--ef-line);
  background: var(--ef-surface);
}

.app-footer__panel {
  background: var(--ef-surface-raised);
}

.app-footer__body {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  flex-wrap: wrap;
}

.app-footer__identity {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.app-footer__mark {
  margin: 0;
  color: var(--ef-accent-ink);
  font-family: var(--ef-font-mono);
  font-size: var(--ef-text-xs);
  font-weight: 700;
  letter-spacing: 0.12em;
}

.app-footer__copy {
  margin: 0;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
}

.app-footer__links {
  display: flex;
  align-items: center;
  gap: clamp(0.75rem, 3vw, 1.75rem);
  flex-wrap: wrap;
}

.app-footer__links a {
  display: inline-flex;
  min-height: 1.5rem;
  align-items: center;
  padding-block: 0.125rem;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
  text-decoration: underline;
  text-decoration-color: transparent;
  text-underline-offset: 0.2em;
  transition:
    color var(--ef-duration-fast) var(--ef-ease-standard),
    text-decoration-color var(--ef-duration-fast) var(--ef-ease-standard);
}

.app-footer__links a:hover {
  color: var(--ef-ink);
  text-decoration-color: var(--ef-action);
}

@media (max-width: 700px) {
  .app-footer__body {
    align-items: flex-start;
    flex-direction: column;
    gap: 1rem;
  }
}
</style>
