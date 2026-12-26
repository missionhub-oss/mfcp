// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Current program year (Beijing time). The prerendered page uses the build time; the browser switches to its own date once
mounted, so the site moves on to the next year without a rebuild.
Usage:
  const year = useProgramYear(() => site.value?.meta.builtAt)
*/
import {programYearAt} from '@mfcp/shared/time.mjs';

export function useProgramYear(builtAt: () => string | undefined) {
  const today = ref<number | null>(null);
  onMounted(() => {
    today.value = programYearAt(Date.now());
  });
  return computed(() => {
    if (today.value !== null) return today.value;
    const time = builtAt();
    return time ? programYearAt(time) : null;
  });
}
