<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

GitHub username sign-in form: the profile sign-in card and the account dialog share one input, error, loading and submit flow.
Usage:
  <AccountSignInForm form-id="account-login-form" input-id="github-username-input"
    error-id="account-login-error" submit-id="account-login-submit" show-empty-error />
The parent hands over focus through a ref by calling prepare('zevorn') or focusInput().
-->
<template>
  <form :id="formId" class="account-form" novalidate @submit.prevent="submit">
    <Field
      :label="t('account.usernameLabel')"
      :help="t('account.usernameHelp')"
      :control-id="inputId"
    >
      <div ref="inputShell" class="account-form__input">
        <!-- endfield Input reads invalid only once at setup; rebuild the control on error-state changes, keeping the value via v-model -->
        <Input variant="outline"
          :key="error ? 'invalid' : 'valid'"
          v-model="username"
          :input-id="inputId"
          type="text"
          :size="size"
          list="mfcp-participant-list"
          autocomplete="username"
          autocapitalize="none"
          spellcheck="false"
          :placeholder="t('account.usernamePlaceholder')"
          :invalid="Boolean(error)"
          :aria-describedby="error ? errorId : undefined"
          :aria-invalid="Boolean(error)"
        />
      </div>
    </Field>

    <!-- The dialog keeps a stable error node; the profile page inserts one only when there is an error -->
    <div
      v-if="showEmptyError || error"
      :id="errorId"
      class="account-form__error"
      :hidden="showEmptyError && !error"
    >
      <Alert v-if="error" tone="danger">{{ error }}</Alert>
    </div>

    <Button
      :id="submitId"
      type="submit"
      variant="action"
      :size="size"
      :loading="loading"
      :loading-text="t('account.verifying')"
      block
    >
      {{ t('account.submit') }}
    </Button>
  </form>
</template>

<script setup lang="ts">
/*
 * Both entries get their ids and error copy from props; state keeps only the input value, the error and the loading flag.
 * Focus reaches the inner <input> through the outer container, without relying on Input exposing its DOM.
 */
import {Alert, Button, Field, Input} from 'endfield-ui';
import {signInErrorKey} from '~/composables/useAccount';

const props = withDefaults(defineProps<{
  formId: string;                 // the two entries use different form ids to keep their original DOM
  inputId: string;                // input id, one for the profile page and one for the dialog
  errorId: string;                // error section id
  submitId: string;               // submit button id
  startValue?: string;            // static previews can prefill; the dialog overrides it via ref.prepare()
  showEmptyError?: boolean;       // the dialog keeps a hidden error node; the profile page inserts one only on error
  size?: 'md' | 'lg';             // the profile sign-in card keeps the legacy site's large controls
}>(), {
  startValue: '',
  showEmptyError: false,
  size: 'md',
});

const {t} = useI18n();
const {signIn} = useAccount();
const inputShell = ref<HTMLElement | null>(null);
const username = ref(props.startValue);
const error = ref('');
const loading = ref(false);

watch(() => props.startValue, value => {
  if (!loading.value) username.value = value;   // every dialog open returns to the current account name
});

const inputElement = () => inputShell.value?.querySelector('input') ?? null;

// Focus only puts the caret back in the input; neither error handling nor the profile entry selects the text
const focusInput = async () => {
  await nextTick();
  inputElement()?.focus();
};

// Called when the dialog opens: bring in the account name, clear the last error, then focus and select all so the username is easy to edit
const prepare = async (value: string) => {
  username.value = value;
  error.value = '';
  await focusInput();
  inputElement()?.select();
};

defineExpose({prepare, focusInput});

const submit = async () => {
  if (loading.value) return;
  error.value = '';
  loading.value = true;
  try {
    await signIn(username.value);                   // useAccount handles validation, caching and navigation
  } catch (failure) {
    error.value = t(signInErrorKey(failure));       // error-code to copy mapping lives only in useAccount
    await nextTick();
    await nextTick();                               // Input's invalid state remounts the control, so wait for the new node
    await focusInput();                             // give focus back to the input on error, without selecting
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped lang="scss">
.account-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.account-form__input {
  width: 100%;
}

.account-form__error {
  min-width: 0;
}
</style>
