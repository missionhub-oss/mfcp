<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Header account button: opens the account Dialog when signed out; when signed in it shows the avatar, @login and level Tag and goes to the profile.
Usage:
  <AccountTrigger />
On the /profile/ landing page while signed out it only asks the page sign-in card to focus, without opening the dialog again.
-->
<template>
  <Button
    :id="triggerId"
    class="account-entry"
    :class="{'is-signed-in': isSignedIn}"
    :variant="isSignedIn ? 'control' : 'action'"
    size="md"
    :aria-current="isProfilePage ? 'page' : undefined"
    :aria-label="isSignedIn ? t('account.profileAria') : t('account.signInAria')"
    :aria-haspopup="!isSignedIn && !isProfileLanding ? 'dialog' : undefined"
    @click="handleClick"
  >
    <template v-if="isSignedIn">
      <Avatar
        :src="session?.githubUser?.avatar_url"
        :name="session?.githubUser?.login ?? 'GitHub'"
        size="sm"
        alt=""
      />
      <span class="account-entry__login">@{{ session?.githubUser?.login }}</span>
      <Tag v-if="session?.mfcpProfile" variant="accent" size="sm" numeric>
        L{{ session.mfcpProfile.level }}
      </Tag>
      <Tag v-else variant="muted" size="sm">NEW</Tag>
    </template>
    <template v-else>
      <Lock :size="14" aria-hidden="true" />
      <span>{{ t('account.signIn') }}</span>
    </template>
  </Button>
</template>

<script setup lang="ts">
/*
 * Sign-in state is read only from useAccount's session; the click target follows the old logic:
 * signed in goes to the profile page (or back to the top when already there); signed out focuses the sign-in card on /profile/ and opens the Dialog elsewhere.
 */
import {Avatar, Button, Lock, Tag} from 'endfield-ui';
import {profileUrl} from '~/utils/github';

const {t} = useI18n();
const {session, isSignedIn, openDialog, requestProfileSignInFocus} = useAccount();
const route = useRoute();
const props = withDefaults(defineProps<{triggerId?: string}>(), {triggerId: 'account-trigger'});

// Only the /profile/ sign-in landing counts as the "current section"; a personal profile page and a 404 can both match a single-segment path, so shape alone is not enough
const isProfilePage = computed(() => route.path.replace(/\/+$/, '') === '/profile');
const isProfileLanding = isProfilePage;

const handleClick = async () => {
  if (isSignedIn.value) {
    const login = session.value?.login;
    if (!login) return;
    const target = profileUrl(login, Boolean(session.value?.mfcpProfile));
    if (route.fullPath.split('#')[0] === target) {
      window.scrollTo({top: 0, behavior: 'smooth'});
      return;
    }
    await navigateTo(target);
    return;
  }
  if (isProfileLanding.value) {
    requestProfileSignInFocus();   // already above the sign-in card, so do not stack a dialog on top
    return;
  }
  openDialog();
};
</script>

<style scoped lang="scss">
/* Flat, shadow-free topbar account button aligned with the segmented switches */
.account-entry,
.account-entry:hover,
.account-entry:active {
  box-shadow: none;
}

.account-entry.is-signed-in {
  border: 1px solid var(--ef-line-strong);
  border-radius: 2px;
  background: var(--ef-surface);
  color: var(--ef-ink);
  box-shadow: none;
}

.account-entry.is-signed-in:hover {
  border-color: var(--ef-action);
  background: var(--ef-surface-muted);
  box-shadow: none;
}

/* Only the signed-in label is narrowed; the avatar and level Tag survive down to 390px */
.account-entry__login {
  max-width: 8rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* /profile/ sign-in landing: the account button is the current section, so add a signal ring visible on both light and dark surfaces */
.account-entry[aria-current="page"] {
  box-shadow: inset 0 0 0 2px var(--ef-action);
}

@media (max-width: 430px) {
  .account-entry__login {
    display: none;
  }
}
</style>
