<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

-->
<template>
  <!-- hidden comes from Profile: the whole card is hidden whenever a user can be shown -->
  <section class="dossier-signin" id="profile-page-signin" :hidden="hidden">
    <Panel class="dossier-signin__panel">
      <PanelHeader variant="band" :level="2">
        {{ t('account.signIn') }}
        <template #extra>
          <span class="dossier-signin__session">{{ text.session }}</span>
        </template>
      </PanelHeader>
      <div class="dossier-signin__body">
        <p class="dossier-signin__kicker"><span aria-hidden="true">//</span> {{ text.kicker }}</p>
        <h2 class="dossier-signin__title">{{ t('account.modalTitle') }}</h2>
        <p class="dossier-signin__lead">{{ t('account.modalSubtitle') }}</p>

        <!-- The sign-in logic, error mapping and focus all come from the shell form; this page only keeps the four original ids -->
        <AccountSignInForm
          ref="formRef"
          form-id="profile-login-form"
          input-id="profile-username-input"
          error-id="profile-signin-error"
          submit-id="profile-login-submit"
          size="lg"
        />
      </div>
    </Panel>
  </section>
</template>

<script setup lang="ts">
/*
Profile sign-in card: an endfield panel plus the AccountSignInForm shared with the account dialog.
Keeps the four ids profile-login-form / profile-username-input / profile-signin-error / profile-login-submit.
Usage example:
  <ProfileSignIn :hidden="!hasUser" />
*/
import {Panel, PanelHeader} from 'endfield-ui';
import AccountSignInForm from '~/components/account/AccountSignInForm.vue';

const props = defineProps<{hidden: boolean}>();
const {t, locale} = useI18n();
const {profileSignInFocus} = useAccount();
const formRef = ref<{focusInput: () => void | Promise<void>} | null>(null);

// Sign-in card microcopy: describes the local session only; the shell form keeps its own hints.
const text = computed(() => locale.value === 'zh'
  ? {session: '本地会话', kicker: '身份校验'}
  : {session: 'LOCAL SESSION', kicker: 'IDENTITY CHECK'});

// The header sign-in button raises the focus flag once; consume it here and drop it right away so the next visit does not steal focus again.
// The profile page mounts this card too, but hidden; hidden cards leave the flag for the sign-in page that is actually visible after navigation.
const focusForm = async () => {
  if (props.hidden) return;
  await formRef.value?.focusInput();
  profileSignInFocus.value = false;
};

watch(profileSignInFocus, value => {
  if (value && !props.hidden) void focusForm();
});

onMounted(() => {
  if (profileSignInFocus.value && !props.hidden) void focusForm();
});
</script>

<style scoped>
.dossier-signin {
  max-width: 44rem;
}

.dossier-signin__panel {
  overflow: hidden;
}

.dossier-signin__session {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.04em;
}

.dossier-signin__body {
  padding: clamp(1.25rem, 3vw, 2rem);
}

.dossier-signin__kicker {
  margin: 0 0 0.5rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ef-accent-ink);
}

.dossier-signin__kicker span {
  margin-right: 0.35rem;
}

.dossier-signin__title {
  margin: 0;
  font-family: var(--ef-font-display);
  font-size: var(--ef-text-2xl);
  font-weight: 700;
  line-height: 1.15;
}

.dossier-signin__lead {
  max-width: 48ch;
  margin: 0.75rem 0 1.5rem;
  font-size: var(--ef-text-sm);
  line-height: 1.7;
  color: var(--ef-ink-secondary);
}
</style>
