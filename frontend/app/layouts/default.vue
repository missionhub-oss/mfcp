<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Site shell: header, account dialog, main content, footer and floating mascot pet share one layout.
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
    <HomeMascotPet v-if="!isGallery && !isLeaderboard" />
  </div>
</template>

<script setup lang="ts">
/*
 * The layout fetches site metadata once; the task count goes to the header, the rules year to the footer.
 * The account dialog and floating mascot pet are mounted here so the whole site shares one continuous instance.
 */
import AppHeader from '~/components/layout/AppHeader.vue';
import AppFooter from '~/components/layout/AppFooter.vue';
import AccountDialog from '~/components/account/AccountDialog.vue';
import HomeMascotPet from '~/components/home/HomeMascotPet.vue';

const {t} = useI18n();
const route = useRoute();
const {data: site} = await useSiteMeta();
const isGallery = computed(() => route.path.replace(/\/+$/, '') === '/gallery');
const isLeaderboard = computed(() => route.path.replace(/\/+$/, '') === '/leaderboard');
</script>
