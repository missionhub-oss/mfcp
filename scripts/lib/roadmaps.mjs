// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import {access, lstat, readFile, realpath} from 'node:fs/promises';
import {relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import matter from 'gray-matter';
import {Marked} from 'marked';
import sanitizeHtml from 'sanitize-html';
import escapeHtml from 'escape-html';
import {imageSize} from 'image-size';
import {z} from 'zod';
import {projects as knownProjects} from '../../site/content.mjs';

const rootDirectory = fileURLToPath(new URL('../../', import.meta.url));
export const defaultProjectsDirectory = resolve(rootDirectory, 'projects');
const repositoryBlobBase = 'https://github.com/missionhub-oss/mfcp/blob/main/';

const knownProjectIds = knownProjects.map(project => project.id);
const knownProjectMap = new Map(knownProjects.map(project => [project.id, project]));

function resolveRoadmapHref(rawHref, projectId) {
  const href = String(rawHref ?? '').trim();
  if (!href || href.startsWith('#') || /^(?:https?:|mailto:)/i.test(href)) return href;
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//')) return '';

  const [pathPart, hashPart = ''] = href.split('#', 2);
  const [cleanPath, queryPart = ''] = pathPart.split('?', 2);
  if (!cleanPath) return hashPart ? `#${hashPart}` : '';

  const baseDir = resolve(rootDirectory, 'projects', projectId);
  const absTarget = resolve(baseDir, cleanPath);
  const repoRel = relative(rootDirectory, absTarget).split(sep).join('/');
  if (!repoRel || repoRel.startsWith('..')) return '';

  const query = queryPart ? `?${queryPart}` : '';
  const hash = hashPart ? `#${hashPart}` : '';
  if (repoRel === 'tasks') return `../../tasks/${query}${hash}`;
  const blogMatch = /^blogs\/([a-z0-9-]+?)(?:\.en)?\.md$/i.exec(repoRel);
  if (blogMatch) return `../../blogs/${blogMatch[1]}/${hash}`;
  const roadmapMatch = /^projects\/([a-z0-9-]+)\/roadmap(?:\.en)?\.md$/i.exec(repoRel);
  if (roadmapMatch && knownProjectMap.has(roadmapMatch[1])) return `../${roadmapMatch[1]}/${hash}`;
  return `${repositoryBlobBase}${repoRel}${hash}`;
}

const httpUrl = z.url().refine(value => {
  const {protocol} = new URL(value);
  return protocol === 'http:' || protocol === 'https:';
}, {message: 'Roadmap links must use http or https.'});

const linkItemSchema = z.strictObject({
  label: z.string().min(1),
  url: httpUrl,
});

const safeQuery = z.string().min(1).refine(
  value => /^[a-zA-Z0-9_=&%-]+$/.test(value),
  {message: 'Task query must be a valid URL query string.'},
);

const taskTagSchema = z.strictObject({
  label: z.string().min(1),
  query: safeQuery,
});

const stageSchema = z.strictObject({
  level: z.string().min(1),
  name: z.string().min(1),
  focus: z.string().min(1),
  task_query: safeQuery.optional(),
});

const schema = z.strictObject({
  id: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  summary: z.string().min(1),
  updated_at: z.iso.date(),
  upstream_repos: z.array(linkItemSchema).min(1),
  quick_links: z.array(linkItemSchema).min(1),
  task_tags: z.array(taskTagSchema).default([]),
  stages: z.array(stageSchema).default([]),
  related_blogs: z.array(z.string().min(1)).default([]),
});

function rejectExecutableFrontMatter() {
  throw new Error('Roadmap front matter must use YAML.');
}

function estimateReadingMinutes(markdown, language = 'zh') {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1');
  const cjkCount = (plain.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const latinWords = (plain.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9_+-]+/g) ?? []).length;
  if (language === 'en') return Math.max(1, Math.ceil(latinWords / 230));
  return Math.max(1, Math.ceil((cjkCount + latinWords) / 450));
}

function plainTextFromTokens(tokens = []) {
  let result = '';
  for (const token of tokens) {
    if (token.tokens) result += plainTextFromTokens(token.tokens);
    else if (typeof token.text === 'string') result += token.text;
  }
  return result.trim();
}

const allowedImageTypes = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'avif']);

function assetPath(href, projectDirectory) {
  if (/[?#]/.test(href)) throw new Error(`Roadmap images must use a local asset path: ${href}`);
  const path = resolve(projectDirectory, href);
  const publicPath = relative(projectDirectory, path).split(sep).join('/');
  if (!publicPath.startsWith('assets/') || publicPath.includes('..')) {
    throw new Error(`Roadmap image is outside project assets: ${href}`);
  }
  return {path, src: publicPath};
}

async function parseRoadmapFile(filePath, {projectId, projectDirectory, image, idPrefix, language}) {
  const raw = await readFile(filePath, 'utf8');
  const parsed = matter(raw, {engines: {javascript: rejectExecutableFrontMatter, js: rejectExecutableFrontMatter}});
  const metadata = schema.parse(parsed.data);
  if (metadata.id !== projectId) {
    throw new Error(`Roadmap id mismatch in ${filePath}: expected ${projectId}, got ${metadata.id}`);
  }
  if (!parsed.content.trim()) throw new Error(`Roadmap content is empty: ${filePath}`);

  const images = new Map();
  const toc = [];
  let headingIndex = 0;
  const markdown = new Marked({gfm: true});
  const tokens = markdown.lexer(parsed.content);
  const imageSources = new Set();
  markdown.walkTokens(tokens, token => {
    if (token.type === 'image') imageSources.add(token.href);
    if (token.type === 'heading' && token.depth === 1) {
      throw new Error(`Put the roadmap title in front matter: ${filePath}`);
    }
  });
  for (const href of imageSources) images.set(href, await image(href, projectDirectory));

  const calloutLabels = {
    note: language === 'en' ? 'Note' : '说明',
    tip: language === 'en' ? 'Tip' : '实用提示',
    important: language === 'en' ? 'Important' : '重要规则',
    warning: language === 'en' ? 'Warning' : '避坑提示',
    caution: language === 'en' ? 'Caution' : '红线警示',
  };

  markdown.use({renderer: {
    heading({tokens, depth}) {
      const body = this.parser.parseInline(tokens);
      if (depth === 2 || depth === 3) {
        headingIndex += 1;
        const id = `${idPrefix}${headingIndex}`;
        if (depth === 2) toc.push({id, text: plainTextFromTokens(tokens)});
        return `<h${depth} id="${id}">${body}</h${depth}>`;
      }
      return `<h${depth}>${body}</h${depth}>`;
    },
    paragraph({tokens}) {
      let hasImage = false;
      markdown.walkTokens(tokens, token => {if (token.type === 'image') hasImage = true;});
      const body = this.parser.parseInline(tokens);
      return hasImage ? `<div class="roadmap-media">${body}</div>` : `<p>${body}</p>`;
    },
    blockquote({tokens}) {
      const inner = this.parser.parse(tokens);
      const solo = /^\s*<p>\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*<\/p>([\s\S]*)$/i.exec(inner);
      if (solo) {
        const kind = solo[1].toLowerCase();
        return `<blockquote class="roadmap-callout is-${kind}"><p class="roadmap-callout-title">${calloutLabels[kind]}</p>${solo[2]}</blockquote>`;
      }
      const inline = /^\s*<p>\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:<br\s*\/?>|\s+)([\s\S]*)$/i.exec(inner);
      if (inline) {
        const kind = inline[1].toLowerCase();
        return `<blockquote class="roadmap-callout is-${kind}"><p class="roadmap-callout-title">${calloutLabels[kind]}</p><p>${inline[2]}</blockquote>`;
      }
      return `<blockquote>${inner}</blockquote>`;
    },
    table(token) {
      const headerCells = token.header.map(cell => `<th>${this.parser.parseInline(cell.tokens)}</th>`).join('');
      const bodyRows = token.rows.map(row => `<tr>${row.map(cell => `<td>${this.parser.parseInline(cell.tokens)}</td>`).join('')}</tr>`).join('');
      return `<div class="roadmap-table-scroll"><table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table></div>`;
    },
    image({href, text}) {
      const asset = images.get(href);
      if (!asset) throw new Error(`Unknown roadmap image: ${href}`);
      const alt = escapeHtml(text);
      return `<img src="${escapeHtml(asset.src)}" alt="${alt}" width="${asset.width}" height="${asset.height}" loading="lazy" decoding="async">`;
    },
  }});

  const allowedHeadingId = new RegExp(`^${idPrefix}\\d+$`);
  const html = sanitizeHtml(markdown.parser(tokens), {
    allowedTags: sanitizeHtml.defaults.allowedTags.filter(tag => tag !== 'h1').concat(['img', 'input', 'details', 'summary']),
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel'],
      img: ['src', 'alt', 'width', 'height', 'loading', 'decoding'],
      code: ['class'],
      div: ['class'],
      blockquote: ['class'],
      p: ['class'],
      h2: ['id'],
      h3: ['id'],
      input: ['type', 'checked', 'disabled'],
    },
    allowedSchemes: ['https', 'http', 'mailto'],
    allowProtocolRelative: false,
    transformTags: {
      h2: (tagName, attributes) => {
        const next = {...attributes};
        if (!allowedHeadingId.test(String(next.id ?? ''))) delete next.id;
        return {tagName, attribs: next};
      },
      h3: (tagName, attributes) => {
        const next = {...attributes};
        if (!allowedHeadingId.test(String(next.id ?? ''))) delete next.id;
        return {tagName, attribs: next};
      },
      a: (tagName, attributes) => {
        const resolved = resolveRoadmapHref(attributes.href, projectId);
        if (!resolved) return {tagName: 'span', attribs: {}};
        if (resolved.startsWith('#')) return {tagName, attribs: {...attributes, href: resolved}};
        if (resolved.startsWith('../') || resolved.startsWith('../../')) {
          return {tagName, attribs: {...attributes, href: resolved}};
        }
        return {tagName, attribs: {...attributes, href: resolved, target: '_blank', rel: 'noopener noreferrer'}};
      },
      input: (tagName, attributes) => {
        if (attributes.type !== 'checkbox') return {tagName: 'span', attribs: {}};
        const next = {type: 'checkbox', disabled: 'disabled'};
        if ('checked' in attributes) next.checked = 'checked';
        return {tagName, attribs: next};
      },
    },
  });

  const minutes = estimateReadingMinutes(parsed.content, language);
  return {metadata, raw, html, toc, minutes, assets: [...images.values()]};
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

export async function loadRoadmaps(projectsDirectory = defaultProjectsDirectory) {
  const directory = resolve(projectsDirectory);
  const assets = new Map();

  async function image(href, projectDirectory) {
    const {path, src} = assetPath(href, projectDirectory);
    if (!assets.has(path)) {
      const stat = await lstat(path);
      if (!stat.isFile() || stat.isSymbolicLink()) {
        throw new Error(`Roadmap image must be a regular non-symlink file: ${href}`);
      }
      const realAssetsRoot = await realpath(resolve(projectDirectory, 'assets'));
      const realImagePath = await realpath(path);
      const relReal = relative(realAssetsRoot, realImagePath).split(sep).join('/');
      if (!relReal || relReal.startsWith('..')) {
        throw new Error(`Roadmap image escapes project assets directory: ${href}`);
      }
      const buffer = await readFile(path);
      const {width, height, type} = imageSize(buffer);
      if (!width || !height || !allowedImageTypes.has(String(type || '').toLowerCase())) {
        throw new Error(`Unsupported or invalid roadmap image (${type || 'unknown'}): ${href}`);
      }
      assets.set(path, {path, src, width, height});
    }
    return assets.get(path);
  }

  const roadmaps = [];
  for (const id of knownProjectIds) {
    const projectDirectory = resolve(directory, id);
    const zhPath = resolve(projectDirectory, 'roadmap.md');
    const enPath = resolve(projectDirectory, 'roadmap.en.md');
    const hasZh = await exists(zhPath);
    const hasEn = await exists(enPath);
    if (!hasZh) {
      if (hasEn) throw new Error(`English roadmap translation has no base roadmap: projects/${id}/roadmap.en.md`);
      throw new Error(`Missing project roadmap: projects/${id}/roadmap.md`);
    }

    const zh = await parseRoadmapFile(zhPath, {
      projectId: id,
      projectDirectory,
      image,
      idPrefix: 'section-',
      language: 'zh',
    });
    const en = hasEn
      ? await parseRoadmapFile(enPath, {
        projectId: id,
        projectDirectory,
        image,
        idPrefix: 'en-section-',
        language: 'en',
      })
      : null;

    const projectInfo = knownProjectMap.get(id);
    const usedAssets = new Map();
    for (const asset of [...zh.assets, ...(en?.assets ?? [])]) {
      usedAssets.set(asset.src, asset);
    }
    roadmaps.push({
      id,
      name: projectInfo.name,
      ...zh.metadata,
      html: zh.html,
      toc: zh.toc,
      assets: [...usedAssets.values()],
      raw: {
        zh: zh.raw,
        en: en ? en.raw : null,
      },
      en: en ? {
        title: en.metadata.title,
        subtitle: en.metadata.subtitle,
        summary: en.metadata.summary,
        upstream_repos: en.metadata.upstream_repos,
        quick_links: en.metadata.quick_links,
        task_tags: en.metadata.task_tags,
        stages: en.metadata.stages,
        html: en.html,
        toc: en.toc,
        minutes: en.minutes,
      } : null,
      localizedTitle: {zh: zh.metadata.title, en: en ? en.metadata.title : zh.metadata.title},
      localizedSubtitle: {zh: zh.metadata.subtitle, en: en ? en.metadata.subtitle : zh.metadata.subtitle},
      localizedSummary: {zh: zh.metadata.summary, en: en ? en.metadata.summary : zh.metadata.summary},
      readingTime: {
        zh: `约 ${zh.minutes} 分钟阅读`,
        en: `${en ? en.minutes : zh.minutes} min read`,
      },
    });
  }

  return roadmaps;
}
