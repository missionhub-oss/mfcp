// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Single project roadmap: the detail page takes only this roadmap and its related blogs.
Usage:
  GET /api/projects/zephyr
*/
export default defineEventHandler(async event => {
  const id = String(getRouterParam(event, 'id') ?? '');
  const site = await getSite();
  const roadmap = site.roadmaps.find(item => item.id === id);
  if (!roadmap) throw createError({statusCode: 404, statusMessage: 'Roadmap not found'});
  return {
    roadmap,
    blogs: site.blogs.filter(post => (roadmap.related_blogs ?? []).includes(post.slug)),
    groups: (site.program.taskCatalog.groups ?? []).filter(group => group.projects.includes(id)),
  };
});
