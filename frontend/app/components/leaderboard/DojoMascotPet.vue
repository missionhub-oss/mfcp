<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Dojo-bound MissionHub-chan mascot living inside the 3D Tang-Endfield Open Source Dojo hall:
delegates 3D floor/wall/ceiling physics and sprite rendering to the shared mascot runtime
in lib/mascot/missionhub-room-pet.mjs.
Usage: <DojoMascotPet /> (mounted inside DojoStage.vue's overlay slot)
-->
<template>
  <div ref="hostRef" class="dojo-pet-host" :class="{'is-contained': contained}">
    <MascotBubble v-if="anchor" :anchor="anchor" :auto="!contained" />
  </div>
</template>

<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, shallowRef, watch} from 'vue';
import MascotBubble from '~/components/mascot/MascotBubble.vue';
import {createMissionHubRoomPet, type MissionHubRoomPetController} from '~/lib/mascot/missionhub-room-pet';

const props = withDefaults(defineProps<{contained?: boolean}>(), {contained: false});

const {t, locale} = useI18n();
const asset = useAsset();
const hostRef = ref<HTMLDivElement | null>(null);
const anchor = shallowRef<HTMLElement | null>(null);
let pet: MissionHubRoomPetController | null = null;

onMounted(() => {
  const host = hostRef.value;
  if (!host) return;
  pet = createMissionHubRoomPet(host, {
    variant: 'endfield',
    atlasUrl: asset('assets/mascot/pet-sprites-endfield.webp'),
    perspective: 760,
    backZ: 380,
    originYRatio: 0.41,
    size: 134,
    mobileSize: 96,
    mobileBreakpoint: 860,
    initialDepth: 0.42,
    initialPose: 'kneel',
    zIndex: 4,
    contained: props.contained,
    ariaLabel: t('pet.aria'),
  });
  anchor.value = pet.element.querySelector<HTMLElement>('.mh-room-pet__mover');
});

watch(locale, () => pet?.setAriaLabel(t('pet.aria')));

onBeforeUnmount(() => {
  pet?.destroy();
  pet = null;
});
</script>

<style scoped lang="scss">
.dojo-pet-host {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.dojo-pet-host.is-contained {
  position: relative;
  width: 100%;
  min-height: 15rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface);
}
</style>
