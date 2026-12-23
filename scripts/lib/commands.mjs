// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import { marked } from 'marked';
import { parseArgsStringToArgv } from 'string-argv';
import { z } from 'zod';
import {taskYear} from './program-year.mjs';
import {isTaskIssue} from './issue-types.mjs';

const person = z.string().regex(/^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i);
const url = z.url().refine(value => new URL(value).protocol === 'https:', 'Use HTTPS evidence links.');
const level = z.union([z.literal(3), z.literal(4)]);
const summary = z.string().min(10);
const schemas = {
  configure: z.strictObject({mentor: z.string().regex(/^@?[a-z0-9-]{1,39}$/i)}),
  assign: z.strictObject({assignees: z.array(person).min(1).max(10)}),
  stage: z.strictObject({stage: z.enum(['reproduced', 'validated']), evidence: z.array(url).nonempty()}),
  settle: z.strictObject({pull_requests: z.array(url)}),
  endorse: z.strictObject({participant: person, level, passed: z.literal(true), summary}),
  interview: z.strictObject({participant: person, level: z.literal(3), passed: z.literal(true), summary, reference: url}),
  recommend: z.strictObject({participant: person, level: z.literal(4), passed: z.literal(true), summary, evidence: z.array(url).nonempty()}),
  promote: z.strictObject({participant: person, level, summary, mentor_comment: url,
    interview_comment: url.optional(), recommendations: z.array(url)}),
};

const commandNames = new Set(['mfcp-bot', 'mfcp-progress']);

function commandHeader(body, slug) {
  if (typeof body !== 'string') return null;
  const tokens = marked.lexer(body);
  const firstIndex = tokens.findIndex(token => token.type !== 'space');
  const first = tokens[firstIndex];
  if (first?.type !== 'paragraph') return null;
  const [line, ...following] = first.text.split('\n');
  const match = /^@([a-z0-9-]+)(?:\[bot\])?(?:\s+(.*))?$/i.exec(line.trim());
  if (!match || !slug) return null;
  const name = match[1].toLowerCase();
  const configured = slug.toLowerCase();
  if (name !== configured && !(commandNames.has(configured) && commandNames.has(name))) return null;
  return {tokens, firstIndex, following, match};
}

export const isBotCommand = (body, slug) => Boolean(commandHeader(body, slug));

export function parseCommand(body, slug) {
  const header = commandHeader(body, slug);
  if (!header) return null;
  const {tokens, firstIndex, following, match} = header;
  if (tokens.some(token => token.type === 'code')) throw new Error('Use one short command line; evidence summaries go below it.');
  const words = parseArgsStringToArgv(match[2] ?? '');
  if (words[0] === 'mentor') words.unshift('configure');
  const [command, ...args] = words;
  const explanation = [...following, ...tokens.slice(firstIndex + 1).map(token => token.raw)].join('\n').trim();
  let action = command, data;
  if (command === 'configure') {
    if (args[0] === 'assignee') {
      action = 'assign';
      data = {assignees: [...new Set(args.slice(1).map(arg => arg.replace(/^@/, '').toLowerCase()))]};
    } else if (args[0] === 'mentor' && args.length === 2) data = {mentor: args[1]};
    else throw new Error('Usage: mentor @username or assigne @username ...');
  } else if (['assign', 'assigne', 'assignee'].includes(command)) {
    action = 'assign';
    data = {assignees: [...new Set(args.map(arg => arg.replace(/^@/, '').toLowerCase()))]};
  } else if (command === 'accept') {
    action = 'stage';
    const stages = {reproduction: 'reproduced', validation: 'validated'};
    data = {stage: stages[args[0]], evidence: args.slice(1)};
  } else if (command === 'settle') {
    data = {pull_requests: args};
  } else if (['endorse', 'interview', 'recommend', 'promote'].includes(command)) {
    if (!/^L[34]$/.test(args[1] ?? '')) throw new Error('Specify the candidate username and L3 or L4.');
    const candidate = {participant: args[0]?.replace(/^@/, ''), level: Number(args[1].slice(1)), summary: explanation};
    if (command === 'endorse') {
      if (args.length !== 2) throw new Error('Usage: endorse @username L3|L4, followed by a summary.');
      data = {...candidate, passed: true};
    } else if (command === 'interview') {
      if (args.length !== 3) throw new Error('Usage: interview @username L3 evidence-url, followed by a summary.');
      data = {...candidate, passed: true, reference: args[2]};
    } else if (command === 'recommend') {
      data = {...candidate, passed: true, evidence: args.slice(2)};
    } else {
      if (args[2] !== 'mentor') throw new Error('Specify mentor followed by the endorsement comment URL.');
      if (candidate.level === 3) {
        if (args.length !== 6 || args[4] !== 'interview') throw new Error('Usage: promote @username L3 mentor comment-url interview comment-url');
        data = {...candidate, mentor_comment: args[3], interview_comment: args[5], recommendations: []};
      } else {
        if (args[4] !== 'recommend' || args.length < 7) throw new Error('Usage: promote @username L4 mentor comment-url recommend comment-url comment-url');
        data = {...candidate, mentor_comment: args[3], recommendations: args.slice(5)};
      }
    }
  } else throw new Error('Supported commands: mentor, assigne, settle, endorse, interview, recommend, promote.');
  return {action, data: schemas[action].parse(data)};
}

export function taskSettings(issue, options) {
  if (!isTaskIssue(issue)) throw new Error('Set the native issue type to Task before using task commands.');
  const names = issue.labels.map(label => typeof label === 'string' ? label : label.name);
  const difficulties = names.filter(name => name.startsWith('difficulty/'));
  if (difficulties.length !== 1 || !/^difficulty\/level[0-4]$/.test(difficulties[0])) throw new Error('Select exactly one difficulty/level0–4 label.');
  const year = taskYear(issue, options);
  const participant_ids = issue.assignees.map(user => user.id).sort((a, b) => a - b);
  if (!participant_ids.length || new Set(participant_ids).size !== participant_ids.length ||
      issue.assignees.some(user => user.type !== 'User' || !Number.isSafeInteger(user.id) || user.id <= 0)) {
    throw new Error('Assign the issue to one or more distinct contributors using GitHub Assignees.');
  }
  return {participant_ids, difficulty: Number(difficulties[0].slice(-1)), year};
}
