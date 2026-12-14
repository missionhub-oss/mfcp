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
              data-brand-mark="process-mission"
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
              <a
                v-for="group in qqGroups"
                :key="group.id"
                class="home-join__qq-link"
                :href="group.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>{{ t(group.labelKey) }}</span>
                <ArrowCorner :size="12" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div v-if="discordUrl" class="home-join__qq">
            <span class="home-join__qq-label">{{ t('join.discordTitle') }}</span>
            <div class="home-join__qq-links">
              <a
                class="home-join__qq-link"
                :href="discordUrl"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>{{ t('join.discord') }}</span>
                <ArrowCorner :size="12" aria-hidden="true" />
              </a>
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
import {communityUrl as defaultCommunityUrl, discordUrl as defaultDiscordUrl, repositoryUrl} from '~/utils/content';   // participant guide lives at participants/README.md in the repository

// --- Data ---
const {t, locale} = useI18n();
const {data: site} = await useSiteMeta();
const asset = useAsset();   // both local images need the /mfcp/ prefix
const communityUrl = computed(() => site.value?.communityUrl || defaultCommunityUrl);   // Feishu group invite link
const discordUrl = computed(() => site.value?.discordUrl || defaultDiscordUrl);   // Discord server invite link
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
  align-items: center;
  margin-top: 0.5rem;
}

.home-join__initiator img {
  display: block;
  width: min(100%, 15rem);
  height: auto;
}

/* --- Right column: QR card --- */
.home-join__qr {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  gap: 0.875rem;
  padding: clamp(1.25rem, 2.2vw, 1.75rem);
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
  height: 11.25rem;
  border: 1px solid var(--ef-line);
  border-radius: 4px;
  background: #ffffff;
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
  gap: 0.625rem;
  align-self: stretch;
  margin-top: 0.25rem;
  padding-top: 1rem;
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
  gap: 0.5rem;
}

.home-join__qq-link {
  display: inline-flex;
  align-items: center;
  gap: 0.3125rem;
  padding: 0.375rem 0.75rem;
  border: 1px solid var(--ef-line-strong);
  background: var(--ef-surface);
  color: var(--ef-ink);
  font-size: var(--ef-text-xs);
  font-weight: 500;
  line-height: 1.25;
  text-decoration: none;
  transition:
    border-color var(--ef-duration-fast) var(--ef-ease-standard),
    background-color var(--ef-duration-fast) var(--ef-ease-standard);
}

.home-join__qq-link:hover,
.home-join__qq-link:focus-visible {
  border-color: var(--ef-action);
  background: var(--ef-surface-muted);
}

.home-join__qq-link:focus-visible {
  outline: 2px solid var(--ef-action);
  outline-offset: 2px;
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
