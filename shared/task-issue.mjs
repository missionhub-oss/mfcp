// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
GitHub Task Issue → 任务字段的纯解析规则。
服务端构建和浏览器实时同步共用这一份，避免两套规则给出不同结果。
调用示例：
  import {parseTaskIssue} from '../shared/task-issue.mjs'
  const task = parseTaskIssue(issue, {rulesPoints: [0, 10, 30, 60, 100], knownUsers})
  // bodyHtml 由调用方按自己的安全边界渲染；服务端用 sanitize-html，浏览器用 DOMParser。
*/

// --- 项目匹配表：label 优先，正文里的项目别名兜底 ---
import {projects as knownProjects} from '../site/content.mjs';
import {programYearAt} from './time.mjs';

const knownProjectIds = knownProjects.map(project => project.id);
// 每个项目编译一条正则；别名先转义再拼，避免 qemu 里的特殊字符出错
const projectMatchers = knownProjects.map(project => [
  project.id,
  new RegExp(`\\b(?:${project.aliases.map(alias => alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'i'),
]);

// 任务主题标签：按标题关键词补标签，让没写 label 的任务也能被筛到。
// projects 限制只在指定项目里生效，避免 "agent" 这类词把无关任务也标上。
export const TASK_TOPIC_TAGS = [
  {
    id: 'driver',
    label: {zh: '驱动与外设', en: 'Drivers'},
    pattern: /\b(?:driver|uart|spi|i2c|pwm|gpio|adc|saradc|rtc|watchdog|sdhci|sdio|usb|usbfs|udc|dma|gsdma|gzip|ivshmem|virtio|can|iso-?tp|pinctrl|pin\s+control|pin\s+multiplex|clock|reset|eeprom|sensor|peripheral)\b/i,
  },
  {
    id: 'board-soc',
    label: {zh: '板级与 SoC', en: 'Board & SoC'},
    pattern: /\b(?:board|soc|machine|rock\s*5b|rk3588|k230|kendryte|spacemit|k3|musepi|allwinner|t153|ch32v307|bsp|dts|devicetree|overlay)\b/i,
  },
  {
    id: 'arch-kernel',
    label: {zh: '架构与内核', en: 'Arch & Kernel'},
    pattern: /\b(?:arm64|aarch64|riscv|risc-v|x86-?64|cortex-[mar]|gic|gicv3|smp|paging|pte|kpti|isr|irq|tls|relocation|lto|fpu|tcg|vlen|vector|preempt_rt|kernel|timer|safety|iec\s*61508|queue|shell)\b/i,
  },
  {
    id: 'docs',
    label: {zh: '文档与译文', en: 'Docs & i18n'},
    pattern: /\b(?:docs?|documentation|translate|translation|zh_cn|document|readme|guide|notes?|elisa|sashiko)\b/i,
  },
  {
    id: 'testing',
    label: {zh: '测试与验证', en: 'Testing & CI'},
    pattern: /\b(?:twister|qtest|pytest|tests?|testing|coverage|difftest|regression|validate|validation|verify)\b/i,
  },
  {
    id: 'packaging',
    label: {zh: '发行版与打包', en: 'Packaging'},
    pattern: /\b(?:openruyi|package|packaging|rpm|rpmlint|yocto|recipe|layer|bitbake)\b/i,
  },
  {
    id: 'ai-flow',
    label: {zh: 'Agent 与 Flow', en: 'Agent & Flow'},
    pattern: /\b(?:flowverse|hmz|fence|coding[- ]agent|agent|cli|exec|artifact|workload|porting|blender|video|anime|epics?)\b|(?<!-)\bflows?(?!-control)\b/i,
    projects: ['humanize'],
  },
  {
    id: 'web-remote',
    label: {zh: '界面与远程', en: 'Web & Remote'},
    pattern: /\b(?:web\s+page|phones?|mobile|touch|daemon|tailscale|tunnel|pair|untrusted\s+network|screen-reader|keyboard|push\s+notification|follow\s+notifications|responsive|system\s+service)\b/i,
    projects: ['humanize'],
  },
  {
    id: 'npu-accel',
    label: {zh: '加速与仿真', en: 'NPU & Accel'},
    pattern: /\b(?:rknpu|npu|matmul|moe|gqa|mha|kv\s*cache|llm|gpu|cosim)\b/i,
  },
];

const topicTagMap = new Map(TASK_TOPIC_TAGS.map(tag => [tag.id, tag]));

// 任务状态只看两件事：是否关闭、关闭原因、有没有 assignee
export function classifyTaskStatus(issue) {
  if (issue.state === 'closed') return issue.state_reason === 'completed' ? 'completed' : 'closed';
  return issue.assignees.length > 0 ? 'claimed' : 'available';
}

// GitHub label 可能是字符串或 {name}，统一取出名字
function labelNames(issue) {
  return (issue.labels ?? []).map(label => typeof label === 'string' ? label : label.name);
}

// 注释里放着英文版本和标识，按标题找正文之前先去掉
function stripComments(body) {
  return (body ?? '').replace(/<!--[\s\S]*?-->/g, ' ');
}

// 从 Issue 正文里截取匹配标题的那一节，直到下一个同级/更高级标题为止
function extractSection(body, pattern) {
  if (!body) return '';
  const lines = body.replaceAll('\r\n', '\n').split('\n');
  let active = false;
  const collected = [];
  for (const line of lines) {
    const heading = /^#{2,4}\s+(.*)$/.exec(line.trim());
    if (heading) {
      if (active) break;
      if (pattern.test(heading[1] ?? '')) {
        active = true;
        continue;
      }
    }
    if (active) collected.push(line);
  }
  return collected.join('\n').trim();
}

// 项目归属：先看 project/<id> 标签，再看 mfcp:task 注释里的 projects，最后才去正文"项目"一节找别名
export function extractProjects(issue) {
  const names = labelNames(issue);
  const found = new Set();
  for (const name of names) {
    if (!name.startsWith('project/')) continue;
    const id = name.slice('project/'.length).toLowerCase();
    if (knownProjectIds.includes(id)) found.add(id);
  }
  if (!found.size && issue.body) {
    const section = parseTaskMetaComment(issue.body).projects
      ?? extractSection(stripComments(issue.body), /^project\b|实践项目/i);
    for (const [id, matcher] of projectMatchers) {
      if (matcher.test(section)) found.add(id);
    }
  }
  // 按项目清单的固定顺序返回，页面不用再排
  return knownProjectIds.filter(id => found.has(id));
}

// 难度只认 difficulty/level0..4 标签，没写就是 null
export function extractLevel(issue) {
  for (const name of labelNames(issue)) {
    const match = /^difficulty\/level([0-4])$/.exec(name);
    if (match) return Number(match[1]);
  }
  return null;
}

// 任务年份：有且只有一个 20xx 标签时用它，否则按创建时间归到北京时间的年度
export function extractYear(issue) {
  const years = labelNames(issue).filter(name => /^20\d{2}$/.test(name));
  if (years.length === 1) return Number(years[0]);
  if (issue.created_at) return programYearAt(issue.created_at);
  return null;
}

// 标签分两类：作者手写的 label 全保留，标题关键词只用来补最多 3 个主题标签
export const REVIEW_LABEL = 'status/needs-review';
export const needsReview = task => task.state === 'open' && task.labels.includes(REVIEW_LABEL);

export function extractTaskTags(issue, resolvedProjects = extractProjects(issue)) {
  const rawLabels = labelNames(issue);
  const tagMap = new Map();
  for (const name of rawLabels) {
    if (name === REVIEW_LABEL) continue;
    // 项目、难度、年份是结构标签，不当主题标签
    if (name.startsWith('project/') || /^difficulty\/level[0-4]$/.test(name) || /^20\d{2}$/.test(name)) continue;
    const slug = name.toLowerCase();
    if (!tagMap.has(slug)) {
      const known = topicTagMap.get(slug);
      tagMap.set(slug, {id: slug, label: known ? known.label : {zh: name, en: name}, source: 'label'});
    }
  }
  // 关键词按英文匹配，中文标题要用注释里登记的英文标题
  const titleText = taskTitleI18n(issue).en;
  for (const topic of TASK_TOPIC_TAGS) {
    if (topic.projects && !topic.projects.some(pid => resolvedProjects.includes(pid))) continue;
    if (topic.pattern.test(titleText) && !tagMap.has(topic.id)) {
      tagMap.set(topic.id, {id: topic.id, label: topic.label, source: 'topic'});
      if (tagMap.size >= 3) break;   // 最多 3 个：标签多了卡片会换行，筛选区也会失控
    }
  }
  const tagDetails = [...tagMap.values()];
  return {labels: rawLabels, tags: tagDetails.map(tag => tag.id), tagDetails};
}

// 导师：优先读 Issue 模板里的 mfcp-mentor 标记块，旧 Issue 才退回"导师"一节
export function extractMentors(body) {
  if (!body) return [];
  const mentors = new Map();
  const blockMatch = /<!--\s*mfcp-mentor:start\s*-->([\s\S]*?)<!--\s*mfcp-mentor:end\s*-->/.exec(body);
  if (blockMatch) {
    for (const match of (blockMatch[1] ?? '').matchAll(/Mentor:\s*\[@([a-z0-9-]+)\]/gi)) {
      mentors.set(match[1].toLowerCase(), match[1]);
    }
  }
  if (!mentors.size) {
    const section = extractSection(stripComments(body), /^mentor\b|导师/i);
    // 只认独立出现的 @login，跳过邮箱和机器人账号
    for (const match of section.matchAll(/(?:^|[\s(（【,，;；:：])@([a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38})\b/gi)) {
      const login = match[1];
      if (!/bot$/i.test(login) && login.toLowerCase() !== 'mfcp-progress') mentors.set(login.toLowerCase(), login);
    }
  }
  return [...mentors.values()];
}

// 把 Markdown 压成纯文本：只留人话，链接只留文字，代码块直接丢掉
function stripMarkdown(text) {
  return text
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')   // 代码块对摘要没意义
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')   // 图片只保留 alt
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')   // 链接只保留文字
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^[>*+-]\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/(^|\s)\*([^*]+)\*(?=\s|$|[.,;:!?，。；：！？])/g, '$1$2')
    .replace(/(^|\s)_([^_]+)_(?=\s|$|[.,;:!?，。；：！？])/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

// 判断是不是英文为主：非 ASCII 字符少于 20% 就按英文长度截断
function isMostlyAscii(text) {
  const nonAscii = (text.match(/[^\x00-\x7F]/g) || []).length;
  return nonAscii < text.length * 0.2;
}

// 在标点或空格处截断，避免把单词/句子切一半；找不到合适断点才硬截
function truncateClean(text, maxLength) {
  if (text.length <= maxLength) return text;
  const slice = text.slice(0, maxLength);
  const punctuation = Math.max(slice.lastIndexOf('。'), slice.lastIndexOf('；'), slice.lastIndexOf('. '), slice.lastIndexOf('，'), slice.lastIndexOf(', '));
  if (punctuation >= Math.floor(maxLength * 0.55)) return `${slice.slice(0, punctuation).trimEnd()}…`;   // 断点太靠前就宁可再找空格
  const space = slice.lastIndexOf(' ');
  if (space >= Math.floor(maxLength * 0.65)) return `${slice.slice(0, space).trimEnd()}…`;
  return `${slice.trimEnd()}…`;
}

// 从一段正文里取第一句人话，去掉链接行、上游引用行和模板占位
function cleanBriefSentence(raw) {
  if (!raw) return '';
  const lines = raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(line => line.trim())
    .filter(line => line && !/^https?:\/\//i.test(line) && !/^(?:上游源文件|upstream\s+(?:issue|source|link|pr)|参考|references?)\s*[:：]?/i.test(line));
  const joined = stripMarkdown(lines.join(' '))
    .replace(/\s*(?:上游源文件|Upstream\s+issue|Upstream\s+PR)\s*[:：]?.*$/i, '')
    .trim();
  if (!joined || joined === '_No response_' || joined === 'TBD') return '';
  const firstSentence = joined.match(/^.+?(?:。|[.!?](?=\s|$))/);
  const candidate = firstSentence ? firstSentence[0].trim() : joined;
  // 英文 120 字符、中文 84 字：都控制在卡片三行内，中文字符视觉更宽
  return truncateClean(candidate, isMostlyAscii(candidate) ? 120 : 84);
}

// 摘要优先级：问题背景 → 难度依据 → 目标 → 整篇正文，取到第一段可用的话就停
export function extractSummary(body) {
  if (!body) return '';
  const cleanedBody = stripGroupMetaSections(body.replace(/<!--[\s\S]*?-->/g, ''));
  const candidates = [
    extractSection(cleanedBody, /^overview\b|活动说明|背景与/i),
    extractSection(cleanedBody, /^background\b|问题背景/i),
    extractSection(cleanedBody, /^difficulty rationale\b|难度依据/i),
    extractSection(cleanedBody, /^goals?\b|目标与交付/i),
    cleanedBody,
  ];
  for (const candidate of candidates) {
    const clean = cleanBriefSentence(candidate);
    if (clean) return clean;
  }
  return '';
}

// 任务卡上的两个目标：优先"目标与交付"，没有就看"验收条件"
export function extractObjectives(body) {
  if (!body) return [];
  const visible = stripComments(body);
  const raw = extractSection(visible, /^goals?\b|目标与交付/i) || extractSection(visible, /^acceptance\b|验收条件/i);
  if (!raw) return [];
  const lines = raw
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\r\n/g, '\n')
    .split('\n');
  const results = [];
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (/^https?:\/\//i.test(trimmed)) continue;
    // 跳过模板里的文件树行（`src/foo.c` → 说明），那不是可展示的目标
    if (/^[-*•]?\s*`?[A-Za-z0-9_./-]+\.[a-z0-9]+`?\s*(?:→|->)/i.test(trimmed)) continue;
    const bullet = trimmed.replace(/^(?:[-*•+]|\d+[.)])\s+/, '').replace(/^\[[ xX]\]\s+/, '');
    const clean = stripMarkdown(bullet).replace(/[：:]\s*$/, '').trim();
    if (!clean || clean.length < 6 || clean === '_No response_' || clean === 'TBD') continue;
    // 目标行比摘要更短：英文 88、中文 56，保证两条能并排放下
    const limit = isMostlyAscii(clean) ? 88 : 56;
    if (trimmed.endsWith('：') || trimmed.endsWith(':')) {
      if (results.length === 0) results.push(truncateClean(clean, limit));   // 只以冒号结尾的引导句，取第一条
      continue;
    }
    const firstPart = clean.match(/^.+?(?:。|[.!?](?=\s|$))/)?.[0]?.trim() || clean;
    results.push(truncateClean(firstPart, limit));
    if (results.length >= 2) break;   // 卡片只放两条，多了会挤掉摘要
  }
  return results.slice(0, 2);
}

// 去掉 Issue 标题上的 [task] 前缀，只留人话
export function cleanTaskTitle(title, number) {
  if (!title) return `Task #${number}`;
  return title.replace(/^\[task\]\s*/i, '').trim() || title;
}

/** The issue title is Chinese and the comment holds the English one; older issues do it the other way round with `title_zh`. */
function taskTitleI18n(issue) {
  const {title_en: en, title_zh: zh} = parseTaskMetaComment(issue.body);
  const title = cleanTaskTitle(issue.title, issue.number);
  return {
    zh: zh ? cleanTaskTitle(zh, issue.number) : title,
    en: en ? cleanTaskTitle(en, issue.number) : title,
  };
}

const TASK_META_KEYS = ['title_en', 'title_zh', 'projects', 'difficulty'];
const GROUP_META_KEYS = [
  'title_en',
  'title_zh',
  'short_zh',
  'short_en',
  'category',
  'badge',
  'host',
  'host_en',
  'audience',
  'hardware',
];

function stripOuterQuotes(value) {
  if (value.length >= 2) {
    const first = value[0];
    const last = value[value.length - 1];
    if ((first === '"' && last === '"') || (first === '\'' && last === '\'')) {
      return value.slice(1, -1).trim();
    }
  }
  return value;
}

/** Task metadata from the `<!-- mfcp:task ... -->` comment: the English title, the projects and the suggested difficulty. */
export function parseTaskMetaComment(body) {
  const {links: _links, ...meta} = parseMetaComment(body, 'task', TASK_META_KEYS);
  return meta;
}

/** Group metadata from the `<!-- mfcp:group ... -->` comment, including community links. */
export function parseGroupMetaComment(body) {
  return parseMetaComment(body, 'group', GROUP_META_KEYS);
}

function parseMetaComment(body, kind, keys) {
  const result = {...Object.fromEntries(keys.map(key => [key, null])), links: []};
  if (!body) return result;
  const match = new RegExp(`<!--\\s*mfcp:${kind}\\b([\\s\\S]*?)-->`, 'i').exec(body);
  if (!match) return result;

  const lines = (match[1] ?? '').replaceAll('\r\n', '\n').split('\n');
  let inLinks = false;
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    if (inLinks) {
      const itemMatch = /^-\s+(.+)$/.exec(trimmed);
      if (itemMatch) {
        // "Chinese label | English label | URL"; the English label is optional
        const parts = itemMatch[1].split('|').map(part => part.trim());
        const href = parts.pop();
        const [label, labelEn] = parts;
        if (label && /^https?:\/\/\S+$/i.test(href)) {
          result.links.push(labelEn ? {label, labelEn, href} : {label, href});
        }
        continue;
      }
      inLinks = false;
    }

    const kvMatch = /^([a-z_]+)\s*:\s*(.*)$/i.exec(trimmed);
    if (!kvMatch) continue;
    const key = kvMatch[1].toLowerCase();
    const rawValue = stripOuterQuotes(kvMatch[2].trim());
    if (key === 'links') {
      inLinks = true;
      continue;
    }
    if (keys.includes(key) && rawValue) {
      result[key] = rawValue;
    }
  }
  return result;
}

function normalizeGroupCategory(value) {
  if (!value) return null;
  if (/joint\s+program|partner|专项合作|联合培养/i.test(value)) return 'partner';
  if (/track|技术专题/i.test(value)) return 'track';
  return null;
}

// Extract optional single-line metadata value from a named Group Issue section.
function extractGroupMetaLine(body, headingPattern) {
  if (!body) return '';
  const section = extractSection(stripComments(body), headingPattern);
  if (!section) return '';
  const firstLine = section
    .split('\n')
    .map(line => stripMarkdown(line).trim())
    .find(line => line && line !== '_No response_' && line !== 'TBD');
  return firstLine || '';
}

// Extract optional Chinese title from "### Chinese title" section in a Group Issue body.
export function extractGroupChineseTitle(body) {
  const line = extractGroupMetaLine(body, /^chinese\s+title\b|中文标题/i);
  return line ? line.replace(/^\[group\]\s*/i, '').trim() : '';
}

export function extractGroupCategory(body) {
  const line = extractGroupMetaLine(body, /^category\b|专题类型/i);
  return /joint\s+program|partner|专项合作|联合培养/i.test(line) ? 'partner' : 'track';
}

export function extractGroupShortLabel(body, fallbackI18n) {
  const line = extractGroupMetaLine(body, /^short\s+label\b|短标签/i);
  if (!line) return fallbackI18n;
  const parts = line.split('|').map(part => part.trim()).filter(Boolean);
  if (parts.length >= 2) return {zh: parts[0], en: parts[1]};
  return {zh: parts[0], en: parts[0]};
}

export function extractGroupHost(body) {
  return extractGroupMetaLine(body, /^host(?:\s+and\s+partners?)?\b|主办|合作方/i) || null;
}

const GROUP_META_HEADING = /^(?:chinese\s+title\b|中文标题|category\b|专题类型|short\s+label\b|短标签|host(?:\s+and\s+partners?)?\b|主办|合作方|year\b|任务年度|projects?\b|所属项目|mentors?\b|导师)/i;

// Strip structured Group metadata sections already rendered in badges, header and mentor bars.
function stripGroupMetaSections(body) {
  if (!body) return '';
  const lines = body.replaceAll('\r\n', '\n').split('\n');
  const kept = [];
  let skipping = false;
  for (const line of lines) {
    const heading = /^#{2,4}\s+(.*)$/.exec(line.trim());
    if (heading) {
      skipping = GROUP_META_HEADING.test(heading[1] ?? '');
    }
    if (!skipping) kept.push(line);
  }
  return kept.join('\n').trim();
}

// 去掉 Group Issue 标题上的 [group] 前缀
export function cleanGroupTitle(title, number) {
  if (!title) return `Group #${number}`;
  return title.replace(/^\[group\]\s*/i, '').trim() || title;
}

/**
 * 把一个 GitHub Task Issue 解析成任务字段；正文 HTML 由调用方渲染。
 * @param {any} issue GitHub Issue
 * @param {{rulesPoints?: number[], repositoryUrl?: string, knownUsers?: Map<string, {id: number|null, login: string}>}} [options]
 * @returns {Record<string, any>}
 */
export function parseTaskIssue(issue, {
  rulesPoints = [],   // 等级 → XP，来自当前年度规则
  repositoryUrl = 'https://github.com/missionhub-oss/mfcp',
  knownUsers = new Map(),   // login → 参与者，用来换成稳定头像
} = {}) {
  // 先算结构字段，后面拼返回对象时不再重复解析
  const status = classifyTaskStatus(issue);
  const level = extractLevel(issue);
  const xp = level !== null && Array.isArray(rulesPoints) ? rulesPoints[level] ?? null : null;   // 没定级就没有 XP
  const year = extractYear(issue);
  const projects = extractProjects(issue);
  const {labels, tags, tagDetails} = extractTaskTags(issue, projects);
  const mentors = extractMentors(issue.body ?? '');
  // 导师头像：优先用参与者名单里的 GitHub id，查不到再走 login 头像接口
  const mentorDetails = mentors.map(login => {
    const known = knownUsers.get(login.toLowerCase());
    const id = known?.id ?? null;
    const resolvedLogin = known?.login ?? login;
    return {
      id,
      login: resolvedLogin,
      avatarUrl: id ? `https://avatars.githubusercontent.com/u/${id}?s=64` : `https://github.com/${encodeURIComponent(resolvedLogin)}.png?size=64`,
      url: `https://github.com/${encodeURIComponent(resolvedLogin)}`,
    };
  });
  const url = issue.html_url || `${repositoryUrl}/issues/${issue.number}`;
  // assignee 只给展示需要的四个字段，API 少传的用兜底地址补齐
  const assignees = issue.assignees.map(person => ({
    id: person.id,
    login: person.login ?? `user-${person.id}`,
    avatarUrl: person.avatar_url || `https://avatars.githubusercontent.com/u/${person.id}?s=64`,
    url: person.html_url || (person.login ? `https://github.com/${person.login}` : repositoryUrl),
  }));
  // 作者可能被删除，这时返回 null，页面不显示作者块
  const author = issue.user?.id ? {
    id: issue.user.id,
    login: issue.user.login ?? `user-${issue.user.id}`,
    avatarUrl: issue.user.avatar_url || `https://avatars.githubusercontent.com/u/${issue.user.id}?s=64`,
    url: issue.user.html_url || (issue.user.login ? `https://github.com/${issue.user.login}` : repositoryUrl),
  } : null;

  return {
    number: issue.number,
    title: issue.title ?? `Task #${issue.number}`,
    displayTitle: cleanTaskTitle(issue.title, issue.number),
    titleI18n: taskTitleI18n(issue),
    url,
    state: issue.state,
    stateReason: issue.state_reason ?? null,
    status,
    level,
    xp,
    year,
    projects,
    labels,
    tags,
    tagDetails,
    assignees,
    mentors,
    mentorDetails,
    author,
    comments: issue.comments ?? 0,
    createdAt: issue.created_at ?? null,
    updatedAt: issue.updated_at ?? null,
    closedAt: issue.closed_at ?? null,
    summary: extractSummary(issue.body ?? ''),
    objectives: extractObjectives(issue.body ?? ''),
    groupNumber: typeof issue.parent_number === 'number' ? issue.parent_number : null,
    groupTitle: null,
    groupTitleI18n: null,
    groupShortLabelI18n: null,
    groupCategory: null,
    groupOrder: null,
    blockedBy: [],
    blocking: [],
    isBlocked: false,
  };
}

/**
 * Parse a GitHub Group Issue into base group metadata; child tasks and progress are attached by buildTaskCatalog.
 * @param {any} issue GitHub Group Issue
 * @param {{repositoryUrl?: string, knownUsers?: Map<string, {id: number|null, login: string}>}} [options]
 * @returns {Record<string, any>}
 */
export function parseGroupIssue(issue, {
  repositoryUrl = 'https://github.com/missionhub-oss/mfcp',
  knownUsers = new Map(),
} = {}) {
  const year = extractYear(issue);
  const projects = extractProjects(issue);
  const labels = labelNames(issue);
  const mentors = extractMentors(issue.body ?? '');
  const mentorDetails = mentors.map(login => {
    const known = knownUsers.get(login.toLowerCase());
    const id = known?.id ?? null;
    const resolvedLogin = known?.login ?? login;
    return {
      id,
      login: resolvedLogin,
      avatarUrl: id ? `https://avatars.githubusercontent.com/u/${id}?s=64` : `https://github.com/${encodeURIComponent(resolvedLogin)}.png?size=64`,
      url: `https://github.com/${encodeURIComponent(resolvedLogin)}`,
    };
  });
  const url = issue.html_url || `${repositoryUrl}/issues/${issue.number}`;
  const author = issue.user?.id ? {
    id: issue.user.id,
    login: issue.user.login ?? `user-${issue.user.id}`,
    avatarUrl: issue.user.avatar_url || `https://avatars.githubusercontent.com/u/${issue.user.id}?s=64`,
    url: issue.user.html_url || (issue.user.login ? `https://github.com/${issue.user.login}` : repositoryUrl),
  } : null;

  const body = issue.body ?? '';
  const meta = parseGroupMetaComment(body);
  const hasPartnerLabel = labels.some(name => name.toLowerCase() === 'group/partner');
  const displayTitle = cleanGroupTitle(issue.title, issue.number);
  const commentTitleZh = meta.title_zh ? meta.title_zh.replace(/^\[group\]\s*/i, '').trim() : '';
  const titleZh = commentTitleZh || extractGroupChineseTitle(body) || displayTitle;
  const titleI18n = {zh: titleZh, en: meta.title_en ? cleanGroupTitle(meta.title_en, issue.number) : displayTitle};
  const category = normalizeGroupCategory(meta.category)
    ?? (hasPartnerLabel ? 'partner' : extractGroupCategory(body));
  const shortLabelI18n = (meta.short_zh || meta.short_en)
    ? {zh: meta.short_zh || titleI18n.zh, en: meta.short_en || titleI18n.en}
    : extractGroupShortLabel(body, titleI18n);
  const badge = meta.badge || null;
  const host = meta.host || extractGroupHost(body) || null;
  const audience = meta.audience || null;
  const hardware = meta.hardware || null;
  const communityLinks = meta.links;

  return {
    number: issue.number,
    title: issue.title ?? `Group #${issue.number}`,
    displayTitle,
    titleI18n,
    shortLabelI18n,
    category,
    badge,
    host,
    hostI18n: host ? {zh: host, en: meta.host_en || host} : null,
    audience,
    hardware,
    communityLinks,
    url,
    state: issue.state,
    year,
    projects,
    labels,
    mentors,
    mentorDetails,
    author,
    comments: issue.comments ?? 0,
    createdAt: issue.created_at ?? null,
    updatedAt: issue.updated_at ?? null,
    closedAt: issue.closed_at ?? null,
    summary: extractSummary(body),
    subIssueNumbers: Array.isArray(issue.sub_issue_numbers)
      ? issue.sub_issue_numbers.filter(num => typeof num === 'number')
      : [],
  };
}

export {knownProjectIds, projectMatchers};   // 导出给客户端实时同步复用，避免再编译一遍正则
