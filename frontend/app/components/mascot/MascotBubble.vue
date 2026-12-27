<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Speech bubble above MissionHub-chan: a random short tip for the current page, shown for a few seconds.
It speaks shortly after a page opens and then now and then; tapping her shows the next tip at once.
The bubble never takes pointer events, so it cannot block the content below it.
Usage:
  <MascotBubble v-if="anchor" :anchor="anchor" @speak="pet?.trigger('wave')" />
-->
<template>
  <Teleport to="body">
    <div class="mascot-bubble-layer" role="status" :aria-live="requested ? 'polite' : 'off'">
      <Transition name="mascot-bubble">
        <div
          v-if="tip"
          ref="bubble"
          class="mascot-bubble"
          :class="{'mascot-bubble--interactive': Boolean(tip.link)}"
          @mouseenter="pauseHide"
          @mouseleave="resumeHide"
          @focusin="pauseHide"
          @focusout="resumeHide"
        >
          <p class="mascot-bubble__text">{{ localized(tip) }}</p>
          <NuxtLink
            v-if="tip.link"
            class="mascot-bubble__link"
            :to="tip.link.to"
            @click="hide"
          >{{ localized(tip.link.label) }} →</NuxtLink>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import {tipsFor, type MascotTip} from './mascot-tips';

const props = withDefaults(defineProps<{
  /** The mascot's element; the bubble follows it and listens for taps on it. */
  anchor: HTMLElement | null;
  /** Speak without being tapped. */
  auto?: boolean;
}>(), {auto: true});

const emit = defineEmits<{speak: []}>();

const FIRST_DELAY = 2500;
const RETRY_DELAY = 15_000;
const EDGE = 12;        // distance kept from the window's sides
const HEADER = 72;      // height kept free for the site header
const TAIL_EDGE = 18;   // keeps the tail away from the rounded corners

const {localized} = useI18n();
const route = useRoute();
const bubble = ref<HTMLElement | null>(null);
const tip = shallowRef<MascotTip | null>(null);
const requested = ref(false);

let queue: MascotTip[] = [];
let lastTip: MascotTip | null = null;
let speakTimer = 0;
let hideTimer = 0;
let frame = 0;

function shuffled(list: MascotTip[]) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** Every tip of the page comes up once before any repeats; a round always opens with one about the page itself. */
function nextTip() {
  if (!queue.length) {
    const {tips, common} = tipsFor(route.path);
    const [first, ...rest] = shuffled(tips.filter(item => item !== lastTip));
    queue = first ? [first, ...shuffled([...rest, ...common])] : [];
  }
  lastTip = queue.shift() ?? null;
  return lastTip;
}

function anchorVisible() {
  const rect = props.anchor?.getBoundingClientRect();
  return Boolean(rect && rect.height && rect.bottom > HEADER && rect.top < window.innerHeight);
}

/** Keeps the bubble above her head while she walks, jumps or is dragged, and inside the window. */
function follow() {
  frame = requestAnimationFrame(follow);
  const element = bubble.value;
  if (!element || !props.anchor) return;
  if (!anchorVisible()) {
    hide();
    return;
  }
  const rect = props.anchor.getBoundingClientRect();
  const width = element.offsetWidth;
  const center = rect.left + rect.width / 2;
  const left = Math.max(EDGE, Math.min(center - width / 2, document.documentElement.clientWidth - width - EDGE));
  const top = Math.max(HEADER, rect.top - element.offsetHeight - 4);
  element.style.translate = `${left.toFixed(1)}px ${top.toFixed(1)}px`;
  element.style.setProperty('--tail', `${Math.max(TAIL_EDGE, Math.min(center - left, width - TAIL_EDGE)).toFixed(1)}px`);
}

function hide() {
  window.clearTimeout(hideTimer);
  cancelAnimationFrame(frame);
  tip.value = null;
}

function pauseHide() {
  window.clearTimeout(hideTimer);
}

function resumeHide() {
  if (!tip.value) return;
  window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(hide, 3000);
}

function schedule(delay: number) {
  window.clearTimeout(speakTimer);
  if (props.auto) speakTimer = window.setTimeout(speakUnasked, delay);
}

async function speak(byTap: boolean) {
  const next = nextTip();
  if (!next) return;
  hide();
  requested.value = byTap;
  await nextTick();
  tip.value = next;
  await nextTick();
  follow();
  const baseDuration = next.link ? 5500 : 3500;
  hideTimer = window.setTimeout(hide, Math.min(10_500, baseDuration + localized(next).length * 90));
  schedule(40_000 + Math.random() * 30_000);
  if (!byTap) emit('speak');
}

/** Stays quiet while the visitor is in another tab, typing, or reading a dialog. */
function speakUnasked() {
  const busy = document.hidden || !anchorVisible()
    || document.activeElement?.matches('input, textarea, select, [contenteditable="true"]')
    || document.querySelector('[role="dialog"], [role="alertdialog"]');
  if (busy) schedule(RETRY_DELAY);
  else void speak(false);
}

// --- Taps: a drag also ends in a click, and the mascot handles Enter / Space itself, so both need their own check ---

let pressX = 0;
let pressY = 0;

function onPress(event: PointerEvent) {
  pressX = event.clientX;
  pressY = event.clientY;
}

function onClick(event: MouseEvent) {
  if (event.detail && Math.hypot(event.clientX - pressX, event.clientY - pressY) > 6) return;
  void speak(true);
}

function onKeydown(event: KeyboardEvent) {
  if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) void speak(true);
}

onMounted(() => {
  const {anchor} = props;
  anchor?.addEventListener('pointerdown', onPress);
  anchor?.addEventListener('click', onClick);
  anchor?.addEventListener('keydown', onKeydown);
  schedule(FIRST_DELAY);
});

watch(() => route.path, () => {
  hide();
  queue = [];
  schedule(FIRST_DELAY);
});

onBeforeUnmount(() => {
  hide();
  window.clearTimeout(speakTimer);
  const {anchor} = props;
  anchor?.removeEventListener('pointerdown', onPress);
  anchor?.removeEventListener('click', onClick);
  anchor?.removeEventListener('keydown', onKeydown);
});
</script>

<style scoped lang="scss">
.mascot-bubble-layer {
  position: fixed;
  z-index: 61;   /* one above the mascot, below the site header and dialogs */
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.mascot-bubble {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  width: max-content;
  max-width: min(17.5rem, calc(100vw - 1.5rem));
  margin: 0;
  padding: 0.55rem 0.75rem;
  border: 1px solid var(--ef-line-strong);
  border-left: 3px solid var(--ef-action);
  background: var(--ef-surface-raised);
  color: var(--ef-ink);
  font-size: var(--ef-text-sm);
  line-height: 1.5;
  text-wrap: pretty;
  transform-origin: var(--tail, 50%) calc(100% + 8px);
}

.mascot-bubble--interactive {
  pointer-events: auto;
}

.mascot-bubble__text {
  margin: 0;
}

.mascot-bubble__link {
  align-self: flex-start;
  font-size: var(--ef-text-xs);
  font-weight: 700;
  color: var(--ef-accent-ink);
  text-decoration: underline;
  text-underline-offset: 0.2em;

  &:hover {
    opacity: 0.85;
  }

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: 2px;
  }
}

/* Tail: a rotated square whose two outer edges continue the bubble's border */
.mascot-bubble::after {
  position: absolute;
  bottom: -6px;
  left: calc(var(--tail, 50%) - 8px);
  width: 10px;
  height: 10px;
  border: solid var(--ef-line-strong);
  border-width: 0 1px 1px 0;
  background: var(--ef-surface-raised);
  content: '';
  transform: rotate(45deg);
}

.mascot-bubble-enter-active,
.mascot-bubble-leave-active {
  transition:
    opacity var(--ef-duration-fast) var(--ef-ease-standard),
    scale var(--ef-duration-fast) var(--ef-ease-standard);
}

.mascot-bubble-enter-from,
.mascot-bubble-leave-to {
  opacity: 0;
  scale: 0.92;
}

@media (prefers-reduced-motion: reduce) {
  .mascot-bubble-enter-active,
  .mascot-bubble-leave-active {
    transition: none;
  }
}
</style>
