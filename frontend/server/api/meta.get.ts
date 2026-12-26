// /api/meta: shared site data (projects, community, rules, stats) used by the layout and home page.
// Returns only the fields pages display, without exposing the whole site.json.
export default defineEventHandler(async () => {
  const site = await getSite();   // in-process cache, so repeat requests skip disk
  return {
    meta: site.meta,
    projects: site.projects,
    communityUrl: site.communityUrl,
    discordUrl: site.discordUrl,
    qqGroups: site.qqGroups,
    community: site.community,   // member count and the approximate flag
    rules: site.program.rules,
    rulesUrl: site.program.rulesUrl,
    stats: site.program.stats,   // the last three of the four home-page figures
    taskStats: site.program.taskCatalog.stats,
    availableByYear: site.availableByYear,
    repository: site.program.repository,
    taskCount: site.program.taskCatalog.items.length,
  };
});
