// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Shared UI samples: all from endfield-ui, using the same components and tokens as the real pages.
This is not a page kit; it lays out buttons, filters, badges, tabs, pagination, typography and form controls one by one.
The gallery renders only the component itself, without card frames, headings or descriptions.
Usage:
  import {primitiveDemos} from '~/gallery/primitives';
  const allDemos = [...sharedDemos, ...primitiveDemos];
*/

import {defineComponent, h} from 'vue';
import {
  ArrowCorner,
  Badge,
  Button,
  Crosshair,
  Field,
  FilterChip,
  GhostText,
  Input,
  PageHeader,
  Pagination,
  Tab,
  TabList,
  Tabs,
  Tag,
} from 'endfield-ui';
import type {GalleryDemo} from './types';

// 1. Buttons: the five endfield Button tones, shared by the home, jobs and tasks pages
const ButtonSample = defineComponent({
  name: 'GalleryUiButtons',
  setup() {
    return () => h('div', {class: 'gallery-primitive-row'}, [
      h(Button, {variant: 'action', size: 'sm'}, {
        default: () => '申领任务',
        'icon-end': () => h(ArrowCorner, {size: 14}),
      }),
      h(Button, {variant: 'control', size: 'sm'}, () => '浏览任务'),
      h(Button, {variant: 'light', size: 'sm'}, () => '查看规则'),
      h(Button, {variant: 'text', size: 'sm'}, () => '了解实践流程'),
      h(Button, {variant: 'danger', size: 'sm'}, () => '取消申领'),
    ]);
  },
});

// 2. Filter chips: FilterChip shared by tasks, jobs and leaderboard, with default, selected and counted states
const ChipSample = defineComponent({
  name: 'GalleryUiChips',
  setup() {
    return () => h('div', {class: 'gallery-primitive-row'}, [
      h(FilterChip, {selected: true, size: 'sm'}, () => ['全部 ', h('span', {class: 'gallery-primitive-count'}, '155')]),
      h(FilterChip, {size: 'sm'}, () => ['Zephyr ', h('span', {class: 'gallery-primitive-count'}, '60')]),
      h(FilterChip, {size: 'sm'}, () => ['Linux ', h('span', {class: 'gallery-primitive-count'}, '34')]),
      h(FilterChip, {size: 'sm', disabled: true}, () => ['QEMU ', h('span', {class: 'gallery-primitive-count'}, '8')]),
    ]);
  },
});

// 3. Status badges: Tag status/level/role styles, plus Badge counts and dot indicators
const BadgeSample = defineComponent({
  name: 'GalleryUiBadges',
  setup() {
    return () => h('div', {class: 'gallery-primitive-row'}, [
      h(Tag, {variant: 'accent', size: 'sm'}, () => '待申领'),
      h(Tag, {variant: 'outline', size: 'sm'}, () => '已申领'),
      h(Tag, {variant: 'gain', size: 'sm'}, () => '已完成'),
      h(Tag, {variant: 'inverse', size: 'sm', numeric: true}, () => 'L3'),
      h(Tag, {variant: 'muted', size: 'sm'}, () => '导师'),
      h(Badge, {count: 12, label: '12 条新通知'}),
      h(Badge, {dot: true, label: '有新通知'}),
      h(Badge, {count: 128, max: 99, label: '128 条未读'}, () => h(Tag, {variant: 'outline', size: 'sm'}, () => 'INBOX')),
    ]);
  },
});

// 4. Tabs: wedge tabs shared by the profile task panel and the hall of fame
const TabSample = defineComponent({
  name: 'GalleryUiTabs',
  setup() {
    return () => h('div', {class: 'gallery-primitive-stack'}, [
      h(Tabs, {defaultValue: 'claimed', variant: 'wedge', size: 'sm'}, {
        default: () => h(TabList, {'aria-label': '个人主页任务页签'}, () => [
          h(Tab, {value: 'claimed'}, () => '已申领 18'),
          h(Tab, {value: 'completed'}, () => '已完成 22'),
        ]),
      }),
    ]);
  },
});

// 5. Pagination: pager at the bottom of the profile task and contribution panels
const PagerSample = defineComponent({
  name: 'GalleryUiPager',
  setup() {
    return () => h('div', {class: 'gallery-primitive-row'}, [
      h(Pagination, {
        page: 2,
        pageCount: 9,
        prevLabel: '上一页',
        nextLabel: '下一页',
        'aria-label': '画廊分页样例',
      }),
    ]);
  },
});

// 6. Typography: PageHeader eyebrow, title and description hierarchy, plus GhostText outline lettering
const TypographySample = defineComponent({
  name: 'GalleryUiTypography',
  setup() {
    return () => h('div', {class: 'gallery-primitive-stack'}, [
      h(PageHeader, {
        level: 3,
        meta: '// MISSIONHUB · MFCP',
        title: '开放协作，公开进度',
        description: '在公开仓库里申领任务、提交成果，和导师一起把实践推进到上游。',
        animate: false,
      }),
      h(GhostText, {variant: 'outline', 'aria-hidden': 'true', class: 'gallery-primitive-ghost'}, () => 'MF'),
    ]);
  },
});

// 7. Search: Field + Input form a search box, with a leading icon from endfield Crosshair
const SearchSample = defineComponent({
  name: 'GalleryUiSearch',
  setup() {
    return () => h(Field, {
      label: '搜索任务',
      help: '匹配标题、项目或标签。',
      controlId: 'gallery-primitive-search-input',
    }, {
      default: () => h(Input, {
        inputId: 'gallery-primitive-search-input',
        type: 'search',
        autocomplete: 'off',
        placeholder: '搜索任务、项目或成员',
        'aria-label': '搜索',
      }, {
        start: () => h(Crosshair, {size: 16}),
      }),
    });
  },
});

// 8. Account field: Field + Input form a login field; the id is gallery-prefixed to avoid clashing with real forms
const AccountFieldSample = defineComponent({
  name: 'GalleryUiAccountField',
  setup() {
    return () => h(Field, {
      label: 'GitHub 用户名',
      help: '填写你的 GitHub 登录名，用于关联实践记录。',
      controlId: 'gallery-primitive-account-input',
    }, {
      default: () => h(Input, {
        inputId: 'gallery-primitive-account-input',
        type: 'text',
        autocomplete: 'username',
        autocapitalize: 'none',
        spellcheck: 'false',
        placeholder: 'zevorn',
      }),
    });
  },
});

export const primitiveDemos: GalleryDemo[] = [
  {
    key: 'ui/buttons',
    name: 'Buttons',
    file: 'endfield-ui',
    group: 'ui',
    canvasOrder: 50,
    component: ButtonSample,
    summary: {
      zh: 'endfield Button 的 action、control、light、text、danger 五种语气，跨页面共用。',
      en: 'Endfield Button in action, control, light, text and danger tones, shared across pages.',
    },
    variants: [{id: 'default', label: {zh: '默认', en: 'Default'}}],
  },
  {
    key: 'ui/chips',
    name: 'Filter chips',
    file: 'endfield-ui',
    group: 'ui',
    canvasOrder: 52,
    component: ChipSample,
    summary: {
      zh: 'FilterChip 的默认、选中、计数和禁用状态，任务、招聘和排行榜共用。',
      en: 'FilterChip default, selected, counted and disabled states shared by tasks, jobs and leaderboard.',
    },
    variants: [{id: 'default', label: {zh: '默认', en: 'Default'}}],
  },
  {
    key: 'ui/badges',
    name: 'Status badges',
    file: 'endfield-ui',
    group: 'ui',
    canvasOrder: 54,
    component: BadgeSample,
    summary: {
      zh: 'Tag 的状态、等级和角色样式，以及 Badge 的计数与圆点提醒。',
      en: 'Tag status, level and role variants plus Badge count and dot indicators.',
    },
    variants: [{id: 'default', label: {zh: '默认', en: 'Default'}}],
  },
  {
    key: 'ui/tabs',
    name: 'Tabs',
    file: 'endfield-ui',
    group: 'ui',
    canvasOrder: 56,
    component: TabSample,
    summary: {
      zh: 'Tabs、TabList 和 Tab 组成的 wedge 页签，个人主页任务面板和名人堂共用。',
      en: 'Wedge tabs built from Tabs, TabList and Tab, shared by profile panels and the hall.',
    },
    variants: [{id: 'default', label: {zh: '默认', en: 'Default'}}],
  },
  {
    key: 'ui/pager',
    name: 'Pagination',
    file: 'endfield-ui',
    group: 'ui',
    canvasOrder: 58,
    component: PagerSample,
    summary: {
      zh: 'Pagination 的上一页、页码和下一页，任务与贡献面板底部共用。',
      en: 'Pagination with previous, page status and next controls, shared by task and contribution panels.',
    },
    variants: [{id: 'default', label: {zh: '默认', en: 'Default'}}],
  },
  {
    key: 'ui/typography',
    name: 'Typography',
    file: 'endfield-ui',
    group: 'ui',
    canvasOrder: 60,
    component: TypographySample,
    summary: {
      zh: 'PageHeader 的眉题、标题和说明层级，以及 GhostText 的描边大字。',
      en: 'PageHeader meta, title and description hierarchy plus GhostText outline lettering.',
    },
    variants: [{id: 'default', label: {zh: '默认', en: 'Default'}}],
  },
  {
    key: 'ui/search',
    name: 'Search field',
    file: 'endfield-ui',
    group: 'ui',
    canvasOrder: 70,
    component: SearchSample,
    summary: {
      zh: 'Field + Input 组成的搜索框，带前置图标和帮助文字。',
      en: 'Search field built from Field and Input with a leading icon and help text.',
    },
    variants: [{id: 'default', label: {zh: '默认', en: 'Default'}}],
  },
  {
    key: 'ui/account-field',
    name: 'Account field',
    file: 'endfield-ui',
    group: 'ui',
    canvasOrder: 80,
    component: AccountFieldSample,
    summary: {
      zh: 'Field + Input 组成的账号输入框，标签和帮助文字跟随控件。',
      en: 'Account input built from Field and Input with label and help text tied to the control.',
    },
    variants: [{id: 'default', label: {zh: '默认', en: 'Default'}}],
  },
];
