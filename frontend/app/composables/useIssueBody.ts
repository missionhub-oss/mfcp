// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Body of a task or group in the reader's language, including pre-split themed briefing sections.
Issues without an English version fall back to the original Chinese body.
Usage:
  const {html, sections, lang} = useIssueBody(() => props.activeTask);
*/
import {computed} from 'vue';
import type {BriefSection} from '~~/shared/types';

type IssueBodySource = {
  bodyHtml: string;
  bodyHtmlEn?: string | null;
  bodySections?: BriefSection[];
  bodySectionsEn?: BriefSection[] | null;
} | null;

export function useIssueBody(issue: () => IssueBodySource) {
  const {locale} = useI18n();
  const useEnglish = computed(() => Boolean(locale.value === 'en' && issue()?.bodyHtmlEn));
  const html = computed(() => (useEnglish.value ? issue()?.bodyHtmlEn : issue()?.bodyHtml) ?? '');
  const sections = computed<BriefSection[]>(() => {
    const current = issue();
    if (!current) return [];
    const prebuilt = useEnglish.value ? current.bodySectionsEn : current.bodySections;
    if (prebuilt?.length) return prebuilt;
    const raw = html.value.trim();
    return raw ? [{kind: 'general', html: raw}] : [];
  });
  return {
    html,
    sections,
    lang: computed(() => useEnglish.value ? 'en' : 'zh-CN'),
  };
}
