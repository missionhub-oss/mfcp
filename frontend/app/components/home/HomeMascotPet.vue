<!--
Site mascot: the Endfield Tactical Kendo MissionHub-chan desktop pet, driven by the shared runtime in lib/mascot/missionhub-pet.mjs.
Mounted in layouts/default.vue so she persists smoothly across MFCP pages in a fixed layer appended to document.body;
with contained it lives inside its own framed box instead (used by the gallery demo).
Her speech bubble gives a random short tip for the current page; compact makes her smaller on dense pages.
Usage: <HomeMascotPet /> or <HomeMascotPet compact />
-->
<template>
  <div v-if="contained" ref="host" class="home-mascot-pet" />
  <MascotBubble v-if="anchor" :anchor="anchor" :auto="!contained" @speak="greet" />
</template>

<script setup lang="ts">
// Extensionless import so Vite loads missionhub-pet.mjs and TypeScript reads missionhub-pet.d.ts.
import MascotBubble from '~/components/mascot/MascotBubble.vue';
import {createMissionHubPet, type MissionHubPetController} from '~/lib/mascot/missionhub-pet';

const props = withDefaults(defineProps<{contained?: boolean; compact?: boolean}>(), {contained: false, compact: false});

const {t, locale} = useI18n();
const asset = useAsset();
const host = ref<HTMLDivElement | null>(null);
const anchor = shallowRef<HTMLElement | null>(null);
let pet: MissionHubPetController | null = null;

// Waves as she starts to speak, unless she is already busy jumping, striking or being dragged
function greet() {
  if (pet && ['idle', 'sleep', 'stroll'].includes(pet.getState().state)) pet.trigger('wave');
}

onMounted(() => {
  const container = props.contained ? host.value : document.body;
  if (!container) return;
  pet = createMissionHubPet(container, {
    variant: 'endfield',
    atlasUrl: asset('assets/mascot/pet-sprites-endfield.webp'),   // goes through the /mfcp/ base path
    theme: 'auto',   // follows endfield's data-theme on <html>
    size: props.compact ? 96 : 132,
    mobileSize: props.compact ? 76 : 96,
    floorOffset: 24,
    mobileFloorOffset: 16,
    zIndex: 60,   // above page content, below --ef-z-nav and --ef-z-overlay
    contained: props.contained,
    ariaLabel: t('pet.aria'),
  });
  anchor.value = pet.element.querySelector<HTMLElement>('.mh-pet-mover');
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
