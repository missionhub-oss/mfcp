<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Site shell: header, account dialog, main content and footer share one vertical layout.
Usage: the Nuxt default layout; page content enters through <slot />.
-->
<template>
  <div class="mfcp-shell">
    <a class="mfcp-skip-link" href="#main">{{ t('nav.skip') }}</a>
    <AppHeader :task-count="site?.taskStats.available" />
    <AccountDialog />
    <div class="mfcp-content">
      <slot />
    </div>
    <AppFooter :year="site?.rules?.year" />
  </div>
</template>

<script setup lang="ts">
/*
 * The layout fetches site metadata once; the task count goes to the header, the rules year to the footer.
 * The account dialog is mounted here so the whole site has one instance instead of one per page.
 */
import AppHeader from '~/components/layout/AppHeader.vue';
import AppFooter from '~/components/layout/AppFooter.vue';
import AccountDialog from '~/components/account/AccountDialog.vue';

const {t} = useI18n();
const {data: site} = await useSiteMeta();
</script>
