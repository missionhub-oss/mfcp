// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
GitHub 用户名规则：前端表单、404 重定向和服务器边界共用这一份。
调用示例：
  import {USERNAME_RE} from '../shared/github.mjs'
  USERNAME_RE.test('zevorn')   // true
*/
// 1–39 个字符，只能字母数字和连字符；不能以连字符开头或结尾，也不能连续两个连字符
export const USERNAME_RE = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i;
