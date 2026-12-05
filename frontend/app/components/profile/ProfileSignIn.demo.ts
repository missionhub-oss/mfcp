// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
ProfileSignIn component demo: the endfield sign-in card and local account form shown when the profile page is signed out.
Adding a variant:
  {id: 'hidden', label: {zh: 'Hidden', en: 'Hidden'}, props: {hidden: true}}
*/

import ProfileSignIn from './ProfileSignIn.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: ProfileSignIn,
  group: 'profile',
  summary: {
    zh: '个人主页登录卡：endfield 面板加 Field/Input/Button，成功后由父级切换到档案视图。',
    en: 'Profile sign-in card: an endfield panel with Field/Input/Button; useAccount navigates to the resolved profile on success.',
  },
  frame: 'mfcp-container mfcp-page',
  variants: [
    {
      id: 'visible',
      label: {zh: '显示', en: 'Visible'},
      props: {hidden: false},
      note: {
        zh: '提交会真的请求 GitHub 并写入本地会话；只在需要验证登录流程时输入用户名。',
        en: 'Submitting really queries GitHub and writes the local session. Only enter a username when testing the sign-in flow.',
      },
    },
    {
      id: 'hidden',
      label: {zh: '已隐藏', en: 'Hidden'},
      props: {hidden: true},
      note: {
        zh: '档案页在有可展示用户时用 hidden 收起登录卡，DOM 仍保留以复用表单。',
        en: 'The profile page hides the card with hidden when a user is available, keeping the form in the DOM.',
      },
    },
  ],
};
