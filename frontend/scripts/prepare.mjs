/*
Build-time data preparation: gathers repository content, GitHub tasks and stats into .data/site.json, and syncs static assets.
Called automatically by npm run dev / npm run build; run standalone with: node scripts/prepare.mjs.
The generated site.json is read only by Nuxt prerendering and never ships as runtime data outside the code directory.
*/

// --- Dependencies: content loaders live in scripts/lib at the repo root; the frontend does not reimplement them ---
import {cp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadProgram} from '../../scripts/lib/pages.mjs';
import {loadCommunity} from '../../scripts/lib/community.mjs';
import {loadHallOfFame} from '../../scripts/lib/hall-of-fame.mjs';
import {defaultJobsDirectory, loadJobs} from '../../scripts/lib/jobs.mjs';
import {loadBlogs} from '../../scripts/lib/blogs.mjs';
import {defaultProjectsDirectory, loadRoadmaps} from '../../scripts/lib/roadmaps.mjs';
import {loadTaskIssues, loadRepositoryStats} from '../../scripts/lib/task-stats.mjs';
import {copy, projects, communityUrl, discordUrl, qqGroups} from '../../site/content.mjs';

// --- Paths: all resolved from this file's location, so the launch directory cannot misplace outputs ---
const frontend = fileURLToPath(new URL('..', import.meta.url));
const root = resolve(frontend, '..');
const dataDirectory = join(frontend, '.data');
const publicDirectory = join(frontend, 'public');

// --- Fetch the build revision and GitHub data first; task parsing depends on both ---
const sha = execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim();   // commit SHA shown in the page footer
const [issues, repoStats] = await Promise.all([
  loadTaskIssues({token: process.env.GITHUB_TOKEN}),   // task issue list
  loadRepositoryStats({token: process.env.GITHUB_TOKEN}),   // repository info such as star count
]);
// The six content sets are independent, so load them in parallel; any failure fails the build
const [program, community, hallOfFame, jobs, blogs, roadmaps] = await Promise.all([
  loadProgram(root, {sha, issues, repoStats}),   // participants, leaderboard, task catalog
  loadCommunity(),
  loadHallOfFame(),
  loadJobs(defaultJobsDirectory),
  loadBlogs(),
  loadRoadmaps(defaultProjectsDirectory),
]);

const projectTaskStats = program.taskCatalog.projectStats;   // per-project task stats for project pages

// Claimable tasks per program year; the header picks the current year in the browser
const availableByYear = {};
for (const task of program.taskCatalog.items) {
  if (task.status !== 'available' || task.year === null) continue;
  availableByYear[task.year] = (availableByYear[task.year] ?? 0) + 1;
}

// --- Keep only the asset fields needed for rendering; path and original size are enough to build an <img> ---
const stripAsset = asset => ({src: asset.src, width: asset.width, height: asset.height, alt: asset.alt});
const cleanBlogs = blogs.map(post => ({...post, cover: stripAsset(post.cover)}));
const cleanRoadmaps = roadmaps.map(item => ({
  ...item,
  assets: (item.assets ?? []).map(stripAsset),
}));

// --- Fixed site URLs: written once in the build script; pages get them via /api/meta ---
const siteUrl = 'https://missionhub-oss.github.io/mfcp/';
const repositoryUrl = 'https://github.com/missionhub-oss/mfcp';
const repositorySlug = 'missionhub-oss/mfcp';

// --- Aggregate into one site.json whose field names match SiteData in shared/types.ts ---
const site = {
  meta: {
    sha,
    builtAt: program.builtAt,
    siteUrl,
    repositoryUrl,
    repositorySlug,
    rulesUrl: program.rulesUrl,
    rules: program.rules,
    stars: program.repository.stars,
  },
  copy,
  projects,
  communityUrl,
  discordUrl,
  qqGroups,
  community,
  hallOfFame,
  jobs,
  blogs: cleanBlogs,
  roadmaps: cleanRoadmaps,
  projectTaskStats,
  availableByYear,
  program,
};

// --- Write the main data file; the trailing newline keeps git diffs stable ---
await mkdir(dataDirectory, {recursive: true});
await writeFile(join(dataDirectory, 'site.json'), `${JSON.stringify(site)}\n`);

// --- Lightweight snapshots for profile and task pages: live browser sync reads only these, not the full site data ---
const profileIndex = {
  sha: program.sha,
  builtAt: program.builtAt,
  repositoryUrl,
  rulesUrl: program.rulesUrl,
  rules: {
    id: program.rules.id,
    year: program.rules.year,
    points: program.rules.points,
    level2: program.rules.level2,
    level3: program.rules.level3,
  },
  leaderboardCount: program.leaderboard.length,
  participants: program.participants,
};
const tasksData = {
  sha: program.sha,
  builtAt: program.builtAt,
  repositoryUrl,
  repositorySlug,
  rulesPoints: program.rules.points,
  stats: program.taskCatalog.stats,
  facets: program.taskCatalog.facets,
  groups: program.taskCatalog.groups ?? [],
  items: program.taskCatalog.items,
};
// The static site has no runtime API; shared data is written as JSON and read directly by useSiteMeta
const siteMeta = {
  meta: site.meta,
  projects: site.projects,
  communityUrl: site.communityUrl,
  discordUrl: site.discordUrl,
  qqGroups: site.qqGroups,
  community: site.community,
  rules: program.rules,
  rulesUrl: program.rulesUrl,
  stats: program.stats,
  taskStats: program.taskCatalog.stats,
  availableByYear,
  repository: program.repository,
  taskCount: program.taskCatalog.items.length,
};

// --- Output to public/ so it ships with the static site; .nojekyll stops GitHub Pages from dropping underscore directories ---
await mkdir(join(publicDirectory, 'data'), {recursive: true});
await writeFile(join(publicDirectory, 'data', 'profile-index.json'), JSON.stringify(profileIndex));
await writeFile(join(publicDirectory, 'data', 'tasks-data.json'), JSON.stringify(tasksData));
await writeFile(join(publicDirectory, 'data', 'site-meta.json'), JSON.stringify(siteMeta));
await writeFile(join(publicDirectory, '.nojekyll'), '');

// Remove the target before copying the whole directory, so files deleted at the source do not linger in public/
async function sync(source, target) {
  await rm(target, {recursive: true, force: true});
  await mkdir(join(target, '..'), {recursive: true});
  await cp(source, target, {recursive: true});
}
// Four kinds of static assets: site images, slides, blog images, job images
await sync(join(root, 'site', 'assets'), join(publicDirectory, 'assets'));
await sync(join(root, 'slides'), join(publicDirectory, 'slides'));
await sync(join(root, 'blogs', 'assets'), join(publicDirectory, 'blogs', 'assets'));
try {
  await sync(join(root, 'jobs', 'assets'), join(publicDirectory, 'jobs', 'assets'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;   // A missing job image directory is fine; other errors still propagate
}

// Project roadmaps render HTML but also keep the raw Markdown and inline images for direct reading/download.
for (const roadmap of roadmaps) {
  const target = join(publicDirectory, 'projects', roadmap.id);
  await mkdir(target, {recursive: true});
  await writeFile(join(target, 'roadmap.md'), roadmap.raw.zh);
  if (roadmap.raw.en) await writeFile(join(target, 'roadmap.en.md'), roadmap.raw.en);   // only write the English version when it exists
  for (const asset of roadmap.assets ?? []) {
    const destination = join(target, asset.src);
    await mkdir(join(destination, '..'), {recursive: true});   // images may live in subdirectories
    await cp(asset.path, destination);
  }
}

// Build log for CI: a mismatch in people or task counts shows at once that data did not load fully
const profileCount = program.participants.length;
const taskCount = program.taskCatalog.items.length;
console.log(`Prepared Nuxt data for ${profileCount} contributors and ${taskCount} tasks at ${sha}.`);
