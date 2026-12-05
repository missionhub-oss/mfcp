<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Light/dark theme switch: uses endfield-ui's useTheme to write html[data-theme] and the ef-theme store.
Usage:
  <ThemeSwitch />
The first-paint theme is set earlier by nuxt.config's inline script; this only toggles it and exposes an accessible name.
-->
<template>
  <IconButton class="theme-switch" variant="plain" size="sm" :aria-label="label" @click="toggleTheme">
    <svg class="theme-switch__sun" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
    <svg class="theme-switch__moon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
    </svg>
  </IconButton>
</template>

<script setup lang="ts">
/*
 * endfield's useTheme shares its name with the legacy ~/composables/useTheme, so import it under an alias.
 * The first frame uses the pre-hydration label and follows the real theme only after mount, keeping SSR and client attributes consistent.
 */
import {IconButton, useTheme as useEndfieldTheme} from 'endfield-ui';

const {t} = useI18n();
const {resolvedTheme, setTheme} = useEndfieldTheme();
const hydrated = ref(false);

onMounted(() => {
  hydrated.value = true;   // no localStorage on the server, so update the accessible label from the real theme after mount
});

const isDark = computed(() => resolvedTheme.value === 'dark');
const label = computed(() => {
  const dark = hydrated.value ? isDark.value : true;   // SSR defaults to dark, matching html[data-theme]
  return dark ? t('a11y.themeLight') : t('a11y.themeDark');
});

const toggleTheme = () => {
  // Read the theme straight from the DOM so the action matches the sun/moon icon currently shown
  const current = document.documentElement.dataset.theme === 'dark';
  setTheme(current ? 'light' : 'dark');
};
</script>

<style scoped lang="scss">
/* Both sun and moon icons sit in the DOM and html[data-theme] picks one, so there is no flash before hydration */
.theme-switch__moon {
  display: none;
}

html[data-theme="dark"] .theme-switch__sun {
  display: none;
}

html[data-theme="dark"] .theme-switch__moon {
  display: block;
}
</style>
