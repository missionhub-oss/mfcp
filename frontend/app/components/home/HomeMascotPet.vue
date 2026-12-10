<!--
Site mascot: the Endfield Tactical Kendo MissionHub-chan desktop pet, driven by the shared runtime in utils/missionhub-pet.mjs.
Mounted in layouts/default.vue so she persists smoothly across every MFCP page in a fixed layer appended to document.body;
with contained it lives inside its own framed box instead (used by the gallery demo).
Usage: <HomeMascotPet />
-->
<template>
  <div v-if="contained" ref="host" class="home-mascot-pet" />
</template>

<script setup lang="ts">
// Extensionless, like Nuxt's own utils auto-import: Vite loads missionhub-pet.mjs and TypeScript reads missionhub-pet.d.ts.
import {createMissionHubPet, type MissionHubPetController} from '~/utils/missionhub-pet';

const props = withDefaults(defineProps<{contained?: boolean}>(), {contained: false});

const {t, locale} = useI18n();
const asset = useAsset();
const host = ref<HTMLDivElement | null>(null);
let pet: MissionHubPetController | null = null;

onMounted(() => {
  const container = props.contained ? host.value : document.body;
  if (!container) return;
  pet = createMissionHubPet(container, {
    variant: 'endfield',
    atlasUrl: asset('assets/mascot/pet-sprites-endfield.webp'),   // goes through the /mfcp/ base path
    theme: 'auto',   // follows endfield's data-theme on <html>
    size: 132,
    mobileSize: 96,
    floorOffset: 24,
    mobileFloorOffset: 16,
    zIndex: 60,   // above page content, below --ef-z-nav and --ef-z-overlay
    contained: props.contained,
    ariaLabel: t('pet.aria'),
  });
});

// The runtime keeps its own label; refresh it on every ZH ↔ EN switch.
watch(locale, () => pet?.setAriaLabel(t('pet.aria')));

onBeforeUnmount(() => {
  pet?.destroy();
  pet = null;
});
</script>

<style scoped lang="scss">
.home-mascot-pet {
  position: relative;
  overflow: hidden;
  width: 100%;
  min-height: 15rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface);
}
</style>
