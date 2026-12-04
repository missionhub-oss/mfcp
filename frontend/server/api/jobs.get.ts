// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Jobs page data: job list, company/industry facets and open job count.
Usage:
  GET /api/jobs
The returned facets render directly as filter buttons; count is the number of jobs under that option.
*/
export default defineEventHandler(async () => {
  const site = await getSite();
  // generic facet builder: aggregate by field value, with bilingual labels and job counts
  const buildFacet = (getValue: (job: any) => string | undefined,
    getLabel: (job: any) => {zh: string; en: string} | null | undefined) => {
    const counts = new Map<string, {value: string; label: {zh: string; en: string}; count: number}>();
    for (const job of site.jobs) {
      const value = getValue(job);
      if (!value) continue;   // jobs without a company/industry do not take part in that filter dimension
      if (!counts.has(value)) counts.set(value, {value, label: getLabel(job) ?? {zh: value, en: value}, count: 0});
      counts.get(value)!.count += 1;
    }
    // most jobs first; ties sort by name so build order stays identical
    return [...counts.values()].sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'zh-CN'));
  };
  return {
    jobs: site.jobs,
    facets: {
      companies: buildFacet(job => job.company, job => job.localizedCompany),
      industries: buildFacet(job => job.industry, job => job.localizedIndustry),
    },
    openCount: site.jobs.filter(job => job.status === 'open').length,   // open job count shown without JS
  };
});
