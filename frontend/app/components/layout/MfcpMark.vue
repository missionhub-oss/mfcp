<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

MFCP geometric brand mark: Endfield-style chamfered tile with irregular obsidian-and-vermilion split zones,
bold vermilion MF above and staggered crisp white CP below.
Usage: <MfcpMark />
-->
<template>
  <svg
    class="mfcp-mark"
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
  >
    <!-- Upper-left irregular obsidian-graphite zone -->
    <path
      d="M0 0H50L64 14V25L41 34L35 31L0 39Z"
      fill="#17181c"
    />
    <!-- Lower-right irregular MFCP vermilion zone -->
    <path
      d="M0 39L35 31L41 34L64 25V64H0Z"
      fill="var(--ef-action, #e84c22)"
    />
    <!-- Subtle inner hairline border so the obsidian zone stays crisp on dark topbars -->
    <path
      d="M0.75 0.75H49.7L63.25 14.3V63.25H0.75Z"
      stroke="rgba(255, 255, 255, 0.14)"
      stroke-width="1.5"
    />
    <!-- Corner spark notch echoing the 45-degree chamfer -->
    <path
      d="M55 0H64V9Z"
      fill="var(--ef-action, #e84c22)"
    />
    <!-- Top row: dominant staggered vermilion MF (M lifted, F stepped) -->
    <path
      d="M6 28V6H11.2L16.5 16L21.8 6H27V28H22.4V14.8L16.5 24.8L10.6 14.8V28Z"
      fill="var(--ef-action, #e84c22)"
    />
    <path
      d="M31.5 29V9H46.5V13.2H36.3V17H44.5V21H36.3V29Z"
      fill="var(--ef-action, #e84c22)"
    />
    <!-- Bottom row: compact right-staggered pure white CP (C lifted, P stepped) -->
    <path
      d="M23 38H37V41.8H27.2V50.2H37V54H23Z"
      fill="#ffffff"
    />
    <path
      fill-rule="evenodd"
      clip-rule="evenodd"
      d="M41.5 41H55L56.5 42.5V50.2L55 51.7H45.7V57H41.5V41ZM45.7 44.6V48.1H52.3V44.6H45.7Z"
      fill="#ffffff"
    />
  </svg>
</template>

<style scoped lang="scss">
.mfcp-mark {
  display: block;
  flex-shrink: 0;
}
</style>
