<!--
Home hero: tagline and two entry points on the left, a decorative "mission dossier" plate on the right (ghost wordmark + corner brackets + hatching).
Rendered by pages/index.vue; the community link and rules year come from /api/meta.
Usage: <HomeHero />
-->
<template>
  <section class="home-hero" aria-labelledby="hero-title">
    <!-- Backdrop: outlined wordmark and two hatched strips; decorative only, skipped by screen readers -->
    <div class="home-hero__backdrop" aria-hidden="true">
      <GhostText variant="outline" class="home-hero__ghost">MF</GhostText>
      <Hatch density="fine" class="home-hero__hatch home-hero__hatch--start" />
      <Hatch density="fine" class="home-hero__hatch home-hero__hatch--end" />
    </div>

    <div class="mfcp-container home-hero__grid">
      <!-- Left column: eyebrow, title, description, start/tasks buttons, community link -->
      <div class="home-hero__copy">
        <p class="home-hero__eyebrow">
          <span class="home-hero__tick" aria-hidden="true"></span>
          <span>{{ t('hero.eyebrow') }}</span>
        </p>

        <h1 id="hero-title" class="home-hero__title">
          <span class="home-hero__line">{{ t('hero.title1') }}</span>{{ ' ' }}
          <span class="home-hero__line home-hero__line--accent">{{ t('hero.title2') }}</span>
        </h1>

        <p class="home-hero__description">{{ t('hero.description') }}</p>

        <ButtonGroup align="start" class="home-hero__actions">
          <Button variant="action" size="lg" href="#join">
            <span>{{ t('hero.start') }}</span>
            <template #icon-end><ArrowCorner /></template>
          </Button>
          <!-- Task board is an internal route: pass NuxtLink to Button's as to keep client-side navigation -->
          <Button :as="NuxtLink" to="/tasks/" size="lg">
            <span>{{ t('hero.tasks') }}</span>
            <template #icon-end><ArrowCorner /></template>
          </Button>
        </ButtonGroup>

        <Button
          variant="text"
          :href="communityUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="home-hero__community"
        >
          {{ t('hero.community') }}
        </Button>
      </div>

      <!-- Right column: program dossier plate; the content is decorative, skipped by screen readers -->
      <div class="home-hero__visual" aria-hidden="true">
        <CornerBrackets size="md" class="home-hero__frame">
          <div class="home-hero__plate">
            <div class="home-hero__plate-head">
              <span>MISSION FORGE / MFCP</span>
              <span class="home-hero__status">
                <span class="home-hero__dot"></span>
                <span>{{ year }}</span>
              </span>
            </div>

            <GhostText variant="hatch" class="home-hero__mark">MF</GhostText>

            <Hatch density="mid" class="home-hero__plate-hatch" />

            <ol class="home-hero__readout">
              <li v-for="(item, index) in words.readout" :key="item">
                <span class="home-hero__readout-index">{{ pad(index + 1) }}</span>
                <span>{{ item }}</span>
              </li>
            </ol>
          </div>
        </CornerBrackets>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
// --- endfield components: hero buttons, ghost wordmark and dossier plate ---
import {NuxtLink} from '#components';
import {ArrowCorner, Button, ButtonGroup, CornerBrackets, GhostText, Hatch} from 'endfield-ui';

// --- Data: community link and rules year ship with the site data ---
const {t, locale} = useI18n();
const {data: site} = await useSiteMeta();
const communityUrl = computed(() => site.value?.communityUrl ?? '');
const year = computed(() => site.value?.meta.rules.year ?? '');

// The three dossier lines follow the locale; kept out of content.mjs so pure decoration adds no copy keys
const words = computed(() => locale.value === 'en'
  ? {readout: ['Real contributions', 'Mentor review', 'Upstream PRs']}
  : {readout: ['真实贡献', '导师评审', '上游 PR']});

// Dossier numbering: 01, 02, 03
const pad = (value: number) => String(value).padStart(2, '0');
</script>

<style scoped lang="scss">
/* --- Layout: a single bottom rule, backdrop spans the full viewport width --- */
.home-hero {
  position: relative;
  overflow: clip;
  border-bottom: 1px solid var(--ef-line);
  padding-block: clamp(3rem, 7vw, 6.5rem) clamp(3.5rem, 8vw, 7rem);
}

.home-hero__backdrop {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}

/* Wordmark sits bottom-right, oversized so it gets clipped, giving the layout a distant layer */
.home-hero__ghost {
  position: absolute;
  right: -0.06em;
  bottom: -0.16em;
  z-index: 0;
  font-size: clamp(9rem, 27vw, 24rem);
  opacity: 0.32;
}

.home-hero__hatch {
  position: absolute;
  top: 0;
  width: clamp(2.5rem, 7vw, 7rem);
  opacity: 0.7;
}

.home-hero__hatch--start {
  left: 0;
  bottom: 0;
}

.home-hero__hatch--end {
  right: 0;
  height: 55%;
}

.home-hero__grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: clamp(2rem, 5vw, 5rem);
  align-items: center;
}

/* --- Left column copy --- */
.home-hero__copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: flex-start;
  gap: clamp(1rem, 2vw, 1.5rem);
}

/* Each line enters 80ms later than the previous; endfield's global rules handle reduced motion */
.home-hero__copy > * {
  animation: ef-shift-in var(--ef-duration-slow) var(--ef-ease-exit) both;
  --shift-x: calc(var(--ef-motion-shift-lg) * -1);
}

.home-hero__copy > :nth-child(2) { animation-delay: 80ms; }
.home-hero__copy > :nth-child(3) { animation-delay: 160ms; }
.home-hero__copy > :nth-child(4) { animation-delay: 240ms; }
.home-hero__copy > :nth-child(5) { animation-delay: 320ms; }

.home-hero__eyebrow {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-sm);
  letter-spacing: 0.04em;
  color: var(--ef-ink-secondary);
}

.home-hero__tick {
  width: 1.75rem;
  height: 0.25rem;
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
  font-size: clamp(2.25rem, 4.4vw, 4rem);
  font-weight: 800;
  line-height: 1.04;
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;
}

/* Second line sits on a signal block: the block follows the theme instead of a hardcoded red or yellow */
.home-hero__line--accent {
  padding: 0.04em 0.18em 0.1em;
  background: var(--ef-action);
  color: var(--ef-on-action);
}

.home-hero__description {
  max-width: 46ch;
  margin: 0;
  font-size: var(--ef-text-lg);
  line-height: 1.7;
  color: var(--ef-ink-secondary);
}

.home-hero__actions {
  margin-top: 0.25rem;
}

.home-hero__community {
  color: var(--ef-ink);
}

.home-hero__community:hover {
  color: var(--ef-accent-ink);
}

/* --- Right column dossier plate --- */
.home-hero__visual {
  min-width: 0;
  animation: ef-fade-in var(--ef-duration-slower) var(--ef-ease-exit) 150ms both;
}

/* Corner brackets use the signal color to suggest the "current mission" */
.home-hero__frame {
  --bracket-color: var(--ef-action);
  --bracket-offset: 8px;
}

.home-hero__plate {
  position: relative;
  display: flex;
  min-height: clamp(18rem, 30vw, 26rem);
  flex-direction: column;
  gap: 1rem;
  overflow: clip;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
  padding: clamp(1rem, 2vw, 1.5rem);
}

.home-hero__plate-head {
  display: flex;
  position: relative;
  z-index: 1;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.04em;
  color: var(--ef-ink-secondary);
}

.home-hero__status {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  color: var(--ef-ink);
}

.home-hero__dot {
  width: 0.375rem;
  height: 0.375rem;
  background: var(--ef-action);
  animation: ef-breathe var(--ef-duration-slower) var(--ef-ease-emphasis) infinite;
}

.home-hero__mark {
  position: relative;
  z-index: 1;
  margin-block: auto;
  font-size: clamp(6rem, 12vw, 11rem);
}

/* Hatching sits only in the bottom-right corner instead of covering the whole plate */
.home-hero__plate-hatch {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 45%;
  height: 32%;
  opacity: 0.55;
}

.home-hero__readout {
  display: flex;
  position: relative;
  z-index: 1;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.home-hero__readout li {
  display: grid;
  grid-template-columns: 2.5rem minmax(0, 1fr);
  gap: 0.75rem;
  align-items: baseline;
  padding-block: 0.5rem;
  border-top: 1px solid var(--ef-line);
  background: var(--ef-surface-raised);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.home-hero__readout-index {
  color: var(--ef-accent-ink);
}

/* --- Narrow screens: single column, dossier plate below the copy --- */
@media (max-width: 960px) {
  .home-hero__grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .home-hero__visual {
    max-width: 32rem;
  }
}

@media (max-width: 640px) {
  .home-hero {
    padding-block: 2.25rem 2.75rem;
  }

  .home-hero__title {
    font-size: clamp(1.5rem, 7.3vw, 2.25rem);
    text-wrap: balance;
  }

  .home-hero__description {
    font-size: var(--ef-text-base);
  }

  .home-hero__hatch {
    display: none;
  }

  .home-hero__plate {
    min-height: 16rem;
  }

  .home-hero__ghost {
    opacity: 0.2;
  }
}
</style>
