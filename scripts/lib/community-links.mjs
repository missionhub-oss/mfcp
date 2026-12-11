// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT
import {communityUrl, copy, qqGroups} from '../../site/content.mjs';

export const MEETINGS_URL = 'https://missionhub-oss.github.io/website/meetings/mfcp/';
export const OFFICE_HOURS_URL = 'https://missionhub-oss.github.io/website/meetings/mfcp/#office-hours';
export const FEISHU_GROUP_URL = communityUrl;
export const REGIONAL_QQ_GROUPS = qqGroups.map(group => ({
  id: group.id,
  url: group.url,
  zh: copy[group.labelKey].zh,
  en: copy[group.labelKey].en,
}));

export const communityLinksMarkdownZh = () => {
  const qqList = REGIONAL_QQ_GROUPS.map(group => `[${group.zh}](${group.url})`).join('、');
  return `[MFCP 飞书总群](${FEISHU_GROUP_URL}) 或 QQ 区域交流群（${qqList}）`;
};

export const communityLinksMarkdownEn = () => {
  const qqList = REGIONAL_QQ_GROUPS.map(group => `[${group.en}](${group.url})`).join(', ');
  return `[MFCP Feishu Main Group](${FEISHU_GROUP_URL}) or regional QQ groups (${qqList})`;
};
