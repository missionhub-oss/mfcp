<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Component gallery canvas: the default layout already provides AppHeader, AppFooter and the account dialog, so they are not repeated here.
Each demo renders only the real component itself, without card frame, title, file path, description or preview strip.
When adding a shared component, set both shared: true and canvasOrder in its .demo.ts for it to be listed.
-->
<template>
  <main id="main" class="mfcp-container mfcp-page gallery-page">
    <h1 class="gallery-sr">MFCP Component Canvas</h1>
    <div class="gallery-canvas">
      <div
        v-for="demo in canvasDemos"
        :key="demo.key"
        class="gallery-item"
        :data-demo="demo.key"
      >
        <GalleryPreview :demo="demo" :variant="demo.variants[0]!" />
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import {defineComponent, h, type PropType} from 'vue';
import {sharedDemos} from '~/gallery/entries';
import {primitiveDemos} from '~/gallery/primitives';
import type {DemoVariant, GalleryData, GalleryDemo} from '~/gallery/types';

usePageBody({page: 'gallery', className: 'gallery-page'});

useHead({
  title: 'Component Canvas · MFCP',
  meta: [{name: 'robots', content: 'noindex,nofollow'}],
});

// One real record per card type is enough; prerendering writes it into the payload instead of fetching the whole site in the browser.
const {data: galleryData} = await useAsyncData<GalleryData>('mfcp-gallery-data', () => $fetch<GalleryData>('/api/gallery-samples'));

const allDemos: GalleryDemo[] = [...sharedDemos, ...primitiveDemos];

// Only components with canvasOrder go on the canvas; lower numbers sit higher.
const canvasDemos = allDemos
  .filter(demo => demo.canvasOrder != null)
  .sort((a, b) => a.canvasOrder! - b.canvasOrder!);

// --- Preview: resolve the demo's props and slots, mount the real component and render only the requested variant ---
const GalleryPreview = defineComponent({
  name: 'GalleryPreview',
  props: {
    demo: {type: Object as PropType<GalleryDemo>, required: true},
    variant: {type: Object as PropType<DemoVariant>, required: true},
  },
  setup(props) {
    return () => {
      // Card demos use function props to pick a sample record; the data is already in the payload at prerender time.
      const variantProps = props.variant.props;
      const resolvedProps = typeof variantProps === 'function'
        ? (galleryData.value ? variantProps(galleryData.value) : {})
        : (variantProps ?? {});
      const resolvedSlots = props.variant.slots
        ? Object.fromEntries(Object.entries(props.variant.slots).map(([name, slot]) => [name, () => slot()]))
        : undefined;

      return h(props.demo.component, {...resolvedProps}, resolvedSlots);
    };
  },
});
</script>

<style scoped lang="scss" src="./index.scss"></style>
