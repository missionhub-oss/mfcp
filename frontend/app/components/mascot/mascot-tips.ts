// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
What MissionHub-chan says on each page: one short hint or suggestion per bubble.
Keep a line under about 25 Chinese characters, and leave out numbers that change with the yearly rules.
Usage:
  tipsFor('/tasks/')   // {section: 'tasks', tips: [...]}
*/

import type {Localized} from '~~/shared/types';

export interface MascotTip extends Localized {
  link?: {
    to: string;
    label: Localized;
  };
}

type Section = 'home' | 'tasks' | 'projects' | 'activities' | 'jobs' | 'blogs' | 'leaderboard' | 'profile';

const GUIDE_LINK = {
  to: '/projects/',
  label: {zh: '查看开源贡献指南', en: 'Open contribution guide'},
};

const TIPS: Record<Section, MascotTip[]> = {
  home: [
    {zh: '第一次来？先提交注册 PR，合入后就是 L1。', en: 'New here? Merge your registration PR to reach L1.'},
    {zh: '想直接动手，就去任务广场看看。', en: 'Ready to start? Head to the task plaza.', link: {to: '/tasks/', label: {zh: '前往任务广场', en: 'Open task plaza'}}},
    {zh: '还没选好方向？建议先读一遍各项目的开源贡献指南。', en: 'No track yet? Start with the contribution guides.', link: GUIDE_LINK},
    {zh: '有问题就到交流群里问，入口在页面底部。', en: 'Questions? The community links are at the bottom.'},
    {zh: '不用等准备好再开始，边做边学就很好。', en: 'No need to feel ready. Learn as you go.'},
  ],
  tasks: [
    {zh: '动手前建议先读开源贡献指南，提 PR 会少走很多弯路。', en: 'Read the contribution guide first for much smoother PRs.', link: GUIDE_LINK},
    {zh: '不确定怎么签 DCO 或拆补丁？开源贡献指南里有完整示例。', en: 'Unsure about DCO sign-offs or patches? See the guide.', link: GUIDE_LINK},
    {zh: '第一次参与？点“适合新手 L1”试试。', en: 'First task? Try the "Beginner L1" filter.'},
    {zh: '想成体系推进？先从上方选一个专题开始。', en: 'Want a cohesive track? Pick a group at the top.'},
    {zh: '认领前先读完任务说明，再到 Issue 里留言。', en: 'Read the task first, then comment on the issue.'},
    {zh: '留言写清经验、时间和开发条件，导师更好安排。', en: 'Mention your experience, time and setup when you claim.'},
    {zh: '标着“待前置”的任务，要等前面的任务完成。', en: '"Waiting on" means an earlier task must finish first.'},
    {zh: '记得任务编号？直接搜索就能找到。', en: 'Know the task number? Just search for it.'},
  ],
  projects: [
    {zh: '先读贡献指南再挑任务，会顺利很多。', en: 'Read the guide first; the task will go smoother.', link: {to: '/tasks/', label: {zh: '去任务广场挑任务', en: 'Browse tasks'}}},
    {zh: '每个提交都要带上 Signed-off-by。', en: 'Every commit needs a Signed-off-by line.'},
    {zh: '签名用真实姓名，中文名写完整拼音。', en: 'Sign off with your real full name.'},
    {zh: '收到评审意见别慌，逐条回复就好。', en: 'Review comments are normal. Answer them one by one.'},
  ],
  activities: [
    {zh: '点进活动，就能看到它的全部任务。', en: 'Open an activity to see all of its tasks.'},
    {zh: '参加联合培养前，建议先翻一翻开源贡献指南。', en: 'Before joining a program, read the contribution guide.', link: GUIDE_LINK},
    {zh: '活动里的任务，在任务广场也能找到。', en: 'Activity tasks are in the task plaza too.'},
    {zh: '约上朋友一起参加，会更有动力。', en: 'Bring a friend. It is more fun together.'},
  ],
  jobs: [
    {zh: '投递时附上你的上游 PR，更有说服力。', en: 'Add your upstream PRs when you apply.'},
    {zh: '可以按公司和行业筛选职位。', en: 'You can filter jobs by company and industry.'},
    {zh: '先看清职位要求，再准备简历。', en: 'Read the requirements before polishing your resume.'},
  ],
  blogs: [
    {zh: '跟着文章动手做一遍，记得更牢。', en: 'Try it yourself and it will stick.'},
    {zh: '想上手提 PR？搭配开源贡献指南一起看更清晰。', en: 'Ready to send a PR? Pair articles with the guide.', link: GUIDE_LINK},
    {zh: '读到感兴趣的方向，去任务广场找找看。', en: 'Found a topic you like? Look for a task on it.', link: {to: '/tasks/', label: {zh: '前往任务广场', en: 'Open task plaza'}}},
    {zh: '看累了就歇一会儿，喝口水。', en: 'Tired of reading? Take a short break.'},
  ],
  leaderboard: [
    {zh: '欢迎来到道场，今天也一起修炼吧！', en: 'Welcome to the dojo. Let us train together!'},
    {zh: '成果合入上游并通过验收，经验就会增加。', en: 'Merged and accepted work earns XP.'},
    {zh: '准备提交补丁前，别忘了对照开源贡献指南检查 DCO。', en: 'Check DCO against the contribution guide before submitting.', link: GUIDE_LINK},
    {zh: '不用和别人比，比昨天多一点就好。', en: 'Just be a little better than yesterday.'},
  ],
  profile: [
    {zh: '输入 GitHub 用户名就能看进度，不需要密码。', en: 'A GitHub username is enough. No password needed.'},
    {zh: '离下一级还差多少，这里都能看到。', en: 'See how far you are from the next level here.'},
    {zh: '成果合入后，记得提醒导师结算经验。', en: 'After the merge, ask your mentor to settle the XP.'},
    {zh: '挑下一项任务前，可以先看对应项目的贡献指南。', en: 'Before your next task, check its contribution guide.', link: GUIDE_LINK},
  ],
};

// Mixed in after the page's own tips have started
const COMMON: MascotTip[] = [
  {zh: '点我一下，还能再听一条建议。', en: 'Tap me for another tip.'},
  {zh: '挡到你了？按住我拖到旁边就好。', en: 'In your way? Drag me aside.'},
];

/** Anything outside the named sections is a contributor's own page, e.g. /zevorn/. */
function sectionOf(path: string): Section {
  const first = path.split('/').filter(Boolean)[0];
  if (!first) return 'home';
  return first in TIPS ? first as Section : 'profile';
}

export function tipsFor(path: string) {
  const section = sectionOf(path);
  return {section, tips: TIPS[section], common: COMMON};
}
