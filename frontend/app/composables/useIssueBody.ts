// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Body of a task or group in the reader's language. Issues without an English version show the original text.
Usage:
  const {html, lang} = useIssueBody(() => props.activeTask);
*/
import {computed} from 'vue';

export function useIssueBody(issue: () => {bodyHtml: string; bodyHtmlEn?: string | null} | null) {
  const {locale} = useI18n();
  const english = computed(() => locale.value === 'en' ? issue()?.bodyHtmlEn ?? null : null);
  return {
    html: computed(() => english.value ?? issue()?.bodyHtml ?? ''),
    lang: computed(() => english.value ? 'en' : 'zh-CN'),
  };
}
