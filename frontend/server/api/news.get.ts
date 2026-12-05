// /api/news: data source shared by news list and detail; the list page uses the first featured item as the lead story.
export default defineEventHandler(async () => {
  const site = await getSite();
  return {news: site.news};   // order is decided by the build script; the frontend does not re-sort
});
