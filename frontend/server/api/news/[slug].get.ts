// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Single news article: the detail page takes only this one, so all news is not crammed into every page.
Usage:
  GET /api/news/2026-11-14-beijing-meetup
*/
export default defineEventHandler(async event => {
  const slug = String(getRouterParam(event, 'slug') ?? '');
  const site = await getSite();
  const article = site.news.find(item => item.slug === slug);
  if (!article) throw createError({statusCode: 404, statusMessage: 'News article not found'});
  return {article};
});
