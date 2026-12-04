/*
Page SEO and <body> markers: title, description, canonical, og tags and the page-level data-page.
Each pages/*.vue calls this in setup; detail pages pass computed values, list pages pass titleKey directly.
Usage:
  usePageSeo({titleKey: 'news.title', path: 'news/'})
  usePageBody({page: 'news', className: 'news-page'})
*/
import {computed} from 'vue';
import {siteUrl} from '~/utils/content';

// Accept plain values or computed refs; read() unwraps the current value
type MaybeRef<T> = T | {value: T};

/** Writes the title, description, canonical and social share tags; call once per page. */
export function usePageSeo(options: {
  title?: MaybeRef<string>;
  titleKey?: string;
  description?: MaybeRef<string>;
  descriptionKey?: string;
  path?: string;
  type?: 'website' | 'article';
  image?: MaybeRef<string | undefined>;
  publishedTime?: MaybeRef<string | undefined>;
}) {
  const {t, locale} = useI18n();
  // Detail-page titles come from data as computed refs; plain strings are supported too
  const read = (value: any) => value && typeof value === 'object' && 'value' in value ? value.value : value;
  const resolvedTitle = computed(() => read(options.title) ?? (options.titleKey ? t(options.titleKey) : ''));
  const resolvedDescription = computed(() => read(options.description) ?? (options.descriptionKey ? t(options.descriptionKey) : ''));
  const canonical = computed(() => new URL(options.path ?? '', siteUrl).href);   // relative paths always resolve against the site root

  // useHead takes a function, so tags regenerate when the locale or title changes
  useHead(() => ({
    title: resolvedTitle.value,
    htmlAttrs: {lang: locale.value === 'zh' ? 'zh-CN' : 'en'},
    meta: [
      {name: 'description', content: resolvedDescription.value},
      {property: 'og:title', content: resolvedTitle.value},
      {property: 'og:description', content: resolvedDescription.value},
      {property: 'og:type', content: options.type ?? 'website'},
      {property: 'og:url', content: canonical.value},
      ...(read(options.image) ? [{property: 'og:image', content: read(options.image)}] : []),
      ...(read(options.publishedTime) ? [{property: 'article:published_time', content: read(options.publishedTime)}] : []),
    ],
    link: [{rel: 'canonical', href: canonical.value}],
  }));
}

/** Page-level <body> markers: id="top" for the back-to-top link, data-page for styles and tests. */
export function usePageBody(options: {page: string; className?: string}) {
  useHead({
    bodyAttrs: {
      id: 'top',
      ...(options.className ? {class: options.className} : {}),
      'data-page': options.page,
    },
  });
}

/** Marks html[data-enhanced] only after client mount; CSS uses it to decide whether js-only controls appear. */
export function useEnhanced() {
  onMounted(() => {
    document.documentElement.dataset.enhanced = 'true';   // without JS the controls stay hidden instead of doing nothing
  });
}
