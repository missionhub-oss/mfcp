<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

-->
<template>
  <main id="main" class="mfcp-container mfcp-page">
    <Profile :lookup="lookup" />
  </main>
</template>

<script setup lang="ts">
/*
Public lookup page shell: hands the /profile/?user=<login> lookup name to Profile, which resolves it through useProfile.
Usage example (rendered automatically by the router):
  /profile/            → sign-in card or the owner's profile
  /profile/?user=foo   → registered logins redirect to /foo/, unregistered ones see the registration hint
*/
import Profile from '~/components/profile/Profile.vue';

const route = useRoute();
const lookup = computed(() => {
  const value = route.query.user;                    // accept a single string only; array queries count as empty
  return typeof value === 'string' ? value : '';
});
usePageBody({page: 'profile'});
usePageSeo({titleKey: 'meta.title.profile', descriptionKey: 'account.profilePageDesc', path: 'profile/'});
</script>
