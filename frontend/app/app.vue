<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

App entry: mounts the layout and pages, starts the locale and the local account session.
endfield-ui reads ef-theme and html[data-theme] itself inside useTheme, so the legacy theme is no longer initialized here.
-->
<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup lang="ts">
import {useTheme as useEndfieldTheme} from 'endfield-ui';
import {THEME_COLORS} from '~~/theme';

const {initLocale} = useI18n();
const {init} = useAccount();
const {resolvedTheme} = useEndfieldTheme();   // endfield light/dark theme (also for the gallery)
useEnhanced();                // legacy pages still have js-only controls, so keep the enhanced flag

// Address-bar color follows the theme; the initial value still comes from theme-color in nuxt.config
useHead(() => ({
  meta: [{
    name: 'theme-color',
    content: resolvedTheme.value === 'light' ? THEME_COLORS.light : THEME_COLORS.dark,
  }],
}));

onMounted(() => {
  initLocale();
  init();
});
</script>
