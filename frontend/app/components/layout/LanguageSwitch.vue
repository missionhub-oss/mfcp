<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Language switch: Chinese / EN, calling the existing useI18n().setLocale; state stays in the single site-wide locale source.
Usage:
  <LanguageSwitch />
-->
<template>
  <SegmentedControl
    :model-value="locale"
    size="sm"
    variant="outline"
    :aria-label="t('a11y.language')"
    @update:model-value="selectLocale"
  >
    <Segment value="zh">中</Segment>
    <Segment value="en">EN</Segment>
  </SegmentedControl>
</template>

<script setup lang="ts">
/*
 * Read the current locale only, with no local copy in the component; setLocale handles both html lang and localStorage.
 */
import {Segment, SegmentedControl} from 'endfield-ui';

const {t, locale, setLocale} = useI18n();

const selectLocale = (value: string) => {
  setLocale(value === 'en' ? 'en' : 'zh');
};
</script>
