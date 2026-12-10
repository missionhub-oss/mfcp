// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
年度归属：任务年份、规则生效年份都按北京时间算，不跟服务器时区走。
调用示例：
  import {programYearAt} from '../shared/time.mjs'
  programYearAt('2026-01-01T00:30:00+08:00')   // 2026
*/
export const programYearAt = time => Number(new Intl.DateTimeFormat('en', {
  timeZone: 'Asia/Shanghai',   // 跨年瞬间以北京时间为准，避免 UTC 服务器把 1 月 1 日算成上一年
  year: 'numeric',
}).format(new Date(time)));
