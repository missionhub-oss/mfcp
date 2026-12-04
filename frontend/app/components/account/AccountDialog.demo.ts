// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
AccountDialog component demo: the account dialog is closed by default, so this shows the closed state and explains how to open it.
Add a variant example:
  {id: 'closed', label: {zh: '...', en: 'Closed'}, note: {zh: '...', en: 'Opened by the account trigger'}}
*/

import AccountDialog from './AccountDialog.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: AccountDialog,
  group: 'account',
  shared: true,   // reused by the site shell and account entry
  summary: {
    zh: 'GitHub 用户名登录弹窗。默认关闭，由页头账号按钮触发；每个布局只挂一次。',
    en: 'Modal GitHub username sign-in dialog. Closed by default and opened by the header account trigger; mount it once per layout.',
  },
  frame: 'layout-dialog-frame',
  variants: [
    {
      id: 'closed',
      label: {zh: '关闭状态', en: 'Closed state'},
      note: {
        zh: '弹窗由全局账号状态控制，预览里保持关闭。点 AccountTrigger demo 的按钮可以在真实布局里打开它。',
        en: 'Visibility is controlled by global account state, so the preview stays closed. Click the AccountTrigger demo button to open the real layout dialog.',
      },
    },
  ],
};
