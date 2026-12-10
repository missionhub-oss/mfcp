// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
AccountTrigger component demo: shows the signed-out account entry; sign-in state comes from the local session.
Add a variant example:
  {id: 'signed-out', label: {zh: '...', en: 'Signed out'}, props: {}}
*/

import AccountTrigger from './AccountTrigger.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: AccountTrigger,
  group: 'account',
  shared: true,   // reused by the site shell and account entry
  summary: {
    zh: '页头账号按钮：未登录时提示登录，已登录时显示头像、用户名和等级徽标。放在页头右侧。',
    en: 'Header account button: signed-out prompt or signed-in avatar, handle and level badge. Use in the header actions.',
  },
  frame: 'layout-control-frame',
  variants: [
    {
      id: 'signed-out',
      label: {zh: '未登录', en: 'Signed out'},
      note: {
        zh: '登录态来自本地会话；画廊不写入会话，所以这里固定展示未登录按钮。点它会打开真实账号弹窗。',
        en: 'Signed-in state comes from the local session; the gallery does not write one, so this shows the signed-out button. Clicking it opens the real account dialog.',
      },
    },
  ],
};
