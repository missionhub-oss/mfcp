// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Gallery sample data: gives design tools one real record per card type without loading whole site collections.
Usage: /api/gallery-samples
*/
import {getSite} from '../utils/data';

export default defineEventHandler(async () => {
  const site = await getSite();
  const leaderboard = site.program.leaderboard;

  return {
    site: {
      meta: site.meta,
      projects: site.projects,
      community: site.community,
      communityUrl: site.communityUrl,
      stats: site.program.stats,
      rulesUrl: site.program.rulesUrl,
      hallOfFame: site.hallOfFame,
    },
    leaderboard: leaderboard.slice(0, 2),
    tasks: site.program.taskCatalog.items.slice(0, 6),
    news: site.news.slice(0, 1),
    blogs: site.blogs.slice(0, 1),
    jobs: site.jobs.slice(0, 1),
    projects: site.roadmaps.slice(0, 1),
    events: {
      collection_url: site.events.collection_url,
      replays: site.events.replays.slice(0, 1),
    },
    profile: site.program.participants[0] ?? null,
  };
});
