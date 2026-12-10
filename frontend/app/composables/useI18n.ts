/*
Chinese/English switching and copy lookup: site-wide locale state, t() lookups and date formatting all live here.
The locale sits in useState; app.vue's initLocale restores it from localStorage on first paint.
Usage:
  const {t, localized, formatDate} = useI18n()
  t('nav.home')                       // "Home" in the current locale
  localized(article.localizedTitle)   // pick the current language from {zh, en}
*/
import {computed} from 'vue';
import {copy} from '~/utils/content';
import type {Localized} from '~~/shared/types';

export type Locale = 'zh' | 'en';

// There is only one locale state site-wide; the two useState keys let SSR and the client share it
const locale = () => useState<Locale>('mfcp-locale', () => 'zh');   // first paint is always Chinese, switched after hydration
const initialized = () => useState<boolean>('mfcp-locale-initialized', () => false);   // guards against initializing from localStorage twice

export function useI18n() {
  const current = locale();
  const ready = initialized();

  // Lookup: a missing key in the copy table returns the key itself, so gaps show up on the page right away
  const t = (key: string): string => copy[key]?.[current.value] ?? key;
  // Read a bilingual field from data; strings pass through, objects fall back from the current locale to Chinese, then English
  const localized = (value: Localized | string | null | undefined): string => {
    if (typeof value === 'string') return value;
    return value?.[current.value] ?? value?.zh ?? value?.en ?? '';
  };
  // News/job dates are day-granular: pin UTC so a different build-machine or user time zone cannot shift the day
  const formatDate = (value: string | null | undefined, options: Intl.DateTimeFormatOptions = {year: 'numeric', month: 'short', day: 'numeric'}) => {
    if (!value) return '';
    try {
      return new Intl.DateTimeFormat(current.value === 'zh' ? 'zh-CN' : 'en', {...options, timeZone: 'UTC'}).format(new Date(value));
    } catch {
      return value;   // show an invalid date as-is instead of crashing the page
    }
  };
  // Join time includes hours, minutes and seconds, shown in Beijing time; activity records use Asia/Shanghai
  const formatJoined = (value: string | null | undefined) => {
    if (!value) return '';
    try {
      return new Intl.DateTimeFormat(current.value === 'zh' ? 'zh-CN' : 'en', {
        year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit',
        hourCycle: 'h23', timeZone: 'Asia/Shanghai',
      }).format(new Date(value));
    } catch {
      return value;
    }
  };
  // Switch locale: sync html lang (CSS and table-of-contents highlighting rely on it) and remember the choice
  const setLocale = (next: Locale) => {
    current.value = next === 'en' ? 'en' : 'zh';
    if (import.meta.client) {
      document.documentElement.lang = current.value === 'zh' ? 'zh-CN' : 'en';
      try {
        localStorage.setItem('mfcp.language', current.value);
      } catch {}   // private mode throws on write; ignore it, the choice still applies for this session
    }
  };
  const toggleLocale = () => setLocale(current.value === 'en' ? 'zh' : 'en');
  // Runs once in the client only: read the last choice, default to Chinese; SSR keeps the Chinese first paint
  const initLocale = () => {
    if (ready.value || !import.meta.client) return;
    let next: Locale = 'zh';
    try {
      next = localStorage.getItem('mfcp.language') === 'en' ? 'en' : 'zh';
    } catch {}
    ready.value = true;
    setLocale(next);
  };

  return {
    locale: computed(() => current.value),
    t,
    localized,
    formatDate,
    formatJoined,
    setLocale,
    toggleLocale,
    initLocale,
  };
}
