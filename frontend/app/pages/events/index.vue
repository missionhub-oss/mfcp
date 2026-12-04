<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Events route /events/: page shell + events block; schedule and replays are handled by EventsPage.
Spacing comes from the endfield app shell's .mfcp-page; legacy event styles are no longer loaded.
Usage: /events/
-->
<template>
  <main id="main" class="mfcp-page">
    <EventsPage />
  </main>
</template>

<script setup lang="ts">
usePageBody({page: 'events', className: 'events-page'});
usePageSeo({titleKey: 'meta.title.events', descriptionKey: 'events.description', path: 'events/'});
</script>
