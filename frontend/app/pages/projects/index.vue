<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Project index route /projects/: page shell + project roadmap entries.
Usage: /projects/
-->
<template>
  <main id="main">
    <div class="mfcp-container mfcp-page">
      <ProjectsIndex />
    </div>
  </main>
</template>

<script setup lang="ts">
usePageBody({page: 'projects', className: 'projects-page'});
usePageSeo({titleKey: 'meta.title.projects', descriptionKey: 'projects.description', path: 'projects/'});
</script>
