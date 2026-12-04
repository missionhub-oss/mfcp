// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Single blog post: the detail page takes only this one, keeping the whole blog collection out of the page payload.
Usage:
  GET /api/blogs/humanize-runtime-and-flow-science
*/
export default defineEventHandler(async event => {
  const slug = String(getRouterParam(event, 'slug') ?? '');
  const site = await getSite();
  const post = site.blogs.find(item => item.slug === slug);
  if (!post) throw createError({statusCode: 404, statusMessage: 'Blog post not found'});
  return {post};
});
