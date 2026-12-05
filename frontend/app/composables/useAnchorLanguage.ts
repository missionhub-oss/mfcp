// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Bilingual article anchors: a link to #en-section-* switches to English, #section-* switches back to Chinese, then scrolls to the heading.
Usage:
  useAnchorLanguage(() => Boolean(post.en))
*/
export function useAnchorLanguage(hasEnglish: () => boolean) {
  const {setLocale} = useI18n();
  const route = useRoute();

  const apply = async () => {
    if (!import.meta.client) return;
    const hash = location.hash;
    if (!hash) return;
    if (hash.startsWith('#en-section-') && hasEnglish()) setLocale('en');
    else if (hash.startsWith('#section-')) setLocale('zh');
    await nextTick();
    document.getElementById(hash.slice(1))?.scrollIntoView({block: 'start'});
  };

  watch(() => route.hash, apply, {flush: 'post'});   // in-site jumps to another article's anchor must switch locale too
  onMounted(() => {
    window.addEventListener('hashchange', apply);
  });
  onNuxtReady(() => {
    apply();   // wait until the app has initialized the default locale, then switch from the anchor
  });
  onBeforeUnmount(() => window.removeEventListener('hashchange', apply));
}
