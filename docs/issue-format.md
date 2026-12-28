<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission -->
<!-- SPDX-License-Identifier: MIT -->

# 任务与专题 Issue 的正文格式

任务（`Task`）和专题（`Group`）Issue 的标题、章节名和正文在 GitHub 上默认显示中文。英文版本和供网站识别的信息写在 Markdown 注释里，GitHub 页面不显示注释，任务广场切换语言时读取它们。

## 任务

````markdown
<!-- mfcp:task
title_en: Zephyr: add RK3568 PWM0-PWM15 controller driver support
projects: zephyr
difficulty: L2
-->

### 问题背景

<!-- mfcp:section background
### Background

The upstream RK3568 port has no PWM driver yet.
-->

上游 RK3568 支持尚未包含 PWM 驱动。
````

Issue 标题写中文，例如 `[Task] Zephyr：新增 RK3568 PWM0–PWM15 控制器驱动支持`。

`mfcp:task` 注释放在正文最顶部，每项一行：

| 键 | 内容 |
| --- | --- |
| `title_en` | 英文标题，不带 `[Task]` 前缀；主题标签也按英文标题识别 |
| `projects` | `zephyr`、`linux`、`yocto`、`humanize`、`qemu`，多个用逗号分隔；已有 `project/*` 标签时以标签为准 |
| `difficulty` | 建议难度 `L0`–`L4`；正式难度以导师确认后的 `difficulty/level*` 标签为准 |

每个章节标题下方放一个 `mfcp:section` 注释：第一行写章节标识，后面是英文章节名和英文正文。章节标识如下：

| 标识 | 中文章节名 | 英文章节名 |
| --- | --- | --- |
| `difficulty-rationale` | 难度依据 | Difficulty rationale |
| `background` | 问题背景 | Background |
| `goals` | 目标与交付内容 | Goals and deliverables |
| `prerequisites` | 实践条件 | Prerequisites |
| `acceptance` | 验收条件 | Acceptance criteria |
| `community` | 交流群与每周交流会 | Community & Weekly Meetings |
| `mentor` | 导师 | Mentor |
| `schedule` | 时间安排 | Schedule |
| `references` | 参考资料 | References |

## 专题

专题标题写中文，例如 `[Group] SpacemiT K3 平台与外设支持`，顶部使用 `mfcp:group` 注释：

```markdown
<!-- mfcp:group
title_en: English group title
short_zh: 中文短标签
short_en: English short label
category: partner
badge: 🔥
host: 主办方 · 协办方
host_en: Host · Co-organizer
audience: 面向对象说明
hardware: 开发板申请流程与联络人
links:
  - 交流群名称 | English group name | https://example.com/group-link
-->
```

章节标识为 `background`（背景与专题总目标）、`scope`（任务范围与方向）、`mentor`（导师）和 `references`（参考资料）。子任务通过 GitHub Sub-issues 关联，前置任务通过 Issue Dependencies 关联，正文无需重复登记。

## 其他类型（Bug / Improvement / Question）

问题报告（`02-bug.yml`）、改进与需求建议（`03-improvement.yml`）和参与与技术求助（`04-question.yml`）同样遵循默认显示中文、英文写入 Markdown 注释的约定：正文顶部用 `<!-- mfcp:issue\ntitle_en: ...\n-->` 登记英文标题，各章节标题下方用 `<!-- mfcp:section <id> ... -->` 附英文描述。各模板的字段、标签、原生 Type 与完整注释格式均维护在 `.github/ISSUE_TEMPLATE/` 对应模板文件内。

## 书写要求

- 注释从行首开始，前后各空一行；英文内容需要写 `-->` 时改写为 `--&gt;`，网站会还原。
- 修改中文内容时同时修改同一章节的英文注释。
- 导师一节里由 Bot 写入的 `mfcp-mentor` 区域保持原样，两种语言共用。
- 使用网页表单创建的任务没有英文注释，任务广场的英文界面会显示中文原文。维护者可以编辑正文补上注释。
- 早期 Issue 的英文标题、`Background / 问题背景` 这类双语章节名以及 `title_zh` 继续有效。
