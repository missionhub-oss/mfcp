<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Site shell: header, account dialog, main content, footer and floating mascot pet share one layout.
Usage: the Nuxt default layout; page content enters through <slot />.
-->
<template>
  <div class="mfcp-shell">
    <a class="mfcp-skip-link" href="#main">{{ t('nav.skip') }}</a>
    <AppHeader :task-count="taskCount" />
    <AccountDialog />
    <div class="mfcp-content">
      <slot />
    </div>
    <AppFooter :year="site?.rules?.year" />
    <HomeMascotPet v-if="showMascot" :key="String(compactMascot)" :compact="compactMascot" />
  </div>
</template>

<script setup lang="ts">
/*
 * The layout fetches site metadata once; this year's claimable tasks go to the header, the rules year to the footer.
 * The account dialog and floating mascot pet are mounted here so the whole site shares one continuous instance.
 */
import AppHeader from '~/components/layout/AppHeader.vue';
import AppFooter from '~/components/layout/AppFooter.vue';
import AccountDialog from '~/components/account/AccountDialog.vue';
import HomeMascotPet from '~/components/home/HomeMascotPet.vue';

const {t} = useI18n();
const route = useRoute();
const {data: site} = await useSiteMeta();
const programYear = useProgramYear(() => site.value?.meta.builtAt);
const taskCount = computed(() => site.value ? site.value.availableByYear[String(programYear.value)] ?? 0 : undefined);
const currentPath = computed(() => route.path.replace(/\/+$/, ''));
// The gallery and the leaderboard bring their own mascot
const showMascot = computed(() => !['/gallery', '/leaderboard'].includes(currentPath.value));
const compactMascot = computed(() => currentPath.value === '/tasks');   // smaller above the dense task cards
</script>
