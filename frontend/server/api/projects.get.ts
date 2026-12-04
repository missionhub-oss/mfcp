// /api/projects: project roadmaps + per-project task stats + all blogs (for "related blogs" matching).
// Shared by list and detail pages; a detail page needs one entry, but fetching everything costs fewer requests.
export default defineEventHandler(async () => {
  const site = await getSite();
  return {
    // merge task stats into each roadmap so detail pages do not query again
    roadmaps: site.roadmaps.map(roadmap => ({
      ...roadmap,
      taskStats: site.projectTaskStats[roadmap.id] ?? {total: 0, available: 0, claimed: 0, completed: 0},
    })),
    projectTaskStats: site.projectTaskStats,
    blogs: site.blogs,
  };
});
