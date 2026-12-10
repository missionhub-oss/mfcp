// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Single job: the detail page takes only this one.
Usage:
  GET /api/jobs/linux-bsp-engineer
*/
export default defineEventHandler(async event => {
  const slug = String(getRouterParam(event, 'slug') ?? '');
  const site = await getSite();
  const job = site.jobs.find(item => item.slug === slug);
  if (!job) throw createError({statusCode: 404, statusMessage: 'Job not found'});
  return {job};
});
