---
# SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
# SPDX-License-Identifier: MIT
name: mfcp-create-issue
description: 按 missionhub-oss/mfcp 当前 GitHub Issue 模板创建或起草 Issue，字段结构、原生类型、标签与中英文注释格式均以仓库模板为准。用户要求向 MFCP 发布专题、实践任务、报告问题、提出建议或求助时使用。
---

# MFCP Issue 创建

目标仓库为 `missionhub-oss/mfcp`（仓库 ID `1428030862`）。Issue 的类型、字段、标签、原生 Type 及中英文 Markdown 注释格式均维护在 `.github/ISSUE_TEMPLATE/`，本技能不重复维护格式规范，重点约束内容写作质量与提交流程。

## 内容写作规范

- **必须写清背景与前情提要**：每个 Issue 都要把来龙去脉交代清楚——当前现状是什么、之前已经完成了什么、遇到了什么实际问题或不便、为什么需要推进这件事，以及关联的上游 Issue、邮件线程或前置任务，让第一次打开该任务的人能直接掌握有效上下文。
- **交代实现预期与大致情况**：明确写清完成后应达到什么预期效果、大致要改动哪些模块或流程、任务边界在哪里（包含什么、不包含什么），避免只抛出一句抽象目标或只贴外部链接。
- **通俗易懂，少用晦涩术语**：先用平实自然的日常语言把问题和价值讲明白，再自然衔接到具体源码位置与技术约束；必须引入专业缩写、硬件名词或项目内部概念时，首次出现简要说明其含义或作用。
- **少说废话，保留高密度有效信息**：去掉空洞口号、客套铺垫和同义反复，尽量让每一段都给出具体的事实、范围、验证方法或切入线索，帮助读者快速判断是否适合申领以及从何入手。
- **结构清晰，双语一致**：介绍源码层级或模块划分时，用 Markdown `tree` 代码块配合简短注释展开，避免把一串路径挤在段落里；实践任务正文按「问题背景 → 目标与交付内容 → 难度依据 → 实践条件 → 验收条件」组织，让读者先了解背景与目标再看难度评估（英文隐藏注释中的 `Difficulty rationale` 同样放在 `Goals and deliverables` 之后）；中英文表述保持语义一致，修改中文内容时同步更新对应隐藏注释中的英文版本。

## 流程

1. **检查注册身份**：确认当前 GitHub 账号已在默认分支 `participants/<小写用户名>.json` 登记且 `github_id` 与 `github_login` 一致；未注册账号提交的 Issue 会由 MFCP Bot 回复注册指引并自动关闭。尚未注册时先按 `mfcp-register` 技能完成注册 PR。
2. **读取当前模板**：列出并读取 `.github/ISSUE_TEMPLATE/`（或运行 `ruby <skill-dir>/scripts/prepare.rb --template <文件名> --inspect` 读取远端默认分支模板），根据用户意图选择对应模板，并直接按模板内说明填写中英文标题、各章节正文及注释元数据。
3. **确认关键参数**：先检索已有开放与关闭的 Issue 避免重复，再一次性向用户确认尚未明确的必填信息：
   - **实践任务（`01-task.yml`）**：确认项目、L0–L4 难度、四位年度（按北京时间当年及以后，并核对 `programs/<year>/rules/` 与 `.github/labels.json`）、实践条件、交付与验收要求、导师与是否指定负责人。验收条款中的共同作者标签与 DCO 规则按实际交付仓库当前贡献指南核对，参阅 [上游协作者标签与 DCO](references/upstream-signoffs.md)。
   - **专题大单（`00-group.yml`）**：确认年度、专题分类（`track` 或合作活动 `partner`）、主导导师及模板顶部注释要求的元数据；子任务与依赖通过 GitHub Sub-issues 与 Issue Dependencies 关联。
   - **其他类型（`02-bug.yml`、`03-improvement.yml`、`04-question.yml`）**：按所选模板字段补齐事实与复现信息。
   - 任务申领、进展、成果提交、导师评估与复核直接在原任务评论中处理，按 `mfcp-reply-issue` 技能编写回复。
4. **校验并生成草稿**：在当前项目专用临时目录（已加入 `.git/info/exclude`）写入答案 JSON，运行 `scripts/prepare.rb` 按当前默认分支模板校验并生成 `body.md`、`issue.json` 与 `source.json`：

```sh
ruby <skill-dir>/scripts/prepare.rb --template <模板文件名> --inspect
ruby <skill-dir>/scripts/prepare.rb --template <模板文件名> --answers <draft-dir>/answers.json --title '中文标题' --title-en 'English title' [--year YYYY] [--category track|partner] [--assignee 用户名] --output <draft-dir>/prepared
```

   任务与专题须传入 `--year` 与 `--title-en`；其他模板传入 `--title-en` 时同样按模板规范把英文标题和各节英文描述写入隐藏 Markdown 注释。公开内容不得包含凭据、私人联系方式或薪酬协议。
5. **发布与核对**：仅起草时交付草稿；用户明确要求发布后再调用 GitHub 创建 Issue 工具或 `gh api repos/missionhub-oss/mfcp/issues --method POST --input <draft-dir>/prepared/issue.json` 提交。创建后重新读取 Issue，核对标题、正文、原生 `type.name`、标签与 Assignee 并返回链接。
