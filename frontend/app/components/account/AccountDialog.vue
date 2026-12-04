<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Account dialog: controlled by useAccount().dialogOpen; inside it live only AccountSignInForm and the participant suggestions.
Usage:
  <AccountDialog />
Closing, opening and post-sign-in cleanup are all driven by useAccount state; id="account-dialog" stays on the dialog panel.
-->
<template>
  <Dialog
    id="account-dialog"
    :open="dialogOpen"
    :title="t('account.modalTitle')"
    :description="t('account.modalSubtitle')"
    :close-label="t('account.close')"
    size="sm"
    ornament
    @update:open="onOpenChange"
  >
    <AccountSignInForm
      ref="signInFormRef"
      form-id="account-login-form"
      input-id="github-username-input"
      error-id="account-login-error"
      submit-id="account-login-submit"
      show-empty-error
    />
  </Dialog>

  <!-- The datalist must stay in the DOM: dialog content is not rendered while closed, and the profile page's list= would point at an empty node -->
  <datalist id="mfcp-participant-list">
    <option v-for="person in participants" :key="person.login" :value="person.login" />
  </datalist>
</template>

<script setup lang="ts">
/*
 * Dialog handles the overlay, Esc and the focus trap itself; this component does three things:
 * hand the current account name to the form on open, load the suggestion list, and write the close event back to useAccount.
 * The suggestions come from useAccount's profileIndex cache, and the datalist lives outside the dialog.
 */
import {Dialog} from 'endfield-ui';
import AccountSignInForm from '~/components/account/AccountSignInForm.vue';

const {t} = useI18n();
const {session, dialogOpen, closeDialog, loadProfileIndex, profileIndex} = useAccount();
const signInFormRef = ref<{prepare: (value: string) => void | Promise<void>} | null>(null);
const participants = computed<Array<{login: string}>>(() => profileIndex.value?.participants ?? []);

// Fetch the list once; useAccount caches the result in site-wide state, and a failure does not block manual input
const loadParticipants = async () => {
  try {
    await loadProfileIndex();
  } catch {}
};

// Every open returns to the current account name and focuses the input; the preparation logic lives in the form component
const prepareForm = async () => {
  await nextTick();
  await signInFormRef.value?.prepare(session.value?.login ?? '');
};

watch(dialogOpen, async open => {
  if (!import.meta.client || !open) return;
  await Promise.all([prepareForm(), loadParticipants()]);
});

onMounted(() => {
  void loadParticipants();   // give the profile page's sign-in card the same suggestions
  if (dialogOpen.value) void prepareForm();
});

// Close paths (Esc, overlay, top-right button) all go back to useAccount's single source of truth
const onOpenChange = (open: boolean) => {
  if (!open) closeDialog();
};
</script>


