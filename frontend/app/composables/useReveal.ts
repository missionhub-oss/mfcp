// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Scroll reveal: add a reveal class to elements matching selector inside root, then play a single fade-in when they enter the viewport.
Called from each home section in setup; root must be a template ref, and selector only applies inside this component.
Usage:
  const root = ref<HTMLElement | null>(null)
  useReveal(root, '.project-card')
*/
import type {Ref} from 'vue';

/** Observe target elements inside root; registers no animation when the user asks for reduced motion. */
export function useReveal(root: Ref<HTMLElement | null>, selector: string) {
  let observer: IntersectionObserver | null = null;

  onMounted(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;   // respect the system preference and show everything immediately
    const targets = root.value?.querySelectorAll(selector);
    if (!targets?.length) return;
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');   // show once it enters the viewport
        observer?.unobserve(entry.target);           // play once, no flicker when scrolling back
      }
    }, {threshold: 0.08});   // fire at 8% visible: tall cards need not wait for half the screen
    for (const target of targets) {
      target.classList.add('reveal');   // hide first so nothing flashes before observation starts
      observer.observe(target);
    }
  });

  onBeforeUnmount(() => {
    observer?.disconnect();   // stop observing on route change so stale nodes are not called back
  });
}
