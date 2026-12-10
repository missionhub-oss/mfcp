<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

True 3D architectural Tang Dynasty × Endfield Open Source Dojo (盛唐气象 × 终末地 · 开源道场):
a mathematically joined 5-plane 1-point perspective grand hall (left sunlit Tang straight-mullion windows 直棂窗,
right Tang lacquered panel doors with geometric gilt studs 门钉, coffered ceiling 藻井, deep receding Chang'an stone
floor with 3D flat inlaid floor motto 地板印记, and far recessed focal wall at Z = -380px). Features Tang vermilion
structural columns (丹朱柱), monumental stepped dougong corbels (盛唐大斗拱), celadon-and-gold architectural frieze,
wall-mounted chamfered plaque (匾额), three sealed scrolls (立轴), four tall L4–L1 rank tablets (凌烟碑牌),
geometric bronze tripod (方鼎), and warm-white Tang gilded palace floor lamp (鎏金宫灯). Architecture stays
completely steady while ambient daylight beams, golden dust motes, and subtle sheen keep the hall alive.
Usage: <DojoStage :people="allParticipants" :selected-level="selectedLevel" @select-level="onSelectLevel" />
-->
<template>
  <section
    ref="stageRef"
    class="dojo-stage"
    :class="{'motion-paused': motionPaused}"
    aria-labelledby="hall-title"
  >
    <div class="dojo-viewport">
      <div class="dojo-room">
        <!-- 1. Recessed 3D Tang coffered ceiling (盛唐藻井横梁) -->
        <div class="dojo-ceiling" aria-hidden="true">
          <div class="dojo-ceiling__coffers"></div>
          <span class="dojo-ceiling__beam dojo-ceiling__beam--1"></span>
          <span class="dojo-ceiling__beam dojo-ceiling__beam--2"></span>
          <span class="dojo-ceiling__beam dojo-ceiling__beam--3"></span>
          <span class="dojo-ceiling__light"></span>
        </div>

        <!-- 2. Deep left 3D wall: sunlit Tang straight-mullion windows (唐代直棂窗) -->
        <div class="dojo-wall-left" aria-hidden="true">
          <div class="dojo-tang-window">
            <div class="dojo-tang-window__glow"></div>
            <div class="dojo-tang-window__mullions"></div>
            <span class="dojo-tang-window__rail dojo-tang-window__rail--top"></span>
            <span class="dojo-tang-window__rail dojo-tang-window__rail--mid"></span>
            <span class="dojo-tang-window__post dojo-tang-window__post--a"></span>
            <span class="dojo-tang-window__post dojo-tang-window__post--b"></span>
          </div>
          <div class="dojo-dado">
            <span class="dojo-dado__trim"></span>
            <span class="dojo-dado__code">MFCP // 西廊 W-01</span>
          </div>
        </div>

        <!-- 3. Deep right 3D wall: Tang panelled timber-steel doors with gilt studs & bronze ring (唐代板门门钉) -->
        <div class="dojo-wall-right" aria-hidden="true">
          <div class="dojo-tang-door">
            <div class="dojo-tang-door__upper"></div>
            <div class="dojo-tang-door__lower">
              <div class="dojo-tang-door__studs"></div>
            </div>
            <span class="dojo-tang-door__post dojo-tang-door__post--a"></span>
            <span class="dojo-tang-door__post dojo-tang-door__post--b"></span>
            <span class="dojo-tang-door__boss"></span>
          </div>
          <div class="dojo-dado">
            <span class="dojo-dado__trim"></span>
            <span class="dojo-dado__code">MFCP // 东廊 E-04</span>
          </div>
        </div>

        <!-- 4. Deep receding Chang'an stone floor deck (青石地坪) with 3D engraved floor inscription -->
        <div class="dojo-floor">
          <div class="dojo-floor__tiles" aria-hidden="true"></div>
          <div class="dojo-floor__sunpool" aria-hidden="true"></div>
          <div class="dojo-floor__reflection" aria-hidden="true"></div>
          <span class="dojo-floor__scan" aria-hidden="true"></span>
          <div class="dojo-floor__inscription">
            <span class="dojo-floor__bracket dojo-floor__bracket--l" aria-hidden="true"></span>
            <span class="dojo-floor__rule" aria-hidden="true"></span>
            <p class="dojo-floor__motto">{{ t('dojo.motto') }}</p>
            <span class="dojo-floor__rule" aria-hidden="true"></span>
            <span class="dojo-floor__bracket dojo-floor__bracket--r" aria-hidden="true"></span>
          </div>
        </div>

        <!-- 5. Far recessed focal wall (Z = -380px): plaque, scrolls, and L4–L1 rank tablets mounted flush -->
        <div class="dojo-backwall">
          <Texture variant="contour" class="dojo-backwall__contour" aria-hidden="true" />
          <div class="dojo-backwall__sunslash" aria-hidden="true"></div>

          <!-- Upper Tang celadon-and-gold architectural frieze (唐代檐下联珠格) -->
          <div class="dojo-frieze" aria-hidden="true">
            <div class="dojo-frieze__bay"></div>
            <div class="dojo-frieze__bay dojo-frieze__bay--center"></div>
            <div class="dojo-frieze__bay"></div>
          </div>

          <!-- Tang vermilion structural lintel beam (丹朱阑额 + 鎏金缘) -->
          <div class="dojo-lintel" aria-hidden="true">
            <span class="dojo-lintel__celadon"></span>
            <span class="dojo-lintel__gilt"></span>
            <span class="dojo-lintel__stud dojo-lintel__stud--l"></span>
            <span class="dojo-lintel__stud dojo-lintel__stud--cl"></span>
            <span class="dojo-lintel__stud dojo-lintel__stud--cr"></span>
            <span class="dojo-lintel__stud dojo-lintel__stud--r"></span>
          </div>

          <!-- Three grand hall bays framed by Tang vermilion columns & stepped grand dougong corbels -->
          <div class="dojo-bays">
            <!-- Left bay: three vertical hanging Tang scrolls (立轴) + geometric bronze tripod (盛唐方鼎) -->
            <div class="dojo-bay dojo-bay--left" aria-hidden="true">
              <div class="dojo-scrolls">
                <div
                  v-for="(key, index) in scrollKeys"
                  :key="key"
                  class="dojo-scroll"
                  :style="{'--sway-delay': `${index * -1.7}s`}"
                >
                  <span class="dojo-scroll__hanger"></span>
                  <span class="dojo-scroll__bar"></span>
                  <span class="dojo-scroll__index">0{{ index + 1 }}</span>
                  <span class="dojo-scroll__text" :class="{'is-vertical': locale === 'zh'}">{{ t(key) }}</span>
                  <span class="dojo-scroll__seal">印</span>
                  <span class="dojo-scroll__bar dojo-scroll__bar--bottom"></span>
                </div>
              </div>

              <!-- Tang-Endfield geometric bronze square tripod (方鼎) -->
              <svg class="dojo-ding" viewBox="0 0 112 92" fill="none" aria-hidden="true">
                <ellipse cx="56" cy="84" rx="34" ry="4.5" fill="currentColor" opacity="0.18" />
                <rect x="28" y="14" width="7" height="14" stroke="currentColor" stroke-width="2.5" />
                <rect x="77" y="14" width="7" height="14" stroke="currentColor" stroke-width="2.5" />
                <path d="M22 28h68v30l-8 7H30l-8-7V28Z" fill="currentColor" opacity="0.92" />
                <rect x="26" y="33" width="60" height="3" fill="var(--dojo-gold)" />
                <rect x="36" y="42" width="40" height="14" stroke="var(--dojo-gold)" stroke-width="1.5" opacity="0.86" />
                <line x1="46" y1="42" x2="46" y2="56" stroke="var(--dojo-gold)" stroke-width="1.2" opacity="0.65" />
                <line x1="66" y1="42" x2="66" y2="56" stroke="var(--dojo-gold)" stroke-width="1.2" opacity="0.65" />
                <rect x="30" y="64" width="8" height="19" fill="currentColor" />
                <rect x="74" y="64" width="8" height="19" fill="currentColor" />
                <rect x="24" y="81" width="64" height="4" fill="currentColor" opacity="0.72" />
              </svg>
            </div>

            <!-- Tang vermilion structural column with grand stepped dougong bracket (丹朱柱 · 大斗拱) -->
            <span class="dojo-pillar" aria-hidden="true">
              <span class="dojo-pillar__dougong">
                <span class="dojo-pillar__dougong-top"></span>
                <span class="dojo-pillar__dougong-mid"></span>
                <span class="dojo-pillar__dougong-base"></span>
              </span>
              <span class="dojo-pillar__plinth"></span>
            </span>

            <!-- Center bay: wall-mounted Tang-Endfield plaque (匾额) + 4 recessed L4–L1 rank tablets -->
            <div class="dojo-bay dojo-bay--center">
              <header class="dojo-plaque">
                <span class="dojo-plaque__signal" aria-hidden="true"></span>
                <span class="dojo-plaque__scan" aria-hidden="true"></span>
                <span class="dojo-plaque__fret dojo-plaque__fret--tl" aria-hidden="true"></span>
                <span class="dojo-plaque__fret dojo-plaque__fret--tr" aria-hidden="true"></span>
                <span class="dojo-plaque__fret dojo-plaque__fret--bl" aria-hidden="true"></span>
                <span class="dojo-plaque__fret dojo-plaque__fret--br" aria-hidden="true"></span>
                <span class="dojo-plaque__seal" aria-hidden="true">道</span>
                <h1 id="hall-title" class="dojo-plaque__title">{{ t('dojo.title') }}</h1>
                <p class="dojo-plaque__sub">
                  <span class="dojo-plaque__rule" aria-hidden="true"></span>
                  <span>{{ t('dojo.subtitle') }}</span>
                  <span class="dojo-plaque__rule" aria-hidden="true"></span>
                </p>
              </header>

              <div class="dojo-ranks" role="group" :aria-label="t('dojo.title')">
                <button
                  v-for="tier in tiers"
                  :key="tier.level"
                  type="button"
                  class="dojo-rank"
                  :class="[`is-level-${tier.level}`, {'is-active': selectedLevel === tier.level}]"
                  :aria-pressed="selectedLevel === tier.level"
                  @click="emit('select-level', tier.level)"
                >
                  <span class="dojo-rank__bar" aria-hidden="true"></span>
                  <span class="dojo-rank__frame" aria-hidden="true"></span>
                  <span class="dojo-rank__sheen" aria-hidden="true"></span>
                  <span class="dojo-rank__emblem" aria-hidden="true">
                    <svg v-if="tier.level === 4" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M3 18h18v2H3v-2Zm0-2 2-10 5 4 2-6 2 6 5-4 2 10H3Z" />
                    </svg>
                    <svg v-else viewBox="0 0 24 24" fill="currentColor">
                      <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9L12 2.5Z" />
                    </svg>
                  </span>
                  <span class="dojo-rank__code">L{{ tier.level }}</span>
                  <span class="dojo-rank__label">{{ tier.label }}</span>
                  <span class="dojo-rank__divider" aria-hidden="true"></span>
                  <span class="dojo-rank__avatars">
                    <span
                      v-for="person in tier.preview"
                      :key="person.login"
                      class="dojo-rank__avatar"
                      :title="`@${person.login}`"
                    >
                      <img :src="person.avatarUrl" :alt="person.login" loading="lazy" />
                    </span>
                    <span v-if="!tier.preview.length" class="dojo-rank__empty">—</span>
                  </span>
                  <span class="dojo-rank__more" aria-hidden="true">
                    {{ tier.overflow > 0 ? `+${tier.overflow}` : tier.count > 0 ? '···' : '' }}
                  </span>
                  <span class="dojo-rank__count">
                    <strong>{{ tier.count }}</strong> {{ t('dojo.members') }}
                  </span>
                </button>
              </div>
            </div>

            <!-- Tang vermilion structural column with grand stepped dougong bracket (丹朱柱 · 大斗拱) -->
            <span class="dojo-pillar" aria-hidden="true">
              <span class="dojo-pillar__dougong">
                <span class="dojo-pillar__dougong-top"></span>
                <span class="dojo-pillar__dougong-mid"></span>
                <span class="dojo-pillar__dougong-base"></span>
              </span>
              <span class="dojo-pillar__plinth"></span>
            </span>

            <!-- Right bay: Tang hall seal stencil + bright warm-white gilded palace lamp (鎏金宫灯) -->
            <div class="dojo-bay dojo-bay--right" aria-hidden="true">
              <div class="dojo-stencil">
                <span class="dojo-stencil__seal">薪火</span>
                <span class="dojo-stencil__tag">MFCP // 04</span>
                <span class="dojo-stencil__line"></span>
                <span class="dojo-stencil__tag">演武正殿</span>
              </div>
              <div class="dojo-palace-lamp">
                <span class="dojo-palace-lamp__halo"></span>
                <span class="dojo-palace-lamp__finial"></span>
                <span class="dojo-palace-lamp__eave"></span>
                <span class="dojo-palace-lamp__core">
                  <span class="dojo-palace-lamp__ribs"></span>
                </span>
                <span class="dojo-palace-lamp__eave dojo-palace-lamp__eave--bottom"></span>
                <span class="dojo-palace-lamp__pedestal"></span>
              </div>
            </div>
          </div>

          <!-- Architectural stone-and-vermilion plinth rail where back wall meets floor -->
          <div class="dojo-baseboard" aria-hidden="true"></div>
        </div>

        <!-- 6. Mid-room golden Chang'an daylight beams & floating 3D dust motes -->
        <div class="dojo-atmosphere" aria-hidden="true">
          <div class="dojo-sunbeam dojo-sunbeam--a"></div>
          <div class="dojo-sunbeam dojo-sunbeam--b"></div>
          <span
            v-for="mote in motes"
            :key="mote.id"
            class="dojo-mote"
            :class="{'is-accent': mote.accent}"
            :style="{
              '--mote-x': `${mote.x}%`,
              '--mote-y': `${mote.y}%`,
              '--mote-size': `${mote.size}px`,
              '--mote-dur': `${mote.dur}s`,
              '--mote-delay': `${mote.delay}s`,
              '--mote-z': `${mote.z}px`,
            }"
          ></span>
        </div>
      </div>

      <!-- Dojo-bound MissionHub-chan: kneels on the 3D stone floor, roams floor bounds, detects walls & ceiling -->
      <ClientOnly>
        <DojoMascotPet />
      </ClientOnly>

      <!-- Mobile fallback motto band (desktop displays the 3D floor inscription directly) -->
      <div class="dojo-stage__motto-mobile">
        <span class="dojo-stage__motto-rule" aria-hidden="true"></span>
        <p>{{ t('dojo.motto') }}</p>
        <span class="dojo-stage__motto-rule" aria-hidden="true"></span>
      </div>
    </div>

    <Hatch class="dojo-stage__hatch" aria-hidden="true" />
  </section>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue';
import {Hatch, Texture} from 'endfield-ui';
import DojoMascotPet from './DojoMascotPet.vue';
import type {Participant} from '~~/shared/types';

const props = defineProps<{
  people: Participant[];
  selectedLevel: number | null;
}>();

const emit = defineEmits<{
  'select-level': [level: number];
}>();

const {locale, t} = useI18n();
const stageRef = ref<HTMLElement | null>(null);
const motionPaused = ref(false);

const scrollKeys = ['dojo.scroll1', 'dojo.scroll2', 'dojo.scroll3'] as const;

const motes = [
  {id: 1, x: 14, y: 74, size: 3.5, dur: 9.2, delay: -1.4, z: -90, accent: true},
  {id: 2, x: 24, y: 58, size: 2.5, dur: 11.4, delay: -4.2, z: -170, accent: false},
  {id: 3, x: 35, y: 78, size: 3, dur: 10.6, delay: -2.8, z: -130, accent: true},
  {id: 4, x: 47, y: 66, size: 2.5, dur: 12.2, delay: -6.1, z: -210, accent: false},
  {id: 5, x: 58, y: 74, size: 3.5, dur: 9.8, delay: -3.5, z: -110, accent: true},
  {id: 6, x: 69, y: 56, size: 2.5, dur: 11.8, delay: -7.4, z: -190, accent: false},
  {id: 7, x: 78, y: 72, size: 3, dur: 10.2, delay: -5.1, z: -140, accent: true},
  {id: 8, x: 85, y: 60, size: 3, dur: 12.6, delay: -1.9, z: -100, accent: true},
  {id: 9, x: 30, y: 40, size: 2, dur: 13.0, delay: -8.2, z: -240, accent: false},
  {id: 10, x: 64, y: 38, size: 2.5, dur: 10.8, delay: -4.8, z: -160, accent: true},
];

const levelLabel = (level: number) => t(`level.${level}`);

const tiers = computed(() => {
  const levels = [4, 3, 2, 1];
  return levels.map(level => {
    const members = props.people
      .filter(person => person.level === level)
      .sort((a, b) => (b.stats?.experience ?? 0) - (a.stats?.experience ?? 0) || a.login.localeCompare(b.login));
    return {
      level,
      label: levelLabel(level),
      count: members.length,
      preview: members.slice(0, 3),
      overflow: Math.max(0, members.length - 3),
    };
  });
});

let cleanupMotion: (() => void) | null = null;

onMounted(() => {
  const stage = stageRef.value;
  if (!stage || typeof window === 'undefined') return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = true;

  const updateMotion = () => {
    motionPaused.value = document.hidden || !visible || reducedMotion.matches;
  };

  const observer = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting);
    updateMotion();
  });
  observer.observe(stage);

  document.addEventListener('visibilitychange', updateMotion);
  reducedMotion.addEventListener('change', updateMotion);
  updateMotion();

  cleanupMotion = () => {
    observer.disconnect();
    document.removeEventListener('visibilitychange', updateMotion);
    reducedMotion.removeEventListener('change', updateMotion);
  };
});

onBeforeUnmount(() => {
  cleanupMotion?.();
  cleanupMotion = null;
});
</script>

<!-- Unscoped theme tokens: Tang Dynasty × Endfield (盛唐丹朱、素白粉墙、秘色青绿、鎏金铜 + 终末地钛灰工业) -->
<style lang="scss">
.dojo-stage {
  --dojo-accent: var(--ef-action, #e84c22);
  --dojo-tang-red: #9c3424;
  --dojo-tang-red-hi: #be4733;
  --dojo-tang-red-lo: #6c2116;
  --dojo-celadon: #3a6b68;
  --dojo-gold: #c69a4b;
  --dojo-wall-bg: #f8f5ee;
  --dojo-wall-edge: #eae4d8;
  --dojo-slate: #2c333d;
  --dojo-slate-hi: #424c5b;
  --dojo-slate-lo: #1b2027;
  --dojo-dado: #d8d3c8;
  --dojo-dado-border: #8b3022;
  --dojo-window-lit: linear-gradient(180deg, #fffefb 0%, #fdf7e8 58%, #f5e9ce 100%);
  --dojo-door-upper: linear-gradient(180deg, #f3efe6 0%, #e5dfd2 100%);
  --dojo-door-lower: linear-gradient(180deg, #983324 0%, #78261a 100%);
  --dojo-ceiling-bg: #313944;
  --dojo-floor-near: #c8c5bc;
  --dojo-floor-far: #e2dfd7;
  --dojo-floor-seam: rgba(255, 255, 255, 0.52);
  --dojo-floor-seam-dark: rgba(52, 48, 42, 0.18);
  --dojo-plaque-bg: linear-gradient(180deg, #252b34 0%, #191e26 100%);
  --dojo-plaque-ink: #fffdf8;
  --dojo-plaque-sub: #e0be78;
  --dojo-board-bg: linear-gradient(180deg, #272e38 0%, #1c222b 100%);
  --dojo-board-hover: linear-gradient(180deg, #323a47 0%, #232a35 100%);
  --dojo-board-ink: #fbfaf7;
  --dojo-board-sub: #bac2ce;
  --dojo-board-border: rgba(198, 154, 75, 0.34);
  --dojo-scroll-bg: linear-gradient(180deg, #fffdf8 0%, #f3ecde 100%);
  --dojo-scroll-ink: #1e2126;
  --dojo-scroll-border: rgba(156, 52, 36, 0.28);
  --dojo-sun-strong: rgba(255, 244, 214, 0.68);
  --dojo-sun-soft: rgba(255, 236, 192, 0.34);
  --dojo-frieze-bg: linear-gradient(90deg, #2b4c4b 0%, #36615e 50%, #2b4c4b 100%);
  --dojo-motto-ink: #2c2823;
  --dojo-motto-rule: rgba(156, 52, 36, 0.44);
  --dojo-motto-shadow: 0 1px 0 rgba(255, 255, 255, 0.72);
  --dojo-lamp-core: linear-gradient(180deg, #fffef9 0%, #fff4db 58%, #f3dfba 100%);
  --dojo-lamp-halo: rgba(255, 234, 184, 0.62);
}

:root[data-theme='dark'] .dojo-stage {
  --dojo-accent: var(--ef-action, #f05a30);
  --dojo-tang-red: #8c2e20;
  --dojo-tang-red-hi: #b2402d;
  --dojo-tang-red-lo: #541910;
  --dojo-celadon: #3c736f;
  --dojo-gold: #d6ad60;
  --dojo-wall-bg: #202630;
  --dojo-wall-edge: #151a22;
  --dojo-slate: #272f3b;
  --dojo-slate-hi: #3f4a5c;
  --dojo-slate-lo: #12161d;
  --dojo-dado: #1c222b;
  --dojo-dado-border: #963526;
  --dojo-window-lit: linear-gradient(180deg, #f6efe0 0%, #e4d4b4 54%, #c2ae89 100%);
  --dojo-door-upper: linear-gradient(180deg, #2a3340 0%, #1e2530 100%);
  --dojo-door-lower: linear-gradient(180deg, #68241a 0%, #461710 100%);
  --dojo-ceiling-bg: #1c222c;
  --dojo-floor-near: #181e27;
  --dojo-floor-far: #293240;
  --dojo-floor-seam: rgba(214, 173, 96, 0.16);
  --dojo-floor-seam-dark: rgba(8, 11, 16, 0.54);
  --dojo-plaque-bg: linear-gradient(180deg, #232a35 0%, #161b23 100%);
  --dojo-plaque-ink: #faf8f3;
  --dojo-plaque-sub: #e2c17e;
  --dojo-board-bg: linear-gradient(180deg, #242c38 0%, #191f28 100%);
  --dojo-board-hover: linear-gradient(180deg, #2e3746 0%, #202834 100%);
  --dojo-board-ink: #f8f7f3;
  --dojo-board-sub: #aeb8c6;
  --dojo-board-border: rgba(214, 173, 96, 0.28);
  --dojo-scroll-bg: linear-gradient(180deg, #28303c 0%, #1d242e 100%);
  --dojo-scroll-ink: #f5f2eb;
  --dojo-scroll-border: rgba(214, 173, 96, 0.34);
  --dojo-sun-strong: rgba(255, 232, 184, 0.2);
  --dojo-sun-soft: rgba(240, 214, 164, 0.1);
  --dojo-frieze-bg: linear-gradient(90deg, #234242 0%, #2f5b59 50%, #234242 100%);
  --dojo-motto-ink: rgba(242, 236, 224, 0.88);
  --dojo-motto-rule: rgba(214, 173, 96, 0.54);
  --dojo-motto-shadow: 0 2px 10px rgba(0, 0, 0, 0.48);
  --dojo-lamp-core: linear-gradient(180deg, #fffdf8 0%, #f9ecd2 56%, #e7cfa0 100%);
  --dojo-lamp-halo: rgba(250, 224, 168, 0.36);
}
</style>

<style scoped lang="scss">
.dojo-stage {
  position: relative;
  overflow: clip;
  border-bottom: 1px solid var(--ef-line);
  background: var(--dojo-slate-lo);
  --dojo-z-back: -380px;
  --dojo-z-front: 120px;
  --dojo-wall-depth: 500px;
  /* Tang architectural pearl-medallion & geometric cloud fret (唐代联珠几何栏格) */
  --dojo-tang-frieze: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='44' viewBox='0 0 72 44'%3E%3Cg fill='none' stroke='%23d6ad60' stroke-width='1.8' stroke-opacity='0.82'%3E%3Crect x='4' y='5' width='64' height='34'/%3E%3Cpolygon points='36,9 48,22 36,35 24,22'/%3E%3Ccircle cx='36' cy='22' r='4.5'/%3E%3Ccircle cx='14' cy='22' r='3'/%3E%3Ccircle cx='58' cy='22' r='3'/%3E%3Cline x1='4' y1='22' x2='11' y2='22'/%3E%3Cline x1='61' y1='22' x2='68' y2='22'/%3E%3C/g%3E%3C/svg%3E");
}

.dojo-stage.motion-paused,
.dojo-stage.motion-paused *,
.dojo-stage.motion-paused *::before,
.dojo-stage.motion-paused *::after {
  animation-play-state: paused !important;
}

/* --- True 1-point perspective 3D viewport: fills full first screen (16:9 / viewport) flush under 64px topbar --- */
.dojo-viewport {
  position: relative;
  width: 100%;
  height: clamp(560px, calc(100svh - 64px), 1040px);
  perspective: 760px;
  perspective-origin: 50% 41%;
  overflow: hidden;
}

.dojo-room {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
  pointer-events: none;
}

/* ==========================================================================
   1. CEILING PLANE (Tang coffered beams 盛唐藻井横梁, Z = +120px -> -380px)
   ========================================================================== */
.dojo-ceiling {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: var(--dojo-wall-depth);
  transform-origin: center top;
  transform: translateZ(var(--dojo-z-front)) rotateX(-90deg);
  background: linear-gradient(180deg, var(--dojo-slate-lo) 0%, var(--dojo-ceiling-bg) 100%);
  pointer-events: none;
  backface-visibility: hidden;
  overflow: hidden;
}

.dojo-ceiling__coffers {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, var(--dojo-slate-lo) 4px, rgba(214, 173, 96, 0.16) 5px, transparent 5px),
    linear-gradient(to bottom, var(--dojo-slate-lo) 3px, rgba(60, 115, 111, 0.2) 4px, transparent 4px);
  background-size: 160px 100%, 100% 110px;
}

.dojo-ceiling__beam {
  position: absolute;
  right: 0;
  left: 0;
  height: 26px;
  background: linear-gradient(180deg, var(--dojo-tang-red-hi) 0%, var(--dojo-tang-red) 52%, var(--dojo-tang-red-lo) 100%);
  border-bottom: 2px solid var(--dojo-gold);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.32);
}

.dojo-ceiling__beam--1 { top: 24%; }
.dojo-ceiling__beam--2 { top: 56%; }
.dojo-ceiling__beam--3 { top: 86%; }

.dojo-ceiling__light {
  position: absolute;
  right: 22%;
  bottom: 7%;
  left: 22%;
  height: 4px;
  background: linear-gradient(90deg, transparent, #fdf5df 18%, #ffffff 50%, #fdf5df 82%, transparent);
  box-shadow: 0 0 24px rgba(255, 246, 224, 0.72);
  opacity: 0.85;
}

/* ==========================================================================
   2. LEFT WALL (Sunlit Tang straight-mullion windows 唐代直棂窗)
   ========================================================================== */
.dojo-wall-left {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: var(--dojo-wall-depth);
  transform-origin: left center;
  transform: translateZ(var(--dojo-z-front)) rotateY(90deg);
  display: flex;
  flex-direction: column;
  background: var(--dojo-tang-red);
  border-right: 12px solid var(--dojo-tang-red);
  pointer-events: none;
  backface-visibility: hidden;
  overflow: hidden;
}

.dojo-tang-window {
  position: relative;
  flex: 1 1 auto;
  margin: 18px 0 0 18px;
  background: var(--dojo-window-lit);
  border: 6px solid var(--dojo-tang-red-lo);
  border-right-width: 0;
  box-shadow: inset 0 0 0 2px rgba(214, 173, 96, 0.45);
  overflow: hidden;
}

.dojo-tang-window__glow {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 92% 78% at 45% 44%, var(--dojo-sun-strong), transparent 78%);
  animation: dojo-sun-breathe 8s ease-in-out infinite;
}

/* Authentic Tang bold vertical straight mullions (直棂) */
.dojo-tang-window__mullions {
  position: absolute;
  inset: 0;
  background-image:
    repeating-linear-gradient(
      to right,
      var(--dojo-tang-red) 0 6px,
      var(--dojo-tang-red-lo) 6px 8px,
      transparent 8px 34px
    );
}

.dojo-tang-window__rail {
  position: absolute;
  right: 0;
  left: 0;
  height: 12px;
  background: linear-gradient(180deg, var(--dojo-tang-red-hi), var(--dojo-tang-red-lo));
  border-block: 1px solid rgba(214, 173, 96, 0.45);
}

.dojo-tang-window__rail--top { top: 22%; }
.dojo-tang-window__rail--mid { top: 68%; }

.dojo-tang-window__post {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 16px;
  background: linear-gradient(90deg, var(--dojo-tang-red-lo), var(--dojo-tang-red-hi), var(--dojo-tang-red-lo));
  border-inline: 1px solid rgba(214, 173, 96, 0.35);
}

.dojo-tang-window__post--a { left: 33%; }
.dojo-tang-window__post--b { left: 66%; }

/* ==========================================================================
   3. RIGHT WALL (Tang panelled doors with gilt studs & bronze boss 唐代板门)
   ========================================================================== */
.dojo-wall-right {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: var(--dojo-wall-depth);
  transform-origin: right center;
  transform: translateZ(var(--dojo-z-front)) rotateY(-90deg);
  display: flex;
  flex-direction: column;
  background: var(--dojo-tang-red);
  border-left: 12px solid var(--dojo-tang-red);
  pointer-events: none;
  backface-visibility: hidden;
  overflow: hidden;
}

.dojo-tang-door {
  position: relative;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  margin: 18px 18px 0 0;
  border: 6px solid var(--dojo-tang-red-lo);
  border-left-width: 0;
  overflow: hidden;
}

.dojo-tang-door__upper {
  position: relative;
  flex: 0 0 46%;
  background:
    repeating-linear-gradient(
      to right,
      var(--dojo-tang-red) 0 5px,
      transparent 5px 32px
    ),
    var(--dojo-door-upper);
  border-bottom: 10px solid var(--dojo-tang-red-lo);
}

.dojo-tang-door__lower {
  position: relative;
  flex: 1 1 auto;
  background: var(--dojo-door-lower);
  box-shadow: inset 0 12px 24px rgba(0, 0, 0, 0.24);
}

/* Tang imperial gilt door studs (盛唐门钉) */
.dojo-tang-door__studs {
  position: absolute;
  inset: 18px 18px;
  background-image: radial-gradient(circle, var(--dojo-gold) 0 4.5px, transparent 5px);
  background-size: 46px 42px;
  opacity: 0.78;
}

.dojo-tang-door__post {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 16px;
  background: linear-gradient(90deg, var(--dojo-tang-red-lo), var(--dojo-tang-red-hi), var(--dojo-tang-red-lo));
  border-inline: 1px solid rgba(214, 173, 96, 0.35);
}

.dojo-tang-door__post--a { left: 34%; }
.dojo-tang-door__post--b { left: 68%; }

/* Geometric Tang bronze door boss (铺首衔环) */
.dojo-tang-door__boss {
  position: absolute;
  top: 56%;
  left: 31%;
  width: 20px;
  height: 20px;
  border: 2.5px solid var(--dojo-gold);
  background: var(--dojo-slate);
  transform: rotate(45deg);
  box-shadow: 0 0 0 3px var(--dojo-tang-red-lo);
}

.dojo-dado {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  height: 24%;
  padding-inline: 28px;
  background: linear-gradient(180deg, var(--dojo-slate-hi) 0, var(--dojo-slate) 4px, var(--dojo-slate-lo) 100%);
  border-top: 4px solid var(--dojo-tang-red-lo);
}

.dojo-wall-right .dojo-dado {
  justify-content: flex-start;
}

.dojo-dado__trim {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 2.5px;
  background: linear-gradient(90deg, var(--dojo-gold), var(--dojo-celadon), var(--dojo-gold));
  opacity: 0.78;
}

.dojo-dado__code {
  font-family: var(--ef-font-tech);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.18em;
  color: rgba(255, 250, 238, 0.52);
}

/* ==========================================================================
   4. FLOOR PLANE (Chang'an stone deck + 3D flat inlaid floor inscription)
   ========================================================================== */
.dojo-floor {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: var(--dojo-wall-depth);
  transform-origin: center bottom;
  transform: translateZ(var(--dojo-z-front)) rotateX(90deg);
  background: linear-gradient(180deg, var(--dojo-floor-far) 0%, var(--dojo-floor-near) 100%);
  pointer-events: none;
  backface-visibility: hidden;
  overflow: hidden;
}

.dojo-floor__tiles {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, var(--dojo-floor-seam-dark) 2px, var(--dojo-floor-seam) 3px, transparent 3px),
    linear-gradient(to bottom, var(--dojo-floor-seam-dark) 2px, rgba(255, 255, 255, 0.1) 3px, transparent 3px);
  background-size: 120px 100%, 100% 88px;
}

.dojo-floor__sunpool {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(
      118deg,
      var(--dojo-sun-strong) 0%,
      var(--dojo-sun-soft) 32%,
      transparent 60%
    ),
    radial-gradient(
      ellipse 34% 48% at 86% 18%,
      var(--dojo-lamp-halo),
      transparent 74%
    );
  animation: dojo-sun-breathe 8s ease-in-out infinite;
}

.dojo-floor__reflection {
  position: absolute;
  top: 0;
  right: 12%;
  left: 12%;
  height: 44%;
  background: radial-gradient(
    ellipse 64% 85% at 50% 0%,
    rgba(255, 250, 236, 0.22),
    transparent 74%
  );
}

.dojo-floor__scan {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 2.5px;
  background: linear-gradient(90deg, transparent 10%, var(--dojo-gold) 50%, transparent 90%);
  box-shadow: 0 0 14px color-mix(in srgb, var(--dojo-gold) 70%, transparent);
  opacity: 0;
  animation: dojo-floor-sweep 7.6s linear infinite;
}

/* True 3D inlaid bronze-and-stone floor inscription lying flat on the floor plane */
.dojo-floor__inscription {
  position: absolute;
  right: 14%;
  bottom: 168px;
  left: 14%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.75rem;
  padding-block: 0.9rem;
  border-top: 2px solid var(--dojo-motto-rule);
  border-bottom: 2px solid var(--dojo-motto-rule);
  background: linear-gradient(90deg, transparent 0%, rgba(198, 154, 75, 0.12) 50%, transparent 100%);
}

.dojo-floor__bracket {
  width: 14px;
  height: 14px;
  border: 2px solid var(--dojo-gold);
  transform: rotate(45deg);
  flex-shrink: 0;
}

.dojo-floor__rule {
  width: 5rem;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--dojo-gold), transparent);
}

.dojo-floor__motto {
  margin: 0;
  font-family: var(--ef-font-display);
  font-size: 1.7rem;
  font-weight: 800;
  letter-spacing: 0.42em;
  text-indent: 0.42em;
  color: var(--dojo-motto-ink);
  text-shadow: var(--dojo-motto-shadow);
  white-space: nowrap;
}

/* ==========================================================================
   5. FAR RECESSED FOCAL WALL (Z = -380px)
   ========================================================================== */
.dojo-backwall {
  position: absolute;
  inset: 0;
  transform: translateZ(var(--dojo-z-back));
  display: flex;
  flex-direction: column;
  background:
    radial-gradient(ellipse 74% 66% at 50% 48%, var(--dojo-wall-bg) 0%, var(--dojo-wall-edge) 96%);
  border-inline: 14px solid var(--dojo-tang-red);
  box-shadow: inset 0 0 80px rgba(32, 24, 18, 0.2);
  pointer-events: auto;
  overflow: hidden;
}

.dojo-backwall__contour {
  --contour-color: color-mix(in srgb, var(--ef-ink) 8%, transparent);
  --contour-size: 46rem;
  --contour-position: 100% 100%;
  pointer-events: none;
}

.dojo-backwall__sunslash {
  position: absolute;
  inset: 0;
  background:
    repeating-linear-gradient(
      126deg,
      transparent 0 74px,
      var(--dojo-sun-soft) 74px 124px,
      transparent 124px 190px
    );
  -webkit-mask-image: linear-gradient(115deg, #000 0%, rgba(0, 0, 0, 0.72) 48%, rgba(0, 0, 0, 0.4) 85%, transparent 100%);
  mask-image: linear-gradient(115deg, #000 0%, rgba(0, 0, 0, 0.72) 48%, rgba(0, 0, 0, 0.4) 85%, transparent 100%);
  pointer-events: none;
}

/* Upper Tang celadon-and-gold architectural frieze (檐下联珠格) */
.dojo-frieze {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 1.05fr 3.3fr 1.05fr;
  gap: 14px;
  height: 54px;
  padding: 10px 14px 0;
  background: var(--dojo-tang-red-lo);
  flex-shrink: 0;
}

.dojo-frieze__bay {
  position: relative;
  border: 2px solid var(--dojo-gold);
  background: var(--dojo-tang-frieze), var(--dojo-frieze-bg);
  background-size: 72px 42px, 100% 100%;
  background-position: center;
}

.dojo-frieze__bay--center {
  box-shadow: inset 0 0 18px rgba(214, 173, 96, 0.2);
}

/* Heavy Tang vermilion structural lintel beam (丹朱阑额) */
.dojo-lintel {
  position: relative;
  z-index: 2;
  height: 24px;
  flex-shrink: 0;
  background: linear-gradient(180deg, var(--dojo-tang-red-hi) 0%, var(--dojo-tang-red) 58%, var(--dojo-tang-red-lo) 100%);
  box-shadow: 0 8px 18px rgba(24, 16, 12, 0.26);
}

.dojo-lintel__celadon {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 4px;
  background: var(--dojo-celadon);
}

.dojo-lintel__gilt {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 2.5px;
  background: linear-gradient(90deg, transparent 2%, var(--dojo-gold) 20%, #f3da9b 50%, var(--dojo-gold) 80%, transparent 98%);
}

.dojo-lintel__stud {
  position: absolute;
  top: 9px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--dojo-gold);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
}

.dojo-lintel__stud--l { left: 22px; }
.dojo-lintel__stud--cl { left: 21.5%; }
.dojo-lintel__stud--cr { right: 21.5%; }
.dojo-lintel__stud--r { right: 22px; }

/* Three architectural hall bays */
.dojo-bays {
  position: relative;
  z-index: 2;
  display: grid;
  flex: 1 1 auto;
  grid-template-columns: minmax(15rem, 1.08fr) 22px minmax(0, 3.3fr) 22px minmax(11rem, 1.02fr);
  align-items: stretch;
  min-height: 0;
}

/* Tang vermilion structural column + monumental 3-tier stepped dougong bracket (丹朱柱 · 大斗拱) */
.dojo-pillar {
  position: relative;
  background: linear-gradient(90deg, var(--dojo-tang-red-lo) 0%, var(--dojo-tang-red-hi) 28%, var(--dojo-tang-red) 72%, var(--dojo-tang-red-lo) 100%);
  box-shadow: 0 0 18px rgba(24, 16, 12, 0.3);
}

.dojo-pillar__dougong {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 3;
}

.dojo-pillar__dougong-top {
  width: 68px;
  height: 8px;
  background: linear-gradient(180deg, var(--dojo-celadon), #244644);
  border-bottom: 1.5px solid var(--dojo-gold);
  box-shadow: 0 3px 6px rgba(0, 0, 0, 0.3);
}

.dojo-pillar__dougong-mid {
  width: 50px;
  height: 8px;
  background: linear-gradient(180deg, var(--dojo-tang-red-hi), var(--dojo-tang-red-lo));
  border-bottom: 1.5px solid var(--dojo-gold);
}

.dojo-pillar__dougong-base {
  width: 34px;
  height: 9px;
  background: var(--dojo-slate);
  clip-path: polygon(0 0, 100% 0, 82% 100%, 18% 100%);
}

/* Tang carved stone column plinth (柱础) */
.dojo-pillar__plinth {
  position: absolute;
  right: -6px;
  bottom: 0;
  left: -6px;
  height: 16px;
  background: linear-gradient(180deg, var(--dojo-slate-hi), var(--dojo-slate-lo));
  border-top: 2px solid var(--dojo-gold);
  clip-path: polygon(10% 0, 90% 0, 100% 100%, 0 100%);
}

.dojo-bay {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

/* --- Left bay: three vertical hanging Tang scrolls (立轴) + bronze Fangding (方鼎) --- */
.dojo-bay--left {
  align-items: center;
  justify-content: space-between;
  padding: clamp(1.75rem, 3.6svh, 2.8rem) 1.25rem 0.75rem;
}

.dojo-scrolls {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 0.95rem;
}

.dojo-scroll {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
  min-width: 3.45rem;
  min-height: clamp(16.5rem, 30svh, 21.5rem);
  padding: 0.7rem 0.45rem;
  border: 1px solid var(--dojo-scroll-border);
  background: var(--dojo-scroll-bg);
  box-shadow:
    0 10px 20px -6px rgba(24, 18, 12, 0.24),
    inset 0 0 0 3px rgba(198, 154, 75, 0.14);
  transform-origin: center top;
  animation: dojo-scroll-sway 7.4s ease-in-out var(--sway-delay, 0s) infinite;
}

.dojo-scroll__hanger {
  position: absolute;
  top: -16px;
  width: 2px;
  height: 16px;
  background: var(--dojo-gold);
}

.dojo-scroll__bar {
  width: calc(100% + 0.75rem);
  height: 4px;
  background: var(--dojo-tang-red);
  box-shadow: inset 6px 0 0 var(--dojo-gold), inset -6px 0 0 var(--dojo-gold);
}

.dojo-scroll__bar--bottom {
  height: 4px;
  background: var(--dojo-tang-red);
  box-shadow: inset 6px 0 0 var(--dojo-gold), inset -6px 0 0 var(--dojo-gold);
}

.dojo-scroll__index {
  font-family: var(--ef-font-tech);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--dojo-tang-red);
}

.dojo-scroll__text {
  font-family: var(--ef-font-display);
  font-size: 1.15rem;
  font-weight: 800;
  letter-spacing: 0.24em;
  line-height: 1.25;
  color: var(--dojo-scroll-ink);
  text-align: center;
}

.dojo-scroll__text.is-vertical {
  writing-mode: vertical-rl;
  text-orientation: upright;
  padding-block: 0.2rem;
}

.dojo-scroll__seal {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.05rem;
  height: 1.05rem;
  border: 1px solid var(--dojo-accent);
  background: color-mix(in srgb, var(--dojo-accent) 12%, transparent);
  font-family: var(--ef-font-display);
  font-size: 9px;
  font-weight: 800;
  color: var(--dojo-accent);
}

.dojo-ding {
  width: clamp(6.6rem, 9vw, 8.2rem);
  height: auto;
  color: var(--dojo-slate);
  filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.26));
}

/* --- Center bay: Tang-Endfield plaque (匾额) + 4 recessed L4–L1 rank tablets --- */
.dojo-bay--center {
  align-items: center;
  justify-content: center;
  gap: clamp(1.65rem, 3.4svh, 2.5rem);
  padding: clamp(1.35rem, 3svh, 2.25rem) 2.25rem clamp(1.5rem, 3.2svh, 2.4rem);
}

.dojo-plaque {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.45rem;
  width: min(100%, 38rem);
  padding: clamp(1.25rem, 2.4svh, 1.75rem) 3rem;
  border: 2px solid var(--dojo-gold);
  background: var(--dojo-plaque-bg);
  color: var(--dojo-plaque-ink);
  overflow: hidden;
  box-shadow:
    0 14px 26px -8px rgba(24, 18, 12, 0.38),
    inset 0 0 0 4px rgba(198, 154, 75, 0.16);
  clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px));
}

.dojo-plaque__signal {
  position: absolute;
  top: 0;
  left: 0;
  width: 6.5rem;
  height: 3.5px;
  background: var(--dojo-accent);
}

.dojo-plaque__scan {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    112deg,
    transparent 35%,
    rgba(255, 246, 224, 0.14) 48%,
    rgba(255, 255, 255, 0.22) 51%,
    transparent 64%
  );
  transform: translateX(-125%);
  animation: dojo-plaque-sheen 7.8s ease-in-out infinite;
  pointer-events: none;
}

.dojo-plaque__fret {
  position: absolute;
  width: 14px;
  height: 14px;
  border-color: var(--dojo-gold);
  border-style: solid;
  border-width: 0;
  opacity: 0.85;
}

.dojo-plaque__fret--tl { top: 8px; left: 10px; border-top-width: 2px; border-left-width: 2px; }
.dojo-plaque__fret--tr { top: 8px; right: 18px; border-top-width: 2px; border-right-width: 2px; }
.dojo-plaque__fret--bl { bottom: 8px; left: 18px; border-bottom-width: 2px; border-left-width: 2px; }
.dojo-plaque__fret--br { bottom: 8px; right: 10px; border-bottom-width: 2px; border-right-width: 2px; }

.dojo-plaque__seal {
  position: absolute;
  right: 1.6rem;
  top: 50%;
  transform: translateY(-50%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border: 1.5px solid var(--dojo-accent);
  background: color-mix(in srgb, var(--dojo-accent) 18%, transparent);
  font-family: var(--ef-font-display);
  font-size: 0.9rem;
  font-weight: 800;
  color: var(--dojo-accent);
}

.dojo-plaque__title {
  position: relative;
  margin: 0;
  font-family: var(--ef-font-display);
  font-size: 2.9rem;
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: 0.16em;
  color: var(--dojo-plaque-ink);
}

.dojo-plaque__sub {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.85rem;
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.26em;
  color: var(--dojo-plaque-sub);
}

.dojo-plaque__rule {
  width: 2.5rem;
  height: 1px;
  background: color-mix(in srgb, var(--dojo-gold) 70%, transparent);
}

/* Four tall recessed Lingyan-style rank tablets bolted flush onto the back wall */
.dojo-ranks {
  display: grid;
  width: 100%;
  max-width: 52rem;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1.35rem;
}

.dojo-rank {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 0.55rem;
  min-height: clamp(17.5rem, 32svh, 22.5rem);
  padding: clamp(1.4rem, 2.8svh, 1.95rem) 0.85rem clamp(1.15rem, 2.2svh, 1.5rem);
  border: 1.5px solid var(--dojo-board-border);
  background: var(--dojo-board-bg);
  color: var(--dojo-board-ink);
  cursor: pointer;
  overflow: hidden;
  text-align: center;
  box-shadow:
    0 14px 24px -6px rgba(24, 18, 12, 0.36),
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    inset 0 -3px 0 rgba(0, 0, 0, 0.36);
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px));
  transition:
    border-color var(--ef-duration-fast) var(--ef-ease-standard),
    background var(--ef-duration-fast) var(--ef-ease-standard),
    box-shadow var(--ef-duration-fast) var(--ef-ease-standard),
    transform 0.24s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.dojo-rank__frame {
  position: absolute;
  inset: 7px;
  border: 1px solid rgba(198, 154, 75, 0.2);
  pointer-events: none;
}

.dojo-rank:hover {
  border-color: var(--dojo-accent);
  background: var(--dojo-board-hover);
  transform: translateY(-4px);
  box-shadow:
    0 18px 28px -6px rgba(24, 18, 12, 0.44),
    0 0 0 1px color-mix(in srgb, var(--dojo-accent) 68%, transparent);
}

.dojo-rank:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: 2px;
}

.dojo-rank.is-active {
  border-color: var(--dojo-accent);
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--dojo-accent) 18%, #262e39) 0%,
    #192029 100%
  );
  box-shadow:
    inset 0 0 0 1.5px var(--dojo-accent),
    0 16px 26px -6px color-mix(in srgb, var(--dojo-accent) 34%, transparent);
}

.dojo-rank__bar {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 4px;
  background: var(--dojo-celadon);
}

.dojo-rank.is-level-4 .dojo-rank__bar {
  background: var(--dojo-accent);
  animation: dojo-bar-pulse 3.6s ease-in-out infinite;
}

.dojo-rank.is-level-3 .dojo-rank__bar {
  background: #b8c4d4;
}

.dojo-rank.is-level-2 .dojo-rank__bar {
  background: var(--dojo-gold);
}

.dojo-rank__sheen {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    125deg,
    transparent 20%,
    rgba(255, 250, 236, 0.16) 48%,
    transparent 66%
  );
  transform: translateX(-130%);
  transition: transform 0.55s cubic-bezier(0.2, 0.7, 0.2, 1);
  pointer-events: none;
}

.dojo-rank:hover .dojo-rank__sheen {
  transform: translateX(130%);
}

.dojo-rank__emblem {
  display: inline-flex;
  width: 1.65rem;
  height: 1.65rem;
  color: #79b3ae;
}

.dojo-rank.is-level-4 .dojo-rank__emblem {
  color: var(--dojo-accent);
}

.dojo-rank.is-level-3 .dojo-rank__emblem {
  color: #c7d1df;
}

.dojo-rank.is-level-2 .dojo-rank__emblem {
  color: var(--dojo-gold);
}

.dojo-rank__code {
  font-family: var(--ef-font-display);
  font-size: 2.15rem;
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.02em;
  color: var(--dojo-board-ink);
}

.dojo-rank__label {
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--dojo-board-sub);
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.dojo-rank__divider {
  width: 62%;
  height: 1px;
  margin-block: 0.25rem;
  background: linear-gradient(90deg, transparent, rgba(198, 154, 75, 0.55), transparent);
}

.dojo-rank__avatars {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 2.55rem;
}

.dojo-rank__avatar {
  width: 2.35rem;
  height: 2.35rem;
  border-radius: 50%;
  border: 2px solid #353d4a;
  overflow: hidden;
  background: #141920;
  margin-left: -0.45rem;
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.35);
}

.dojo-rank__avatar:first-child {
  margin-left: 0;
}

.dojo-rank__avatar img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.dojo-rank__empty {
  font-family: var(--ef-font-tech);
  font-size: 0.9rem;
  color: rgba(255, 255, 255, 0.36);
}

.dojo-rank__more {
  min-height: 1.05rem;
  font-family: var(--ef-font-tech);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: var(--dojo-board-sub);
}

.dojo-rank__count {
  margin-top: auto;
  display: inline-flex;
  align-items: baseline;
  gap: 0.25rem;
  font-family: var(--ef-font-tech);
  font-size: 0.8rem;
  color: var(--dojo-board-sub);

  strong {
    font-size: 1rem;
    font-weight: 700;
    color: var(--dojo-board-ink);
  }
}

/* --- Right bay: Tang hall seal stencil + warm-white gilded palace lamp (鎏金宫灯) --- */
.dojo-bay--right {
  align-items: center;
  justify-content: space-between;
  padding: 1.8rem 1.5rem 0.5rem;
}

.dojo-stencil {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  align-self: stretch;
  gap: 0.35rem;
}

.dojo-stencil__seal {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.12rem 0.42rem;
  border: 1.5px solid var(--dojo-tang-red);
  background: color-mix(in srgb, var(--dojo-tang-red) 12%, transparent);
  font-family: var(--ef-font-display);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.12em;
  color: var(--dojo-tang-red-hi);
}

.dojo-stencil__tag {
  font-family: var(--ef-font-tech);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.2em;
  color: color-mix(in srgb, var(--ef-ink) 48%, transparent);
}

.dojo-stencil__line {
  width: 3.5rem;
  height: 2px;
  background: var(--dojo-gold);
}

/* Tang warm-white gilded palace floor lamp (盛唐鎏金暖白宫灯) */
.dojo-palace-lamp {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 4.5rem;
  margin-bottom: 0.2rem;
}

.dojo-palace-lamp__halo {
  position: absolute;
  inset: -2.2rem -3rem -1rem;
  background: radial-gradient(
    ellipse 62% 64% at 50% 54%,
    var(--dojo-lamp-halo),
    transparent 74%
  );
  animation: dojo-lantern-pulse 5.2s ease-in-out infinite;
  pointer-events: none;
}

.dojo-palace-lamp__finial {
  position: relative;
  width: 0.55rem;
  height: 0.6rem;
  background: var(--dojo-gold);
  clip-path: polygon(50% 0, 100% 60%, 75% 100%, 25% 100%, 0 60%);
}

.dojo-palace-lamp__eave {
  position: relative;
  width: 4.5rem;
  height: 0.58rem;
  background: linear-gradient(180deg, var(--dojo-tang-red-hi), var(--dojo-tang-red-lo));
  border-bottom: 1.5px solid var(--dojo-gold);
  clip-path: polygon(8% 0, 92% 0, 100% 100%, 0 100%);
}

.dojo-palace-lamp__eave--bottom {
  border-bottom: 0;
  border-top: 1.5px solid var(--dojo-gold);
  clip-path: polygon(0 0, 100% 0, 88% 100%, 12% 100%);
}

.dojo-palace-lamp__core {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 3.3rem;
  height: clamp(6rem, 11svh, 7.6rem);
  border-inline: 3px solid var(--dojo-tang-red);
  background: var(--dojo-lamp-core);
  box-shadow:
    inset 0 0 14px rgba(255, 255, 255, 0.78),
    0 0 24px var(--dojo-lamp-halo);
}

.dojo-palace-lamp__ribs {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(to right, transparent 47%, var(--dojo-tang-red) 47% 53%, transparent 53%),
    linear-gradient(to bottom, transparent 28%, var(--dojo-tang-red) 28% 33%, transparent 33% 67%, var(--dojo-tang-red) 67% 72%, transparent 72%);
}

.dojo-palace-lamp__pedestal {
  position: relative;
  width: 3.8rem;
  height: 1.15rem;
  background: linear-gradient(180deg, var(--dojo-slate-hi), var(--dojo-slate-lo));
  border-top: 2px solid var(--dojo-gold);
  box-shadow: 0 8px 14px rgba(0, 0, 0, 0.28);
}

.dojo-baseboard {
  position: relative;
  z-index: 2;
  height: 16px;
  flex-shrink: 0;
  background: linear-gradient(180deg, var(--dojo-gold) 0 1.5px, var(--dojo-slate) 1.5px 6px, var(--dojo-slate-lo) 100%);
}

/* ==========================================================================
   6. MID-ROOM GOLDEN DAYLIGHT BEAMS & FLOATING 3D DUST MOTES
   ========================================================================== */
.dojo-atmosphere {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
  pointer-events: none;
}

.dojo-sunbeam {
  position: absolute;
  top: -12%;
  bottom: -12%;
  transform-style: preserve-3d;
  pointer-events: none;
}

.dojo-sunbeam--a {
  left: 6%;
  width: 26%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--dojo-sun-strong) 42%,
    var(--dojo-sun-soft) 72%,
    transparent 100%
  );
  transform: translateZ(-160px) skewX(-28deg);
  animation: dojo-beam-drift-a 11s ease-in-out infinite;
}

.dojo-sunbeam--b {
  left: 28%;
  width: 18%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--dojo-sun-soft) 50%,
    transparent 100%
  );
  transform: translateZ(-240px) skewX(-28deg);
  animation: dojo-beam-drift-b 14s ease-in-out infinite;
}

.dojo-mote {
  position: absolute;
  left: var(--mote-x);
  top: var(--mote-y);
  width: var(--mote-size);
  height: var(--mote-size);
  border-radius: 50%;
  background: rgba(255, 250, 236, 0.72);
  transform: translateZ(var(--mote-z));
  animation: dojo-mote-rise var(--mote-dur) ease-in-out var(--mote-delay) infinite;
}

.dojo-mote.is-accent {
  background: var(--dojo-gold);
  box-shadow: 0 0 10px color-mix(in srgb, var(--dojo-gold) 70%, transparent);
}

/* --- Mobile fallback motto band (desktop displays the 3D floor inscription directly) --- */
.dojo-stage__motto-mobile {
  display: none;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding: 0.75rem var(--mfcp-gutter) 1rem;
  background: var(--dojo-wall-edge);

  p {
    margin: 0;
    font-family: var(--ef-font-tech);
    font-size: var(--ef-text-xs);
    font-weight: 700;
    letter-spacing: 0.2em;
    color: var(--dojo-motto-ink);
    text-align: center;
  }
}

.dojo-stage__motto-rule {
  width: clamp(2.25rem, 6vw, 5rem);
  height: 1px;
  background: var(--dojo-motto-rule);
}

.dojo-stage__hatch {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 9px;
  border-top: 1px solid color-mix(in srgb, var(--ef-line) 85%, transparent);
  --hatch-color: color-mix(in srgb, var(--ef-ink) 8%, transparent);
  z-index: 5;
}

/* ==========================================================================
   ANIMATIONS
   ========================================================================== */
@keyframes dojo-sun-breathe {
  0%, 100% { opacity: 0.76; }
  50% { opacity: 1; }
}

@keyframes dojo-beam-drift-a {
  0%, 100% { transform: translate3d(-14px, 0, -160px) skewX(-28deg); opacity: 0.68; }
  50% { transform: translate3d(20px, 0, -160px) skewX(-26deg); opacity: 0.96; }
}

@keyframes dojo-beam-drift-b {
  0%, 100% { transform: translate3d(18px, 0, -240px) skewX(-28deg); opacity: 0.5; }
  50% { transform: translate3d(-16px, 0, -240px) skewX(-30deg); opacity: 0.85; }
}

@keyframes dojo-floor-sweep {
  0% { top: 4%; opacity: 0; }
  12% { opacity: 0.65; }
  88% { opacity: 0.65; }
  100% { top: 96%; opacity: 0; }
}

@keyframes dojo-mote-rise {
  0% { transform: translate3d(0, 14px, var(--mote-z)); opacity: 0; }
  22% { opacity: 0.88; }
  80% { opacity: 0.72; }
  100% { transform: translate3d(16px, -82px, var(--mote-z)); opacity: 0; }
}

@keyframes dojo-scroll-sway {
  0%, 100% { transform: rotateZ(-0.8deg); }
  50% { transform: rotateZ(0.8deg); }
}

@keyframes dojo-plaque-sheen {
  0%, 74%, 100% { transform: translateX(-125%); }
  90% { transform: translateX(135%); }
}

@keyframes dojo-lantern-pulse {
  0%, 100% { opacity: 0.72; transform: scale(0.95); }
  50% { opacity: 1; transform: scale(1.06); }
}

@keyframes dojo-bar-pulse {
  0%, 100% { opacity: 0.82; }
  50% { opacity: 1; }
}

/* ==========================================================================
   RESPONSIVE
   ========================================================================== */
@media (max-width: 1120px) {
  .dojo-stage {
    --dojo-z-back: -220px;
    --dojo-z-front: 80px;
    --dojo-wall-depth: 300px;
  }

  .dojo-bays {
    grid-template-columns: minmax(11rem, 1fr) 16px minmax(0, 3.4fr) 16px minmax(6.5rem, 0.72fr);
  }

  .dojo-bay--center {
    padding: 0.9rem 1.2rem 1.1rem;
  }

  .dojo-ranks {
    gap: 0.85rem;
  }
}

@media (max-width: 860px) {
  .dojo-viewport {
    height: auto;
    perspective: none;
  }

  .dojo-room {
    position: relative;
    transform: none;
    transform-style: flat;
  }

  .dojo-ceiling,
  .dojo-wall-left,
  .dojo-wall-right,
  .dojo-floor,
  .dojo-atmosphere,
  .dojo-pillar,
  .dojo-bay--right,
  .dojo-ding {
    display: none;
  }

  .dojo-backwall {
    position: relative;
    transform: none;
    border-inline-width: 6px;
  }

  .dojo-bays {
    display: flex;
    flex-direction: column;
  }

  .dojo-bay--center {
    order: 1;
    padding: 1.5rem 1rem 1rem;
  }

  .dojo-bay--left {
    order: 2;
    padding: 0.25rem 1rem 1.5rem;
  }

  .dojo-scrolls {
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .dojo-scroll {
    flex-direction: row;
    min-width: 0;
    min-height: 0;
    padding: 0.4rem 0.7rem;
    gap: 0.45rem;
    animation: none;
  }

  .dojo-scroll__hanger,
  .dojo-scroll__bar,
  .dojo-scroll__seal {
    display: none;
  }

  .dojo-scroll__text,
  .dojo-scroll__text.is-vertical {
    writing-mode: horizontal-tb;
    font-size: var(--ef-text-xs);
    letter-spacing: 0.08em;
    padding-block: 0;
  }

  .dojo-plaque {
    padding: 0.85rem 1.25rem;
  }

  .dojo-plaque__seal {
    display: none;
  }

  .dojo-plaque__title {
    font-size: 1.85rem;
    letter-spacing: 0.08em;
  }

  .dojo-ranks {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
  }

  .dojo-rank {
    min-height: 12.25rem;
    padding: 1rem 0.6rem 0.85rem;
  }

  .dojo-rank__code {
    font-size: 1.6rem;
  }

  .dojo-stage__motto-mobile {
    display: flex;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dojo-rank,
  .dojo-rank__sheen {
    transition: none;
  }

  .dojo-tang-window__glow,
  .dojo-floor__sunpool,
  .dojo-floor__scan,
  .dojo-sunbeam,
  .dojo-mote,
  .dojo-scroll,
  .dojo-plaque__scan,
  .dojo-palace-lamp__halo,
  .dojo-rank__bar {
    animation: none;
  }
}
</style>
