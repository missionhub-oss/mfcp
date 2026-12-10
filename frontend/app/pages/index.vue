<!--
Home route /: stacks the five sections in order; each component reuses /api/meta on its own.
The route comes from Nuxt file routing with no registration; to change the home structure, only reorder here.
Usage: visit / or /mfcp/
-->
<template>
  <main id="main" class="mfcp-page mfcp-page--home mfcp-page--flush-bottom">
    <!-- Hero → stats → growth path → partners → join -->
    <HomeHero />
    <HomeStats />
    <HomeProgram />
    <HomePartners />
    <HomeJoin />
  </main>
</template>

<script setup lang="ts">
await useSiteMeta();   // the layout already fetched it; awaiting here guarantees complete data in the first HTML
usePageBody({page: 'home'});   // body id="top" + data-page="home"
usePageSeo({titleKey: 'meta.title', descriptionKey: 'meta.description', path: ''});   // the home canonical is the site root
</script>
