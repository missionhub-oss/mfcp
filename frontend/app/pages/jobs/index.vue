<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
SPDX-License-Identifier: MIT

Jobs list route /jobs/: page shell + job list; filtering and cards are delegated to JobsIndex.
Usage: /jobs/
-->
<template>
  <main id="main">
    <div class="mfcp-container mfcp-page">
      <JobsIndex />
    </div>
  </main>
</template>

<script setup lang="ts">
usePageBody({page: 'jobs', className: 'jobs-page'});
usePageSeo({titleKey: 'meta.title.jobs', descriptionKey: 'jobs.description', path: 'jobs/'});
</script>
