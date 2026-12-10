<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

-->
<template>
  <main id="main" class="mfcp-container mfcp-page">
    <Profile
      :person="profile?.person ?? null"
      :leaderboard-count="profile?.leaderboardCount ?? null"
      :rules="profile?.rules ?? null"
    />
  </main>
</template>

<script setup lang="ts">
/*
Registered profile page shell: fetches /api/profile/<login> by login name and hands the data to Profile.
Usage example (rendered automatically by the router):
  /zevorn/  →  /api/profile/zevorn
*/
import type {Participant, Rules} from '~~/shared/types';
import Profile from '~/components/profile/Profile.vue';

interface ProfilePayload {
  person: Participant;             // registered participant profile
  leaderboardCount: number;        // leaderboard size
  rules: Rules;                    // yearly rules
}

const route = useRoute();
const rawLogin = String((route.params as Record<string, string>).login ?? '');
const login = rawLogin.toLowerCase();
if (rawLogin !== login) await navigateTo(`/${encodeURIComponent(login)}/`, {replace: true, redirectCode: 301});
const {data: profile} = await useAsyncData(`mfcp-profile-${login}`, () => $fetch<ProfilePayload>(`/api/profile/${encodeURIComponent(login)}`));
if (!profile.value?.person) throw createError({statusCode: 404, statusMessage: 'Profile not found'});
const {t} = useI18n();
usePageBody({page: 'profile'});
usePageSeo({
  title: computed(() => `${login} · ${t('meta.suffix.profile')}`),
  descriptionKey: 'account.profilePageDesc',
  path: `${login}/`,
});
</script>
