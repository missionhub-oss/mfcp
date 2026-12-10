// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
AccountSignInForm component demo: shows an empty form and one prefilled with the current account name; the sign-in card and the account dialog share this input.
Add a variant example:
  {id: 'empty-error', label: {zh: '...', en: 'Keep error node'}, props: {..., showEmptyError: true}}
*/

import AccountSignInForm from './AccountSignInForm.vue';
import type {Demo} from '../../gallery/types';

const baseProps = {
  formId: 'gallery-account-login-form',
  inputId: 'gallery-account-username',
  errorId: 'gallery-account-login-error',
  submitId: 'gallery-account-login-submit',
};   // the gallery uses its own ids so it does not clash with the real forms in layouts

export const demo: Demo = {
  component: AccountSignInForm,
  group: 'account',
  shared: true,   // reused by the site shell and account entry
  canvasOrder: 40,   // sign-in form after the character card
  summary: {
    zh: 'GitHub 用户名登录表单：输入、报错、加载状态和提交都集中在这一份，个人页登录卡与账号弹窗共用。',
    en: 'GitHub username sign-in form: input, error, loading and submit all live here, shared by the profile sign-in card and the account dialog.',
  },
  frame: 'container profile-main',
  variants: [
    {
      id: 'empty',
      label: {zh: '空表单', en: 'Empty'},
      props: {...baseProps},
    },
    {
      id: 'prefilled',
      label: {zh: '带回当前账号', en: 'Prefilled'},
      props: {...baseProps, startValue: 'zevorn'},
      note: {
        zh: '弹窗每次打开会把当前账号名带进来；startValue 变化时只在非提交状态下更新。',
        en: 'The dialog passes the current username each time it opens; startValue updates only while not submitting.',
      },
    },
    {
      id: 'keep-error-node',
      label: {zh: '保留报错节点', en: 'Keep error node'},
      props: {...baseProps, startValue: 'octocat', showEmptyError: true},
      note: {
        zh: '账号弹窗用 showEmptyError 预先保留隐藏的报错节点，主页登录卡只在有错时插入。',
        en: 'The account dialog keeps a hidden error node with showEmptyError; the profile card only inserts one when there is an error.',
      },
    },
  ],
};
