// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Static 404 page for GitHub Pages: the Nuxt generator writes it as 404.html, but browsers still load it as a normal page.
Hand /404.html to Nuxt's error page so the legacy 404 look is preserved.
Legacy home anchors (#leaderboard / #events / #contributor-*) are handled earlier by the head script in nuxt.config.
*/
export default defineNuxtPlugin(nuxtApp => {
  if (!window.location.pathname.endsWith('/404.html')) return;
  nuxtApp.runWithContext(() => showError({statusCode: 404, statusMessage: 'Page Not Found'}));
});
