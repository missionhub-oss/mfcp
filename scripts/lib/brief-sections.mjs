// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Splits sanitized task/group Markdown HTML by top-level <h3> headings into themed briefing card sections.
Preserves every original <h3> element, attribute and order verbatim for accessibility and E2E assertions.
*/

import {load} from 'cheerio';

const SECTION_RULES = [
  {kind: 'background', match: /^(?:问题背景|背景与专题总目标|背景|活动说明|专题说明|background|about)/i},
  {kind: 'goals', match: /^(?:目标与交付内容|任务目标|目标|交付|实现目标|goals?|deliverables?|objectives?)/i},
  {kind: 'acceptance', match: /^(?:验收条件|验收标准|验收|acceptance)/i},
  {kind: 'requirements', match: /^(?:实践条件|前置条件|难度依据|时间安排|硬件|prerequisites?|difficulty|schedule|hardware)/i},
  {kind: 'references', match: /^(?:参考资料|参考|相关链接|references?|resources?|links?)/i},
  {kind: 'contact', match: /^(?:导师|交流群|每周交流会|联系方式|mentor|community|meetings?|contact)/i},
];

function classifyHeading(text) {
  const normalized = String(text ?? '').replace(/\s+/g, ' ').trim();
  for (const rule of SECTION_RULES) {
    if (rule.match.test(normalized)) return rule.kind;
  }
  return 'general';
}

export function splitBriefSections(html) {
  const source = String(html ?? '').trim();
  if (!source) return [];

  const $ = load(source, {}, false);
  const nodes = $.root().contents().toArray();
  const sections = [];
  let current = null;

  function flush() {
    if (!current) return;
    const content = current.chunks.join('').trim();
    if (content) sections.push({kind: current.kind, html: content});
    current = null;
  }

  for (const node of nodes) {
    const isH3 = node.type === 'tag' && node.name?.toLowerCase() === 'h3';
    if (isH3) {
      flush();
      const headingText = $(node).text();
      current = {kind: classifyHeading(headingText), chunks: [$.html(node)]};
      continue;
    }

    const serialized = $.html(node);
    if (!current) {
      if (!serialized.trim()) continue;
      current = {kind: 'intro', chunks: [serialized]};
    } else {
      current.chunks.push(serialized);
    }
  }

  flush();
  return sections;
}
