<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Site header: endfield-ui's TopBar carries the brand, desktop navigation and tool area; narrow screens fold the sections into NavMenu.
Usage:
  <AppHeader :task-count="site?.taskStats.available ?? 0" />
The task count comes from the layout; live changes stay in useTaskCount's shared state.
-->
<template>
  <TopBar>
    <!-- Brand area: industrial mark plus two-line wordmark, always linking back to the site root -->
    <template #brand>
      <NuxtLink to="/" class="app-brand" :aria-label="t('nav.home')">
        <span class="app-brand__mark" aria-hidden="true">M<span>F</span></span>
        <span class="app-brand__name">Mission <span>Forge</span></span>
      </NuxtLink>
    </template>

    <!-- Desktop navigation: each section lights up for the current path; the task board stands alone as the primary action block -->
    <nav id="main-nav" class="app-header__nav" :aria-label="t('nav.label')">
      <NuxtLink
        v-for="item in sections"
        :key="item.path"
        :to="`/${item.path}/`"
        class="app-header__nav-link"
        :class="{'is-current': active(item.path)}"
        :aria-current="active(item.path) ? 'page' : undefined"
      >
        {{ t(item.label) }}
      </NuxtLink>
      <a class="app-header__nav-link" :href="portalUrl" target="_blank" rel="noopener noreferrer">
        {{ t('nav.portal') }}
      </a>
      <NavAction
        class="app-header__tasks"
        :class="{'is-current': active('tasks')}"
        :as="NuxtLink"
        to="/tasks/"
        :aria-current="active('tasks') ? 'page' : undefined"
      >
        <template #icon><ArrowRight /></template>
        <span class="app-header__task-label">
          {{ t('nav.tasks') }}
          <Tag v-if="count !== null" variant="accent" size="sm" numeric>{{ count }}</Tag>
        </span>
      </NavAction>
    </nav>

    <!-- Tool area: brand color, language, light/dark theme; the account button sits in TopBar's action slot -->
    <template #tools>
      <div class="app-header__tools">
        <LanguageSwitch class="app-header__language" />
        <ThemeSwitch class="app-header__theme" />
      </div>
    </template>

    <template #action>
      <AccountTrigger />
    </template>

    <!-- Narrow screens: one menu button opens the full-screen NavMenu, which keeps its own copy of the tool switches -->
    <template #menu>
      <div class="app-header__menu">
        <NavMenu
          v-model:open="menuOpen"
          :title="t('nav.label')"
          :nav-label="t('nav.label')"
          :close-label="closeMenuLabel"
          ghost="MFCP"
        >
          <template #trigger>
            <IconButton :aria-label="t('nav.menu')">
              <Menu />
            </IconButton>
          </template>
          <NavMenuItem
            v-for="item in sections"
            :key="item.path"
            :as="NuxtLink"
            :to="`/${item.path}/`"
            :current="active(item.path)"
          >
            {{ t(item.label) }}
          </NavMenuItem>
          <NavMenuItem :href="portalUrl" target="_blank" rel="noopener noreferrer">
            {{ t('nav.portal') }}
          </NavMenuItem>
          <template #tools>
            <div class="app-header__menu-tools">
              <LanguageSwitch />
              <ThemeSwitch />
            </div>
          </template>
          <template #footer>
            <div class="app-header__menu-footer">
              <AccountTrigger trigger-id="account-trigger-menu" />
              <NavAction
                class="app-header__tasks"
                :class="{'is-current': active('tasks')}"
                :as="NuxtLink"
                to="/tasks/"
                layout="block"
                :aria-current="active('tasks') ? 'page' : undefined"
              >
                <template #icon><ArrowRight /></template>
                <span class="app-header__task-label">
                  {{ t('nav.tasks') }}
                  <Tag v-if="count !== null" variant="accent" size="sm" numeric>{{ count }}</Tag>
                </span>
              </NavAction>
            </div>
          </template>
        </NavMenu>
      </div>
    </template>
  </TopBar>
</template>

<script setup lang="ts">
/*
 * The header only composes endfield-ui components and --ef-* utility classes; it never duplicates navigation or task state.
 * AccountTrigger decides whether to go to the profile or open the account dialog; AppHeader only places it.
 */
import {ArrowRight, IconButton, Menu, NavAction, NavMenu, NavMenuItem, Tag, TopBar} from 'endfield-ui';
import {NuxtLink} from '#components';   // :as needs a real router component; the <NuxtLink> in the template cannot be used as a value
import AccountTrigger from '~/components/account/AccountTrigger.vue';
import LanguageSwitch from '~/components/layout/LanguageSwitch.vue';
import ThemeSwitch from '~/components/layout/ThemeSwitch.vue';

const props = defineProps<{taskCount?: number}>();   // claimable task count from the layout; no badge when the error page has no data
const {t, locale} = useI18n();
const {dialogOpen} = useAccount();
const count = useTaskCount();   // shared number kept in sync with the task board
const menuOpen = ref(false);
// Lock background scroll while the full-screen menu is open; the account dialog locks it too, so do not unlock from here
watch(menuOpen, open => {
  if (!import.meta.client) return;
  if (open) document.body.style.overflow = 'hidden';
  else if (!dialogOpen.value) document.body.style.overflow = '';
});
// Layout data can arrive a beat late on client navigation; fill it only when empty and never overwrite the live value
watch(() => props.taskCount, value => {
  if (value != null && count.value === null) count.value = value;
}, {immediate: true});
const route = useRoute();
const portalUrl = 'https://missionhub-oss.github.io/website/';   // the community portal is still a separate site

const sections = [
  {path: 'leaderboard', label: 'nav.ranking'},
  {path: 'jobs', label: 'nav.jobs'},
  {path: 'events', label: 'nav.events'},
  {path: 'news', label: 'nav.news'},
  {path: 'blogs', label: 'nav.blogs'},
] as const;

// Strip trailing slashes before comparing so a section index and its detail pages both count as current
const currentPath = computed(() => route.path.replace(/\/+$/, '') || '/');
const active = (section: string) => currentPath.value === `/${section}` || currentPath.value.startsWith(`/${section}/`);

// The full-screen menu has no close label in the copy table, so supply a short one per language
const closeMenuLabel = computed(() => locale.value === 'zh' ? '关闭菜单' : 'Close menu');
</script>

<style scoped lang="scss">
/* Original MFCP wordmark: red M/F block plus Mission Forge. Do not redesign it. */
.app-brand {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--ef-ink);
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -1px;
  text-decoration: none;
  white-space: nowrap;
}

.app-brand__mark {
  display: flex;
  width: 34px;
  height: 34px;
  margin-right: 7px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  padding-right: 4px;
  background: var(--ef-action);
  color: #fff;
  font: 800 21px/1 var(--ef-font-display);
  letter-spacing: -5px;
}

.app-brand__mark span {
  font-size: 16px;
  transform: translateY(5px);
}

.app-brand__name span {
  color: var(--ef-ink-secondary);
  font-weight: 400;
}

/* Desktop navigation: draw the current section underline from tokens; the links themselves stay plain */
.app-header__nav {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: center;
  gap: 0.125rem;
}

.app-header__nav-link {
  padding: 0.5rem 0.45rem;
  border-bottom: 2px solid transparent;
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
  font-weight: 500;
  line-height: 1.4;
  text-decoration: none;
  white-space: nowrap;
  transition:
    color var(--ef-duration-fast) var(--ef-ease-standard),
    border-color var(--ef-duration-fast) var(--ef-ease-standard);
}

.app-header__nav-link:hover {
  color: var(--ef-ink);
}

.app-header__nav-link.is-current {
  border-bottom-color: var(--ef-action);
  color: var(--ef-accent-ink);
}

.app-header__tasks {
  margin-left: 0.375rem;
}

/* The task board has no text to underline, so mark the current section with a signal-colored ring */
.app-header__tasks.is-current {
  box-shadow: inset 0 0 0 2px var(--ef-action);
}

.app-header__task-label {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.app-header__tools {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.app-header__menu {
  display: none;
}

.app-header__menu-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.app-header__menu-footer {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

/* Fold the desktop nav into the full-screen menu when space runs out; the tool area stays until 820px */
@media (max-width: 1239px) {
  .app-header__nav {
    display: none;
  }

  .app-header__menu {
    display: flex;
  }
}

@media (max-width: 820px) {
  .app-header__language {
    display: none;
  }
}

@media (max-width: 700px) {
  .app-brand {
    font-size: 21px;
  }
}

@media (max-width: 460px) {
  /* Keep the theme control in the full-screen menu at the narrowest size. */
  .app-header__theme {
    display: none;
  }
}

@media (max-width: 430px) {
  .app-brand {
    gap: 5px;
    font-size: 17px;
  }

  .app-brand__mark {
    width: 26px;
    height: 26px;
    margin-right: 2px;
    font-size: 17px;
  }

  .app-brand__mark span {
    font-size: 13px;
    transform: translateY(4px);
  }
}
</style>
