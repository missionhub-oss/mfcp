<!--
Home join section: registration copy and repository links on the left, Feishu group QR card on the right.
Rendered by pages/index.vue; the community link comes from /api/meta. This is also the last block above the footer.
Usage: <HomeJoin />
-->
<template>
  <section id="join" class="home-join" aria-labelledby="join-title">
    <!-- Full-width inverse band: light and dark themes pick opposite surface and text colors; the accent only swaps the signal color -->
    <div class="home-join__band" data-theme="inverse">
      <div class="mfcp-container home-join__grid">
        <div class="home-join__copy">
          <p class="home-join__meta">// JOIN THE PROGRAM</p>
          <h2 id="join-title" class="home-join__title">{{ t('join.title') }}</h2>
          <p class="home-join__body">{{ t('join.body') }}</p>

          <ButtonGroup align="start">
            <Button
              variant="action"
              :href="registerUrl"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>{{ t('join.register') }}</span>
              <template #icon-end><ArrowCorner /></template>
            </Button>
            <Button
              variant="control"
              :href="repositoryUrl"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ t('join.github') }}
            </Button>
          </ButtonGroup>

          <div class="home-join__initiator">
            <img
              :src="asset('assets/process-mission.png')"
              alt="Process Mission / 进程使命"
              width="310"
              height="100"
              loading="lazy"
            >
          </div>
        </div>

        <!-- QR card: Panel inherits the inverse band's surface automatically -->
        <Panel class="home-join__qr">
          <div class="home-join__qr-head">
            <span class="home-join__dot" aria-hidden="true"></span>
            <span>{{ words.qrLabel }}</span>
          </div>

          <img
            class="home-join__qr-image"
            :src="asset('assets/mfcp-feishu-group.png')"
            :alt="t('join.qrAlt')"
            width="180"
            height="180"
            loading="lazy"
          >

          <p class="home-join__qr-copy">{{ t('join.communityBody') }}</p>

          <Button
            variant="text"
            size="sm"
            :href="communityUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ t('join.community') }}
          </Button>

          <div v-if="qqGroups.length" class="home-join__qq">
            <span class="home-join__qq-label">{{ t('join.qqTitle') }}</span>
            <div class="home-join__qq-links">
              <Button
                v-for="group in qqGroups"
                :key="group.id"
                variant="text"
                size="sm"
                :href="group.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                {{ t(group.labelKey) }}
              </Button>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
// --- endfield components: button group, panel and arrow ---
import {ArrowCorner, Button, ButtonGroup, Panel} from 'endfield-ui';
import {repositoryUrl} from '~/utils/content';   // participant guide lives at participants/README.md in the repository

// --- Data ---
const {t, locale} = useI18n();
const {data: site} = await useSiteMeta();
const asset = useAsset();   // both local images need the /mfcp/ prefix
const communityUrl = computed(() => site.value?.communityUrl ?? '');   // Feishu group invite link
const qqGroups = computed(() => site.value?.qqGroups ?? []);
const registerUrl = `${repositoryUrl}/blob/main/participants/README.md`;

// The small label on the QR card is new UI copy; it follows the locale
const words = computed(() => locale.value === 'en'
  ? {qrLabel: 'Feishu group'}
  : {qrLabel: '飞书交流群'});
</script>

<style scoped lang="scss">
/* The inverse band carries its own background; outer spacing comes from the band padding */
.home-join__band {
  background: var(--ef-surface);
  color: var(--ef-ink);
  padding-block: clamp(3rem, 7vw, 6rem);
}

.home-join__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.75fr);
  gap: clamp(2rem, 5vw, 5rem);
  align-items: center;
}

/* --- Left column: title, description, two entry points, initiator mark --- */
.home-join__copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: flex-start;
  gap: clamp(1rem, 2vw, 1.5rem);
}

.home-join__meta {
  margin: 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  color: var(--ef-ink-secondary);
}

.home-join__title {
  margin: 0;
  font-family: var(--ef-font-display);
  font-size: clamp(2rem, 4vw, 3.5rem);
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;
}

.home-join__body {
  max-width: 48ch;
  margin: 0;
  font-size: var(--ef-text-lg);
  line-height: 1.7;
  color: var(--ef-ink-secondary);
}

.home-join__initiator {
  display: inline-flex;
  margin-top: 0.5rem;
  padding: 0.5rem 0.75rem;
  /* The mark is dark on a transparent background: back it with white so it stays readable in both inverse bands */
  background: var(--ef-white);
}

.home-join__initiator img {
  display: block;
  width: auto;
  max-width: min(100%, 12.5rem);
  height: auto;
}

/* --- Right column: QR card --- */
.home-join__qr {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: clamp(1rem, 2vw, 1.5rem);
  text-align: center;
}

.home-join__qr-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  align-self: stretch;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--ef-line);
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}

.home-join__dot {
  width: 0.375rem;
  height: 0.375rem;
  background: var(--ef-action);
}

.home-join__qr-image {
  display: block;
  width: 11.25rem;
  height: auto;
  padding: 0.625rem;
  background: var(--ef-white);
}

.home-join__qr-copy {
  margin: 0;
  font-size: var(--ef-text-sm);
  line-height: 1.6;
  color: var(--ef-ink-secondary);
}

.home-join__qq {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.375rem;
  align-self: stretch;
  margin-top: 0.25rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--ef-line);
}

.home-join__qq-label {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.04em;
  color: var(--ef-ink-secondary);
}

.home-join__qq-links {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.25rem 0.5rem;
}

/* --- Narrow screens: single column, QR card no longer hugs the right --- */
@media (max-width: 900px) {
  .home-join__grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .home-join__qr {
    max-width: 22rem;
  }
}

@media (max-width: 640px) {
  .home-join__title {
    font-size: clamp(1.75rem, 8vw, 2.5rem);
  }

  .home-join__body {
    font-size: var(--ef-text-base);
  }

  .home-join__qr {
    max-width: none;
  }
}
</style>
