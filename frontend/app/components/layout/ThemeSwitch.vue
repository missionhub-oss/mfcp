<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Light/dark theme switch: thin i18n wrapper around endfield-ui's ThemeSwitch.
Usage:
  <ThemeSwitch />
The first-paint theme is set earlier by nuxt.config's inline script; SSR defaults to dark to match html[data-theme].
-->
<template>
  <EndfieldThemeSwitch
    class="theme-switch"
    size="sm"
    variant="plain"
    :light-label="t('a11y.themeLight')"
    :dark-label="t('a11y.themeDark')"
    :default-dark="true"
  />
</template>

<script setup lang="ts">
import {ThemeSwitch as EndfieldThemeSwitch} from 'endfield-ui';

const {t} = useI18n();
</script>
