<!--
Official open-source project & partner logo renderer.
Directly displays official project logos from /assets/projects/ (Zephyr, Linux Tux, Yocto, QEMU, Humanize)
and /assets/partners/ (HUST OpenAtom, SpacemiT, Radxa) without inventing custom logos.
Usage:
  <TaskEmblem project="zephyr" :size="28" />
  <TaskEmblem partner="hust" :size="20" />
-->
<template>
  <img
    v-if="logoSrc"
    class="task-emblem"
    :class="{'task-emblem--round': isRounded}"
    :src="logoSrc"
    :width="size"
    :height="size"
    alt=""
    decoding="async"
  >
  <span v-else class="task-emblem-fallback" :style="{width: `${size}px`, height: `${size}px`}">
    {{ fallbackLetter }}
  </span>
</template>

<script setup lang="ts">
import {computed} from 'vue';

const props = withDefaults(defineProps<{
  project?: string;
  partner?: string;
  size?: number;
  /** Keep dark monochrome logo legible on dark surfaces (e.g. Humanize on dark tabs). */
  onDarkSurface?: boolean;
}>(), {
  project: '',
  partner: '',
  size: 26,
  onDarkSurface: false,
});

const baseURL = useRuntimeConfig().app.baseURL;

const PROJECT_LOGOS: Record<string, string> = {
  zephyr: 'assets/projects/zephyr.png',
  linux: 'assets/projects/linux.svg',
  yocto: 'assets/projects/yocto.png',
  qemu: 'assets/projects/qemu.png',
  humanize: 'assets/projects/humanize.svg',
};

const PARTNER_LOGOS: Record<string, string> = {
  hust: 'assets/partners/hust-openatom.png',
  spacemit: 'assets/partners/spacemit.svg',
  radxa: 'assets/partners/radxa.svg',
  'qemu-camp': 'assets/partners/qemu-camp.png',
};

const logoSrc = computed<string | null>(() => {
  const partnerKey = props.partner.trim().toLowerCase();
  if (partnerKey && PARTNER_LOGOS[partnerKey]) return `${baseURL}${PARTNER_LOGOS[partnerKey]}`;
  const projKey = props.project.trim().toLowerCase();
  if (projKey === 'humanize' && props.onDarkSurface) return `${baseURL}assets/partners/humanfia.svg`;
  if (projKey && PROJECT_LOGOS[projKey]) return `${baseURL}${PROJECT_LOGOS[projKey]}`;
  return null;
});

const isRounded = computed(() => props.project.trim().toLowerCase() === 'yocto');
const invertOnDark = computed(() => false);

const fallbackLetter = computed(() => {
  const key = props.project || props.partner || 'M';
  return key.slice(0, 1).toUpperCase();
});
</script>

<style scoped lang="scss">
.task-emblem {
  display: block;
  flex-shrink: 0;
  object-fit: contain;
}

.task-emblem--round {
  border-radius: 3px;
}

.task-emblem-fallback {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border: 1px solid var(--ef-line-strong);
  font-family: var(--ef-font-tech);
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--ef-ink-secondary);
}
</style>
