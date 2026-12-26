// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Sections of a Task or Group issue body. GitHub shows the Chinese text; the English version of each section sits in an
HTML comment under its heading, together with the id that tells the website which section it is:

  ### 问题背景

  <!-- mfcp:section background
  ### Background

  English text
  -->

  中文正文

Sections without a comment are recognized by their issue form heading.
Usage:
  const {zh, en} = localizedBody(issue.body, 'task');   // Markdown per language; en is null without an English version
*/
import {marked} from 'marked';

const TASK_SECTIONS = [
  ['background', '问题背景', 'Background'],
  ['goals', '目标与交付内容', 'Goals and deliverables'],
  ['acceptance', '验收条件', 'Acceptance criteria'],
  ['prerequisites', '实践条件', 'Prerequisites'],
  ['difficulty-rationale', '难度依据', 'Difficulty rationale'],
  ['schedule', '时间安排', 'Schedule'],
  ['mentor', '导师', 'Mentor'],
  ['references', '参考资料', 'References'],
  ['community', '交流群与每周交流会', 'Community & Weekly Meetings'],
  ['project', '实践项目', 'Project'],
  ['difficulty', '建议难度', 'Suggested difficulty'],
].map(([id, zh, en]) => ({id, zh, en}));

const GROUP_SECTIONS = [
  ['background', '背景与专题总目标', 'Background and milestone goal'],
  ['scope', '任务范围与方向', 'Scope and task categories'],
  ['architecture', '架构与范围边界', 'Architecture and scope boundaries'],
  ['stages', '阶段拆分与依赖关系', 'Stage breakdown and dependencies'],
  ['mentor', '导师', 'Mentor'],
  ['references', '参考资料', 'References'],
  ['title', '中文标题', 'Chinese title'],
  ['category', '专题类型', 'Category'],
  ['short-label', '短标签', 'Short label'],
  ['host', '主办方与合作方', 'Host and partners'],
  ['year', '任务年度', 'Year'],
  ['projects', '所属项目', 'Projects'],
].map(([id, zh, en]) => ({id, zh, en}));

const KINDS = {
  task: {
    sections: TASK_SECTIONS,
    // Already shown as tags above the body
    hidden: new Set(['project', 'difficulty']),
    // What a reader needs before claiming comes first, whatever order the issue uses
    order: TASK_SECTIONS.map(section => section.id),
  },
  group: {
    sections: GROUP_SECTIONS,
    // Already shown in the badges, header and mentor bar
    hidden: new Set(['mentor', 'title', 'category', 'short-label', 'host', 'year', 'projects']),
    order: null,
  },
};

const SECTION_COMMENT = /^<!--\s*mfcp:section\s+([a-z][a-z0-9-]*)[^\S\n]*(?:\n([\s\S]*?))?-->$/;
const MENTOR_START = '<!-- mfcp-mentor:start -->';
const MENTOR_END = '<!-- mfcp-mentor:end -->';

// "Background", "问题背景" and the earlier "Background / 问题背景" name the same section
function knownSection(heading, sections) {
  const names = heading.split(' / ').map(name => name.trim().toLowerCase());
  return sections.find(({zh, en}) => names.every(name => name === zh.toLowerCase() || name === en.toLowerCase()));
}

/** Splits a body at its level 3 headings; the first entry holds the text before them and has no heading. */
export function readSections(body, kind) {
  const {sections: known} = KINDS[kind];
  const sections = [{id: null, headings: null, text: '', managed: '', english: null}];
  let managed = false;
  for (const token of marked.lexer(body ?? '')) {
    if (token.type === 'heading' && token.depth === 3) {
      const heading = token.text.replaceAll('&amp;', '&');
      const match = knownSection(heading, known);
      sections.push({id: match?.id ?? null, headings: {zh: match?.zh ?? heading, en: match?.en ?? heading}, text: '', managed: '', english: null});
      continue;
    }
    const section = sections.at(-1);
    const raw = token.raw.trim();
    const comment = token.type === 'html' ? SECTION_COMMENT.exec(raw) : null;
    if (comment) {
      section.id = comment[1];
      // "-->" would close the comment, so the English text writes it as "--&gt;"
      section.english = comment[2]?.trim().replaceAll('--&gt;', '-->') || null;
      continue;
    }
    // The mentor account and sign-off written by the bot belong to both languages
    if (raw === MENTOR_START) managed = true;
    if (managed) section.managed += token.raw;
    section.text += token.raw;
    if (raw === MENTOR_END) managed = false;
  }
  return sections;
}

function chineseText({headings, text}) {
  return headings ? `### ${headings.zh}\n\n${text}` : text;
}

function englishText({headings, english, managed, text}) {
  if (!english) return headings ? `### ${headings.en}\n\n${text}` : text;
  if (!managed) return english;
  const [heading, ...rest] = english.split('\n');
  return `${heading}\n\n${managed}\n\n${rest.join('\n').trim()}`;
}

/** Markdown of the sections worth reading on the website, once per language. */
export function localizedBody(body, kind) {
  const {sections: known, hidden, order} = KINDS[kind];
  // A heading the form does not have stays with the section above it
  const blocks = [];
  for (const section of readSections(body, kind)) {
    if (!blocks.length || known.some(({id}) => id === section.id)) blocks.push({id: section.id, sections: [section]});
    else blocks.at(-1).sections.push(section);
  }
  const visible = blocks.filter(block => !hidden.has(block.id));
  if (order) {
    const rank = block => block === blocks[0] ? -1 : order.indexOf(block.id);
    visible.sort((a, b) => rank(a) - rank(b));
  }
  const sections = visible.flatMap(block => block.sections);
  const join = render => sections.map(section => render(section).trim()).filter(Boolean).join('\n\n');
  return {
    zh: join(chineseText),
    en: sections.some(section => section.english) ? join(englishText) : null,
  };
}
