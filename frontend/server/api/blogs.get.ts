// /api/blogs: data source shared by blog list and detail, including bilingual fields and TOC.
export default defineEventHandler(async () => {
  const site = await getSite();
  return {blogs: site.blogs};   // already sorted by publish time at build time
});
