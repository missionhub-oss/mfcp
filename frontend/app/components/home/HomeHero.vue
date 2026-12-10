<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Home hero: tagline and two entry points on the left, kinetic staggered MFCP forge artwork on the right.
Rendered by pages/index.vue; the community link comes from /api/meta.
Usage: <HomeHero />
-->
<template>
  <section class="home-hero" aria-labelledby="hero-title">
    <div class="home-hero__backdrop" aria-hidden="true">
      <div class="home-hero__planes"></div>
      <Texture variant="contour" class="home-hero__contour" />
      <Hatch class="home-hero__hatch-corner home-hero__hatch-corner--tl" />
      <Hatch class="home-hero__hatch-corner home-hero__hatch-corner--br" />
      <svg
        class="home-hero__blueprint"
        viewBox="0 0 1440 810"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="ef-hero-slash" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0" />
            <stop offset="35%" stop-color="currentColor" stop-opacity="0.16" />
            <stop offset="70%" stop-color="currentColor" stop-opacity="0.16" />
            <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
          </linearGradient>
          <linearGradient id="ef-hero-accent-line" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="var(--ef-action)" stop-opacity="0" />
            <stop offset="45%" stop-color="var(--ef-action)" stop-opacity="0.48" />
            <stop offset="100%" stop-color="var(--ef-action)" stop-opacity="0" />
          </linearGradient>
          <linearGradient id="ef-hero-facet-left" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0.045" />
            <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
          </linearGradient>
          <linearGradient id="ef-hero-facet-right" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0.055" />
            <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
          </linearGradient>
        </defs>

        <!-- Chamfered Endfield structural armor planes -->
        <polygon points="0,0 520,0 380,220 0,220" fill="url(#ef-hero-facet-left)" />
        <polygon points="1020,0 1440,0 1440,340 1180,340" fill="url(#ef-hero-facet-right)" />
        <polygon points="0,635 280,635 390,810 0,810" fill="url(#ef-hero-facet-left)" />

        <!-- Precision diagonal construction vectors echoing MFCP -15deg momentum -->
        <line x1="-60" y1="680" x2="1520" y2="255" stroke="url(#ef-hero-slash)" stroke-width="1" />
        <line x1="160" y1="840" x2="1480" y2="486" stroke="url(#ef-hero-slash)" stroke-width="1" />
        <line x1="-40" y1="220" x2="540" y2="220" stroke="url(#ef-hero-slash)" stroke-width="1" />
        <line x1="380" y1="220" x2="520" y2="0" stroke="currentColor" stroke-opacity="0.11" stroke-width="1" />
        <line x1="1020" y1="0" x2="1180" y2="340" stroke="currentColor" stroke-opacity="0.09" stroke-width="1" />
        <line x1="1180" y1="340" x2="1440" y2="340" stroke="currentColor" stroke-opacity="0.09" stroke-width="1" />

        <!-- Sweeping planetary survey arcs & calibration ticks -->
        <circle
          cx="1040"
          cy="410"
          r="470"
          stroke="currentColor"
          stroke-opacity="0.075"
          stroke-width="1"
          stroke-dasharray="4 10"
        />
        <circle
          cx="1040"
          cy="410"
          r="590"
          stroke="currentColor"
          stroke-opacity="0.055"
          stroke-width="1"
        />
        <path
          d="M 555 245 A 515 515 0 0 1 825 112"
          stroke="var(--ef-action)"
          stroke-opacity="0.34"
          stroke-width="1.5"
        />
        <path
          d="M 1295 700 A 515 515 0 0 1 920 804"
          stroke="currentColor"
          stroke-opacity="0.14"
          stroke-width="1.5"
        />

        <!-- Signal vermilion accent vector -->
        <line x1="68" y1="635" x2="364" y2="635" stroke="url(#ef-hero-accent-line)" stroke-width="1.5" />
        <rect x="68" y="632" width="22" height="4" fill="var(--ef-action)" fill-opacity="0.85" />
        <rect x="96" y="632" width="6" height="4" fill="var(--ef-action)" fill-opacity="0.45" />

        <!-- Chamfered corner frame brackets -->
        <path d="M 40 76 L 40 40 L 76 40" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5" />
        <path d="M 1400 76 L 1400 40 L 1364 40" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5" />
        <path d="M 40 734 L 40 770 L 76 770" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5" />
        <path d="M 1400 734 L 1400 770 L 1364 770" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5" />

        <!-- Minimal geometric registration crosshairs at structural intersections -->
        <g stroke="currentColor" stroke-opacity="0.24" stroke-width="1">
          <path d="M 380 213 V 227 M 373 220 H 387" />
          <path d="M 1180 333 V 347 M 1173 340 H 1187" />
          <path d="M 280 628 V 642 M 273 635 H 287" />
        </g>
        <g stroke="var(--ef-action)" stroke-opacity="0.72" stroke-width="1.25">
          <path d="M 548 164 V 176 M 542 170 H 554" />
          <path d="M 1344 134 V 146 M 1338 140 H 1350" />
        </g>
      </svg>
      <div class="home-hero__ambient"></div>
      <Hatch class="home-hero__hatch" />
    </div>

    <div class="mfcp-container home-hero__grid">
      <!-- Left column: eyebrow, monumental single-line headline, and two primary entry points -->
      <div class="home-hero__copy">
        <p class="home-hero__eyebrow">
          <span class="home-hero__tick" aria-hidden="true"></span>
          <span>{{ t('hero.eyebrow') }}</span>
        </p>

        <h1 id="hero-title" class="home-hero__title">
          <span class="home-hero__line">{{ t('hero.title1') }}</span>{{ ' ' }}
          <span class="home-hero__line home-hero__line--accent">{{ t('hero.title2') }}</span>
        </h1>

        <ButtonGroup align="start" class="home-hero__actions">
          <Button variant="action" size="lg" href="#join" class="home-hero__btn-primary">
            <span>{{ t('hero.start') }}</span>
            <template #icon-end><ArrowCorner /></template>
          </Button>
          <!-- Task board is an internal route: pass NuxtLink to Button's as to keep client-side navigation -->
          <Button :as="NuxtLink" to="/tasks/" size="lg" class="home-hero__btn-secondary">
            <span>{{ t('hero.tasks') }}</span>
            <template #icon-end><ArrowCorner /></template>
          </Button>
        </ButtonGroup>
      </div>

      <!-- Right column: kinetic staggered MFCP forge art with 3D mouse tilt, breathing glow, and counter-rotating orbits -->
      <div class="home-hero__visual" aria-hidden="true">
        <div
          ref="artRef"
          class="forge-art"
          :class="{'motion-paused': motionPaused}"
        >
          <div class="forge-art__glow forge-art__glow--primary"></div>
          <div class="forge-art__glow forge-art__glow--ember"></div>

          <div class="forge-art__orbits">
            <div class="forge-art__orbit forge-art__orbit--one"></div>
            <div class="forge-art__orbit forge-art__orbit--two"></div>
            <div class="forge-art__orbit forge-art__orbit--three"></div>
          </div>

          <span class="forge-art__axis forge-art__axis--x"></span>
          <span class="forge-art__axis forge-art__axis--y"></span>

          <div class="forge-art__type">
            <div class="forge-art__row forge-art__row--top">
              <span class="forge-art__glyph forge-art__glyph--m">M</span>
              <span class="forge-art__glyph forge-art__glyph--f">
                F<span class="forge-art__dot"></span>
              </span>
            </div>
            <div class="forge-art__row forge-art__row--bottom">
              <span class="forge-art__glyph forge-art__glyph--c">C</span>
              <span class="forge-art__glyph forge-art__glyph--p">P</span>
            </div>
          </div>

          <span class="forge-art__bar"></span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
// --- endfield components: hero buttons and arrow ---
import {NuxtLink} from '#components';
import {ArrowCorner, Button, ButtonGroup, Hatch, Texture} from 'endfield-ui';

// --- Copy ---
const {t} = useI18n();

// --- Kinetic art motion: 3D mouse tilt and automatic pause when off-screen, hidden, or reduced-motion ---
const artRef = ref<HTMLElement | null>(null);
const motionPaused = ref(false);
let cleanupMotion: (() => void) | null = null;

onMounted(() => {
  const art = artRef.value;
  if (!art) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let artVisible = true;
  let pointerFrame: number | null = null;
  let pointerX = 0;
  let pointerY = 0;

  const resetTilt = () => {
    if (pointerFrame !== null) {
      cancelAnimationFrame(pointerFrame);
      pointerFrame = null;
    }
    art.style.removeProperty('--tilt-x');
    art.style.removeProperty('--tilt-y');
  };

  const updateMotion = () => {
    const paused = document.hidden || !artVisible || reducedMotion.matches;
    motionPaused.value = paused;
    if (paused) resetTilt();
  };

  const observer = new IntersectionObserver(([entry]) => {
    artVisible = Boolean(entry?.isIntersecting);
    updateMotion();
  });
  observer.observe(art);

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || reducedMotion.matches || !artVisible) return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (pointerFrame !== null) return;
    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = null;
      const bounds = art.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const x = Math.max(-1, Math.min(1, ((pointerX - bounds.left) / bounds.width) * 2 - 1));
      const y = Math.max(-1, Math.min(1, ((pointerY - bounds.top) / bounds.height) * 2 - 1));
      art.style.setProperty('--tilt-x', `${(-y * 5.5).toFixed(2)}deg`);
      art.style.setProperty('--tilt-y', `${(x * 5.5).toFixed(2)}deg`);
    });
  };

  document.addEventListener('visibilitychange', updateMotion);
  reducedMotion.addEventListener('change', updateMotion);
  art.addEventListener('pointermove', onPointerMove);
  art.addEventListener('pointerleave', resetTilt);
  art.addEventListener('pointercancel', resetTilt);
  updateMotion();

  cleanupMotion = () => {
    resetTilt();
    observer.disconnect();
    document.removeEventListener('visibilitychange', updateMotion);
    reducedMotion.removeEventListener('change', updateMotion);
    art.removeEventListener('pointermove', onPointerMove);
    art.removeEventListener('pointerleave', resetTilt);
    art.removeEventListener('pointercancel', resetTilt);
  };
});

onBeforeUnmount(() => {
  cleanupMotion?.();
  cleanupMotion = null;
});
</script>

<style scoped lang="scss">
/* --- Layout: full 16:9 first-screen hero flush under top bar, optically lifted --- */
.home-hero {
  position: relative;
  display: flex;
  align-items: center;
  min-height: clamp(540px, calc(100svh - 64px), 880px);
  overflow: clip;
  border-bottom: 1px solid var(--ef-line);
  padding-block: clamp(1rem, 2.2svh, 2rem) clamp(3.5rem, 7svh, 5.25rem);
  background: var(--ef-surface);
}

/* --- Endfield industrial backdrop: chamfered planes, contour terrain, drafting arcs & hatch accents --- */
.home-hero__backdrop {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
  color: var(--ef-ink);
}

.home-hero__planes {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(
      118deg,
      color-mix(in srgb, var(--ef-surface-muted) 68%, transparent) 0%,
      color-mix(in srgb, var(--ef-surface-muted) 26%, transparent) 32%,
      transparent 32.15%
    ),
    linear-gradient(
      -26deg,
      color-mix(in srgb, var(--ef-ink) 3.2%, transparent) 0%,
      color-mix(in srgb, var(--ef-ink) 1.4%, transparent) 22%,
      transparent 22.15%
    );
}

.home-hero__contour {
  --contour-color: color-mix(in srgb, var(--ef-ink) 11%, transparent);
  --contour-size: clamp(32rem, 52vw, 56rem);
  --contour-position: 100% 100%;
}

.home-hero__hatch-corner {
  position: absolute;
  --hatch-color: color-mix(in srgb, var(--ef-ink) 6.5%, transparent);
  --hatch-width: 1.5px;
}

.home-hero__hatch-corner--tl {
  top: 0;
  left: 0;
  width: clamp(14rem, 26vw, 24rem);
  height: clamp(6rem, 12vw, 11rem);
  clip-path: polygon(0 0, 100% 0, 72% 100%, 0 100%);
  opacity: 0.72;
}

.home-hero__hatch-corner--br {
  right: 0;
  bottom: 10px;
  width: clamp(12rem, 22vw, 22rem);
  height: clamp(4.5rem, 8vw, 7.5rem);
  clip-path: polygon(28% 0, 100% 0, 100% 100%, 0 100%);
  opacity: 0.65;
}

.home-hero__blueprint {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.home-hero__ambient {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(
      ellipse 46% 56% at 74% 46%,
      color-mix(in srgb, var(--ef-action) 7.5%, transparent),
      transparent 70%
    ),
    linear-gradient(
      to bottom,
      transparent 0%,
      transparent 84%,
      color-mix(in srgb, var(--ef-surface-raised) 56%, transparent) 100%
    );
}

.home-hero__hatch {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 10px;
  border-top: 1px solid color-mix(in srgb, var(--ef-line) 85%, transparent);
  --hatch-color: color-mix(in srgb, var(--ef-ink) 8%, transparent);
}

.home-hero__grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
  gap: clamp(1.5rem, 3.5vw, 3.25rem);
  align-items: center;
}

/* --- Left column copy --- */
.home-hero__copy {
  display: flex;
  min-width: 0;
  container-type: inline-size;
  flex-direction: column;
  align-items: flex-start;
  gap: clamp(1.25rem, 2.4vw, 2rem);
}

.home-hero__copy > * {
  animation: ef-shift-in var(--ef-duration-slow) var(--ef-ease-exit) both;
  --shift-x: calc(var(--ef-motion-shift-lg) * -1);
}

.home-hero__copy > :nth-child(2) { animation-delay: 80ms; }
.home-hero__copy > :nth-child(3) { animation-delay: 160ms; }

.home-hero__eyebrow {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--ef-ink-secondary);
}

.home-hero__tick {
  width: 1.75rem;
  height: 3px;
  flex-shrink: 0;
  background: var(--ef-action);
}

.home-hero__title {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.08em;
  margin: 0;
  font-family: var(--ef-font-display);
  font-size: clamp(2.15rem, 9.1cqi, 4.25rem);
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -0.03em;
  overflow-wrap: anywhere;
}

.home-hero__title:lang(en) {
  font-size: clamp(1.85rem, 7.1cqi, 3.35rem);
}

@media (min-width: 961px) {
  .home-hero__line {
    white-space: nowrap;
  }
}

.home-hero__line--accent {
  color: var(--ef-action);
}

.home-hero__actions {
  margin-top: 0.5rem;
}

.home-hero__btn-primary {
  color: #ffffff;
}

.home-hero__btn-secondary {
  border: 1px solid var(--ef-line-strong);
  background: transparent;
  color: var(--ef-ink);
}

.home-hero__btn-secondary:hover {
  border-color: var(--ef-action);
  color: var(--ef-accent-ink);
}

/* --- Right column kinetic staggered MFCP forge artwork --- */
.home-hero__visual {
  min-width: 0;
  width: 100%;
  container-type: inline-size;
  animation: ef-fade-in var(--ef-duration-slower) var(--ef-ease-exit) 150ms both;
}

.forge-art {
  position: relative;
  width: 100%;
  max-width: 40rem;
  height: clamp(400px, 42vw, 550px);
  margin-inline: auto;
  isolation: isolate;
  overflow: visible;
  transform: perspective(1000px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg));
  transition: transform 0.4s cubic-bezier(0.2, 0.7, 0.2, 1);
  will-change: transform;
}

.forge-art.motion-paused,
.forge-art.motion-paused *,
.forge-art.motion-paused *::after {
  animation-play-state: paused !important;
}

/* Breathing crimson forge glows */
.forge-art__glow {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}

.forge-art__glow--primary {
  inset: 2% 4%;
  opacity: 0.85;
  background: radial-gradient(
    circle at 38% 36%,
    color-mix(in srgb, var(--ef-action) 34%, transparent),
    color-mix(in srgb, var(--ef-signal-deep) 14%, transparent) 44%,
    transparent 70%
  );
  animation: forge-glow 5.6s ease-in-out infinite;
}

.forge-art__glow--ember {
  inset: 14% 2% 2% 18%;
  opacity: 0.78;
  background: radial-gradient(
    circle at 64% 64%,
    color-mix(in srgb, var(--ef-action) 26%, transparent),
    transparent 62%
  );
  animation: forge-glow-ember 7.2s ease-in-out infinite;
}

/* Counter-rotating orbital rings and orbiting spark satellites */
.forge-art__orbits {
  position: absolute;
  inset: 0;
  margin: auto;
  width: min(100%, 34rem);
  aspect-ratio: 1.05 / 1;
  pointer-events: none;
}

.forge-art__orbit {
  position: absolute;
  border-radius: 50%;
  transform: rotate(-15deg);
}

.forge-art__orbit--one {
  inset: 2% 0;
  border: 1.5px solid color-mix(in srgb, var(--ef-ink) 22%, transparent);
  border-right-color: var(--ef-action);
  border-bottom-color: color-mix(in srgb, var(--ef-action) 56%, transparent);
  animation: forge-orbit 26s linear infinite;
}

.forge-art__orbit--one::after {
  content: '';
  position: absolute;
  left: 50%;
  top: -4.5px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--ef-action);
  box-shadow:
    0 0 18px color-mix(in srgb, var(--ef-action) 80%, transparent),
    0 0 6px var(--ef-action);
}

.forge-art__orbit--two {
  inset: 15% 12%;
  border: 1.5px solid color-mix(in srgb, var(--ef-action) 48%, transparent);
  border-bottom-color: transparent;
  border-left-color: transparent;
  animation: forge-orbit 18s linear infinite reverse;
}

.forge-art__orbit--two::after {
  content: '';
  position: absolute;
  left: 50%;
  top: -3px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--ef-ink);
  box-shadow: 0 0 10px color-mix(in srgb, var(--ef-ink) 40%, transparent);
}

.forge-art__orbit--three {
  inset: 28% 25%;
  border: 1px dashed color-mix(in srgb, var(--ef-ink) 14%, transparent);
  animation: forge-orbit 42s linear infinite;
}

/* Angled -15deg tension hairline cross axes */
.forge-art__axis {
  position: absolute;
  background: color-mix(in srgb, var(--ef-ink) 13%, transparent);
  pointer-events: none;
}

.forge-art__axis--x {
  height: 1px;
  left: -2%;
  right: -2%;
  top: 50%;
  transform: rotate(-15deg);
}

.forge-art__axis--y {
  width: 1px;
  top: 3%;
  bottom: 3%;
  left: 48%;
  transform: rotate(-15deg);
}

/* Monumental diagonally staggered MF / CP kinetic typography */
.forge-art__type {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  font-family: var(--ef-font-display);
  font-size: clamp(7.75rem, 15vw, 14.5rem);
  font-size: clamp(7.75rem, 48cqi, 15rem);
  font-weight: 800;
  line-height: 0.78;
  letter-spacing: -0.07em;
  transform: skewY(-8deg);
  animation: forge-float 6.2s ease-in-out infinite;
  pointer-events: none;
  user-select: none;
}

.forge-art__row {
  display: flex;
  align-items: baseline;
}

.forge-art__row--top {
  color: var(--ef-ink);
  transform: translateX(-0.14em);
}

.forge-art__row--bottom {
  color: var(--ef-action);
  margin-top: -0.14em;
  transform: translateX(0.24em);
  text-shadow: 0 12px 42px color-mix(in srgb, var(--ef-action) 38%, transparent);
}

.forge-art__glyph {
  display: inline-block;
  position: relative;
  transform: translate3d(0, var(--glyph-y, 0em), 0);
  animation: forge-glyph-wave 5.2s ease-in-out infinite;
}

.forge-art__glyph--m {
  --glyph-y: -0.05em;
  animation-delay: 0s;
}

.forge-art__glyph--f {
  --glyph-y: 0.08em;
  margin-left: -0.04em;
  animation-delay: -1.3s;
}

.forge-art__glyph--c {
  --glyph-y: -0.05em;
  animation-delay: -2.6s;
}

.forge-art__glyph--p {
  --glyph-y: 0.08em;
  margin-left: -0.05em;
  animation-delay: -3.9s;
}

.forge-art__dot {
  position: absolute;
  top: 0.05em;
  right: -0.22em;
  width: clamp(20px, 6cqi, 36px);
  height: clamp(20px, 6cqi, 36px);
  border-radius: 50%;
  background: var(--ef-action);
  box-shadow:
    0 0 28px color-mix(in srgb, var(--ef-action) 80%, transparent),
    0 0 10px var(--ef-action);
  animation: forge-dot-pulse 3.2s ease-in-out infinite;
}

/* Bold angled -8deg red accent slash bar */
.forge-art__bar {
  position: absolute;
  left: 10%;
  right: 2%;
  bottom: 6%;
  height: 5px;
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--ef-action) 20%, transparent) 0%,
    var(--ef-action) 28%,
    var(--ef-action) 100%
  );
  transform: rotate(-8deg);
  transform-origin: right center;
  box-shadow: 0 0 18px color-mix(in srgb, var(--ef-action) 45%, transparent);
  animation: forge-bar-pulse 4.8s ease-in-out infinite;
  pointer-events: none;
}

@keyframes forge-orbit {
  from {
    transform: rotate(-15deg);
  }
  to {
    transform: rotate(345deg);
  }
}

@keyframes forge-float {
  0%, 100% {
    transform: translate3d(0, 6px, 0) skewY(-8deg);
  }
  50% {
    transform: translate3d(5px, -10px, 0) skewY(-8deg);
  }
}

@keyframes forge-glyph-wave {
  0%, 100% {
    transform: translate3d(0, calc(var(--glyph-y, 0em) + 4px), 0);
  }
  50% {
    transform: translate3d(0, calc(var(--glyph-y, 0em) - 5px), 0);
  }
}

@keyframes forge-glow {
  0%, 100% {
    opacity: 0.58;
    transform: scale(0.92);
  }
  50% {
    opacity: 1;
    transform: scale(1.06);
  }
}

@keyframes forge-glow-ember {
  0%, 100% {
    opacity: 0.9;
    transform: scale(1.05);
  }
  50% {
    opacity: 0.45;
    transform: scale(0.92);
  }
}

@keyframes forge-dot-pulse {
  0%, 100% {
    transform: scale(0.92);
    opacity: 0.86;
  }
  50% {
    transform: scale(1.12);
    opacity: 1;
  }
}

@keyframes forge-bar-pulse {
  0%, 100% {
    opacity: 0.78;
  }
  50% {
    opacity: 1;
  }
}

/* --- Narrow screens: single column, kinetic art clipped cleanly below copy --- */
@media (max-width: 960px) {
  .home-hero {
    min-height: auto;
    padding-block: 2.5rem 3rem;
  }

  .home-hero__grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .home-hero__visual {
    max-width: 27rem;
    margin-inline: auto;
  }

  .forge-art {
    overflow: clip;
    max-width: 27rem;
    height: clamp(310px, 76vw, 390px);
  }
}

@media (max-width: 640px) {
  .home-hero {
    padding-block: 2.25rem 2.75rem;
  }

  .home-hero__title {
    font-size: clamp(1.6rem, 7.2vw, 2.35rem);
    text-wrap: balance;
  }

  .home-hero__description {
    font-size: var(--ef-text-base);
  }

  .forge-art {
    height: clamp(280px, 78vw, 340px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .forge-art {
    transform: none;
    transition: none;
  }

  .forge-art__glow,
  .forge-art__orbit,
  .forge-art__type,
  .forge-art__glyph,
  .forge-art__dot,
  .forge-art__bar {
    animation: none;
  }
}
</style>

<style lang="scss">
:root[data-theme="light"] .home-hero .forge-art__glow--primary {
  background: radial-gradient(
    circle at 38% 36%,
    color-mix(in srgb, var(--ef-action) 22%, transparent),
    color-mix(in srgb, var(--ef-signal-deep) 8%, transparent) 46%,
    transparent 70%
  );
}

:root[data-theme="light"] .home-hero .forge-art__glow--ember {
  background: radial-gradient(
    circle at 64% 64%,
    color-mix(in srgb, var(--ef-action) 16%, transparent),
    transparent 62%
  );
}
</style>
