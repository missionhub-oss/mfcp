<!--
Home partner wall: the fixed list, outbound links and logo sizes all live here; to change the list, edit only the array below.
Rendered by pages/index.vue; each logo's name comes from the copy table by key.
Usage: <HomePartners />
-->
<template>
  <section id="partners" class="home-partners" :aria-label="t('partners.title')">
    <div class="mfcp-container">
      <SectionTitle latin="Partners" meta="// ECOSYSTEM" :level="2">
        {{ t('partners.title') }}
      </SectionTitle>

      <!-- Each cell is fully clickable; logo width and height come from the array to avoid layout shift while loading -->
      <ul class="home-partners__grid">
        <li v-for="(partner, index) in partners" :key="partner.slug">
          <a class="home-partners__item" :href="partner.href" target="_blank" rel="noopener noreferrer">
            <span class="home-partners__index" aria-hidden="true">{{ pad(index + 1) }}</span>
            <span class="home-partners__logo">
              <img
                :src="asset(`assets/partners/${partner.file}`)"
                :data-logo="partner.slug"
                alt=""
                :width="partner.width"
                :height="partner.height"
                loading="lazy"
                :decoding="partner.decoding"
              >
            </span>
            <span class="home-partners__name">{{ t(`partners.${partner.key}`) }}</span>
          </a>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import {SectionTitle} from 'endfield-ui';

const {t} = useI18n();
const asset = useAsset();   // prefix logos under public/ with /mfcp/

// Array order is page order; file is the filename under public/assets/partners/.
// width/height are the intrinsic image sizes, used as an aspect ratio so height doesn't collapse before load.
const partners: Array<{
  key: string;
  slug: string;
  href: string;
  file: string;
  width: number;
  height: number;
  decoding?: 'async' | 'auto' | 'sync';
}> = [
  {key: 'gevico', slug: 'gevico', href: 'https://github.com/gevico', file: 'gevico.png', width: 1830, height: 600},
  {key: 'hust', slug: 'hust', href: 'https://hust.openatom.club/', file: 'hust-openatom.png', width: 753, height: 323},
  {key: 'qemucamp', slug: 'qemu-camp', href: 'https://qemu.gevico.online/', file: 'qemu-camp.png', width: 512, height: 512, decoding: 'async'},
  {key: 'ghfind', slug: 'ghfind', href: 'https://ghfind.com/', file: 'ghfind-mark.svg', width: 64, height: 64},
  {key: 'rustsbi', slug: 'rustsbi', href: 'https://rustsbi.com/#/main', file: 'rustsbi.png', width: 200, height: 200},
  {key: 'cnb', slug: 'cnb', href: 'https://cnb.cool/', file: 'cnb.png', width: 128, height: 128},
  {key: 'humanfia', slug: 'humanfia', href: 'https://humanfia.ai/', file: 'humanfia.svg', width: 96, height: 108},
  {key: 'openruyi', slug: 'openruyi', href: 'https://www.openruyi.cn/', file: 'openruyi.svg', width: 261, height: 192},
  {key: 'radxa', slug: 'radxa', href: 'https://radxa.com/community/', file: 'radxa.svg', width: 64, height: 20},
  {key: 'renesas', slug: 'renesas', href: 'https://www.renesas.com/', file: 'renesas.png', width: 1189, height: 189},
  {key: 'sifli', slug: 'sifli', href: 'https://www.sifli.com/zh-hans', file: 'sifli.png', width: 1134, height: 1134},
  {key: 'reedpilot', slug: 'reedpilot', href: 'https://www.reedpilot.com/', file: 'reedpilot.png', width: 3544, height: 3544, decoding: 'async'},
  {key: 'kubuds', slug: 'kubuds', href: 'https://kubuds.io/', file: 'kubuds.svg', width: 176, height: 100, decoding: 'async'},
  {key: 'jiachen', slug: 'jiachen', href: 'https://rv2036.org/', file: 'jiachen.svg', width: 1191, height: 1191, decoding: 'async'},
  {key: 'canaan', slug: 'canaan', href: 'https://www.kendryte.com/', file: 'canaan.png', width: 1239, height: 540, decoding: 'async'},
  {key: 'dshtui', slug: 'dsh-tui', href: 'https://dshtui.com/', file: 'dsh-tui.svg', width: 204, height: 138, decoding: 'async'},
  {key: 'dshgo', slug: 'dsh-go', href: 'https://go.dshtui.com/', file: 'dsh-go.png', width: 1254, height: 1254, decoding: 'async'},
  {key: 'spacemit', slug: 'spacemit', href: 'https://www.spacemit.com/', file: 'spacemit.svg', width: 1920, height: 523, decoding: 'async'},
  {key: 'asterinas', slug: 'asterinas', href: 'https://asterinas.github.io/', file: 'asterinas.svg', width: 430, height: 112, decoding: 'async'},
  {key: 'sipeed', slug: 'sipeed', href: 'https://sipeed.com/', file: 'sipeed.svg', width: 3000, height: 538, decoding: 'async'},
  {key: 'whulug', slug: 'whulug', href: 'https://whulug.github.io/whulug-website/', file: 'whulug.png', width: 399, height: 400, decoding: 'async'},
  {key: 'fdu', slug: 'fdu', href: 'https://github.com/FudanOpenSourceClub', file: 'fdu-openatom.png', width: 400, height: 400, decoding: 'async'},
];

// Index in the cell's top-left corner, decorative only; 02 and 03 read more like a register than 2 and 3
const pad = (value: number) => String(value).padStart(2, '0');
</script>

<style scoped lang="scss">
.home-partners {
  padding-block: clamp(3rem, 7vw, 6rem);
  border-bottom: 1px solid var(--ef-line);
}

/* --- 1px hairline flex grid: overlapping 1px cell borders so incomplete last rows center cleanly with full frames --- */
.home-partners__grid {
  --partner-cols: 5;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  margin: clamp(1.5rem, 3vw, 2.25rem) 0 0;
  padding: 1px 0 0 1px;
  list-style: none;
}

.home-partners__grid > li {
  flex: 0 0 calc((100% - 0.5px) / var(--partner-cols) + 1px);
  min-width: 0;
  margin: -1px 0 0 -1px;
}

.home-partners__item {
  position: relative;
  display: flex;
  min-width: 0;
  height: 100%;
  min-height: 9rem;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 1.25rem 0.875rem 1rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface);
  color: var(--ef-ink);
  text-decoration: none;
  transition: background-color var(--ef-duration-fast) var(--ef-ease-standard);
}

.home-partners__item:hover,
.home-partners__item:focus-visible {
  z-index: 1;
  background: var(--ef-surface-raised);
}

.home-partners__item:focus-visible {
  outline: 2px solid var(--ef-focus);
  outline-offset: -2px;
}

.home-partners__index {
  align-self: flex-start;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-micro);
  letter-spacing: 0.05em;
  color: var(--ef-ink-tertiary);
}

.home-partners__logo {
  display: flex;
  width: 100%;
  height: 3.5rem;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

/* Source logos vary wildly in size: use a fixed-height box with contain to keep the aspect ratio;
   with a fixed width, SVGs that only have a viewBox and no width/height won't collapse to 0 */
.home-partners__logo img {
  display: block;
  width: 100%;
  height: 2.75rem;
  object-fit: contain;
}

/* Square-canvas logos with wide transparent padding: scale inside the clipped logo slot so the mark reads clearly */
.home-partners__logo img[data-logo='reedpilot'] {
  width: auto;
  max-width: 100%;
  height: 9rem;
  object-fit: cover;
  object-position: 50% 49%;
}

.home-partners__logo img[data-logo='jiachen'] {
  width: auto;
  max-width: 100%;
  height: 8.5rem;
  object-fit: cover;
  object-position: 50% 50%;
}

.home-partners__logo img[data-logo='sifli'] {
  width: auto;
  max-width: 100%;
  height: 4.75rem;
  object-fit: cover;
  object-position: 50% 50%;
}

.home-partners__logo img[data-logo='dsh-tui'] {
  image-rendering: pixelated;
}

.home-partners__name {
  max-width: 100%;
  font-size: var(--ef-text-xs);
  line-height: 1.4;
  text-align: center;
  color: var(--ef-ink-secondary);
  overflow-wrap: anywhere;
  transition: color var(--ef-duration-fast) var(--ef-ease-standard);
}

.home-partners__item:hover .home-partners__name,
.home-partners__item:focus-visible .home-partners__name {
  color: var(--ef-ink);
}

/* Light/dark contrast adaptations for individual logos live in assets/scss/partner-logos.scss */
@media (max-width: 1100px) {
  .home-partners__grid {
    --partner-cols: 4;
  }
}

@media (max-width: 760px) {
  .home-partners__grid {
    --partner-cols: 2;
  }
}

@media (max-width: 640px) {
  .home-partners__item {
    min-height: 7.5rem;
    padding: 0.875rem 0.625rem;
  }

  .home-partners__logo {
    height: 2.5rem;
  }

  .home-partners__logo img {
    height: 2rem;
  }

  .home-partners__logo img[data-logo='reedpilot'] {
    height: 6.5rem;
  }

  .home-partners__logo img[data-logo='jiachen'] {
    height: 6rem;
  }

  .home-partners__logo img[data-logo='sifli'] {
    height: 3.5rem;
  }
}
</style>
