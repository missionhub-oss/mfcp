---
# SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
# SPDX-License-Identifier: MIT
name: mfcp-create-issue
description: 为 missionhub-oss/mfcp 创建或起草 GitHub Issue，先确认任务难度、年度及关键参数，再按当前表单设置正文和标签，为实践任务设置原生 Task 类型。用户要求向 MFCP 发布任务、报告问题或提出建议时使用。
---

# MFCP Issue 创建

目标仓库为 `missionhub-oss/mfcp`，仓库数字 ID 为 `1428030862`。使用远端默认分支的当前表单与规则；所有字段由真实资料支持。技能保存在本仓库，不安装全局副本。

## 选择入口

| 意图 | 模板 |
| --- | --- |
| 创建多阶段专题大单（Group） | `00-group.yml` |
| 发布实践任务 | `01-task.yml` |
| 报告 MFCP 资料或流程问题 | `02-bug.yml` |
| 提出资料或培养流程改进 | `03-improvement.yml` |
| 参与流程或技术求助 | `04-question.yml` |

任务申领、进展、成果提交、导师评估和组织者复核使用原任务评论，回复按 `mfcp-reply-issue` 技能保持 3 到 5 句自然语言。读 `CONTRIBUTING.md` 确认当前要求；用户明确要求发布评论时才发送。上游缺陷按上游流程处理，MFCP 可以记录相关实践任务。请求创建独立评估 Issue 时，说明现行评论流程。

## 创建任务前主动确认

先提取本次对话已经明确的信息。对尚未明确的难度和年度，必须先向用户询问；模板默认值、当前日期和检索结果都不能代替用户选择。已有明确答案时直接沿用，批量任务可以沿用用户给出的统一要求。

按北京时间的当前日期计算今年与明年，并查询标签目录和 `programs/<year>/rules/`。只提供当前年份及以后的年度，用户给出过去的年份时说明限制并请其重新选择。提问时写出具体年份，例如：“这个任务按 L0–L4 中哪个难度准备？面向今年（2026）还是明年（2027）？目前已发布的年度为 2026。”每次使用时根据实际日期和已发布规则更新年份。

将其他缺失的关键参数集中询问，避免逐个打断用户：

| 信息 | 需要确认的内容 |
| --- | --- |
| 项目与问题 | Zephyr、Linux、Yocto、Humanize 或 QEMU；真实问题、上游链接及任务范围 |
| 难度 | L0–L4、难度依据，以及是否还需要导师评定 |
| 年度 | 明确的四位数字年份；是否已有对应规则和标签 |
| 交付与验收 | 预期成果、验证方法、上游合入条件、目标仓库的共同作者标签与 DCO 要求、独立导师配置 |
| 实践条件 | QEMU 或真实硬件、所需知识、环境与版本约束 |
| Mentor | 已确认的 GitHub 用户名，或明确记录待协调及所需指导 |
| 负责人 | 开放申领，或用户明确指定的已注册成员 |
| 时间 | 时间安排与依赖事项 |

可以结合已核实事实给出难度建议和理由，再请用户确认。支持异步提问时，一次提出关键问题，并继续查证上游资料和重复任务；收到必要答案前保留草稿。用户选择尚未发布的年度时，说明缺少的年度规则或标签，不回退到其他年份，也不自行新建年度规则。用户明确选择“待导师评定”时保留草稿，不擅自添加难度标签。

用户确认后，显式更新对应内容：项目和难度写入当前表单字段，项目、难度和年度写入标签；时间、环境、交付及验收条件写入各自字段。Mentor 未确认时如实写明待协调。只有用户明确指定负责人时才设置 Assignee，开放申领的任务保持未分配。

填写或更新验收条款前，读取实际交付仓库当前的贡献指南和维护者要求，按
[上游协作者标签与 DCO](references/upstream-signoffs.md) 核对项目差异。
以实际交付仓库判定规则，Sashiko、openRuyi、ELISA 与 flowverse 不能仅按
MFCP 项目分类套用 Linux、Zephyr 或 Humanize 的规则。未规定共同作者格式时
采用 Linux 约定；上游有特殊规定时优先适用，并在任务中给出来源链接。

导师实际参与补丁创作时，经本人明确同意添加共同作者身份；仅指导或评审时
按实际贡献填写经授权的评审、测试或建议标签。采用 Linux 格式时，逐一配对
`Co-developed-by` 与同一人的 `Signed-off-by`，本轮补丁提交者的签署放在最后；
项目使用 `Co-authored-by` 或另有签署顺序时按该项目执行。`git commit -s`
只增加当前提交者的签署，共同作者标签须手动补齐并由本人确认。
使用本人确认的真实拉丁字母全名与邮箱，中文姓名使用完整拼音，作者签署
身份与 commit Author 一致；项目更具体的身份要求优先适用。
上游明确不要求 DCO 时须注明该例外，不能将通用签署示例写成上游强制规定。
`governance.json` 的导师签署资料只提供身份依据，不证明导师参与共同创作。
`github_login` 和命令中的账号参数填写 GitHub 用户名。

批量更新既有任务时保留每项技术验收条件、构建与测试要求、验证证据及合入
条件，仅调整协作者标签与 DCO 条款。保存原正文和更新结果，发布后重新读取
并核对所有任务，保持状态、负责人、导师配置、难度与年度不变。

涉及上游合入和经验结算时，核对所选年度生效规则的 `upstream_repositories`。
openRuyi 任务选择 `Linux`，使用 `project/linux` 标签；`2026.v4` 接受
`openRuyi-Project/openRuyi` 的软件包 PR 和 `openRuyi-Project/homepage` 的文档 PR。
核对具体软件版本、目标体系结构、真实构建与运行证据，以及上游的 Agent 使用规则。
Humanize 使用 `project/humanize` 标签；2026 年的 `2026.v3` 规则接受
`humanfia/humanize` 的 PR，`2026.v7` 起同时接受 `humanfia/flowverse` 的 flow 清单 PR。
Sashiko 任务选择 `Linux`，`2026.v5` 接受
`sashiko-dev/sashiko` 的 PR。新任务首次结算保存规则版本，已有任务使用已记录的版本。
QEMU 使用 `project/qemu`，`2026.v6` 接受 `processmission/qemu` 默认分支 `devel` 的 PR。
面向 QEMU 上游邮件列表的任务关联 `qemu-devel@nongnu.org` 和公开邮件线程，
记录补丁版本及最终合入提交；自动结算使用已准入仓库的 GitHub PR 链接。
成果合入后，维护者使用 `settle <上游 PR 链接>` 完成校验与结算，Bot 随后关闭 Issue。

## 读取与准备

1. 使用 GitHub 连接工具读取目标仓库信息、默认分支的 `CONTRIBUTING.md`、`docs/levels.md`、`.github/labels.json`、所选年度规则和选定表单。优先使用连接工具检索开放与关闭的相关 Issue；缺少所需能力时使用 `gh api`。找到已有同一任务时读取其正文和评论，避免重复创建。
2. 本技能的 `scripts/prepare.rb` 使用已认证的 GitHub CLI 获取默认分支提交，并从该提交读取表单和标签目录。运行 `--inspect` 查看真实字段、说明、必填标记和选项。需要 Ruby、Psych YAML 库及 GitHub CLI；缺少依赖时安装对应依赖或说明阻碍。
3. 在当前工作目录创建本次专用的中间目录；位于 Git 仓库时先加入 `.git/info/exclude`。使用文件编辑工具写入答案 JSON，以表单字段 `id` 为键。单选为选项完整原文字符串，多选为完整原文字符串数组。任务与专题的文本字段写成 `{"zh": "中文内容", "en": "English text"}`，两种语言表达同一内容；`@用户名` 这类不含中文的内容可以直接写字符串。其他表单的文本字段为字符串。只使用所选表单的字段。
4. 根据用户确认的信息、仓库资料和真实问题记录填写字段。年度作为原生标签传给脚本，不在正文额外增加年度字段。导师未确定时按表单要求填写需要的指导。可选字段可以省略。实践任务（`01-task.yml`）在 `### 导师` 之前固定包含 `### 交流群与每周交流会` 段落（纯 Markdown 正文，不使用 `[!TIP]` 提示框；默认已内置飞书总群、Discord、区域 QQ 群及每周四 MFCP Meetup / 每周五进展答疑周会入口，`answers.json` 无需覆盖该字段）。

## 正文撰写风格与排版规范

创建或更新实践任务（`01-task.yml`）与专题大单（`00-group.yml`）时，遵循以下表达与排版规范：

1. **中文显示，英文写在注释里**：Issue 标题、`###` 章节名和正文在 GitHub 上显示中文；英文标题、项目、建议难度写在正文顶部的 `<!-- mfcp:task ... -->` 注释，各章节的英文版本写在标题下方的 `<!-- mfcp:section <id> ... -->` 注释，由网站切换语言时读取。项目与建议难度不在正文中显示。完整格式见 [`docs/issue-format.md`](../../../docs/issue-format.md)，`prepare.rb` 按此生成；直接编辑既有 Issue 时同时更新中文内容和对应的英文注释。
2. **问题背景通俗易懂、富有人文关怀**：撰写 `### 问题背景` 与 `### 背景与专题总目标` 时，避免冰冷、枯燥、堆砌参数的纯报告腔；站在第一次打开 Issue 的同学与开发者视角，用平实自然的日常语言先讲清“大家在开发或使用中遇到了什么真实不便、为什么这件事值得做、做完后会带来怎样让人欣喜的变化”，语气真诚温和、包容鼓励，让人有亲近感和动手的意愿，再顺畅衔接到代码位置与技术边界。
3. **涉及目录结构时使用 Markdown `tree` 代码块**：在专题介绍或任务说明中介绍仓库模块划分与源码层级时，不要把一串路径挤在段落或括号里，改用 Markdown 代码块以 `tree` 命令树形结构展开，并在关键目录旁附简短单行注释，方便读者一眼看清整体脉络。

技能随仓库保存在 `.agents/skills/mfcp-create-issue/`。命令中的技能目录使用本次实际加载的目录：

```sh
ruby <skill-dir>/scripts/prepare.rb --template 01-task.yml --inspect
ruby <skill-dir>/scripts/prepare.rb --template 01-task.yml --answers <draft-dir>/answers.json --title '具体任务标题' --title-en 'Specific task title' --year 2026 --output <draft-dir>/prepared
ruby <skill-dir>/scripts/prepare.rb --template 00-group.yml --answers <draft-dir>/group-answers.json --title '具体专题标题' --title-en 'Specific group title' --year 2026 --category partner --output <draft-dir>/prepared
```

任务和专题的 `--title` 使用中文，`--title-en` 使用英文，主题标签按英文标题识别。`--year` 使用用户确认的年份。用户明确指定负责人时添加 `--assignee 用户名`，脚本核对注册记录和 GitHub 身份。创建专题大单（`00-group.yml`）时使用 `--category track|partner`（`partner` 自动附加 `group/partner` 标签），无需询问任务难度。非任务/非专题表单不传 `--year`。

## 创建专题大单（Group）规范

Group Issue 遵循「标签分类 + 顶部 HTML 注释元数据 + 精简人类可读正文」三层结构，禁止在正文中手写 `### Year`、`### Projects`、`### Chinese title`、`### Short label`、`### Category`、`### Host and partners` 等机器字段：

1. **分类与标签**：
   - 原生 Issue Type：`Group`；年度标签（如 `2026`）；不添加难度标签、不分配 Assignee、不直接结算经验值。
   - **技术专题（`track`）**：仅年度标签，项目归属自动从挂载的子任务汇总。
   - **联合培养 / 专项合作活动（`partner`）**：额外添加 `group/partner` 标签，自动在官网 `/activities/` 与 `/activities/<number>/` 独立活动页（含二维码与交流群入口）展示，同时保留在任务广场。
2. **创建前确认参数**：
   - 技术专题（`track`）：中英文标题、筛选短标签（`short_zh` / `short_en`）、年度、主导导师、技术背景与任务方向。
   - 联合培养活动（`partner`）：除上述项外，还需确认主办/协办方（`host`）、面向对象（`audience`）、开发板申请与联络人（`hardware`）以及交流群直达链接（`links`）。
3. **顶部 HTML 注释元数据块（`<!-- mfcp:group ... -->`）**：
   - 置于正文最顶部，GitHub 查看时完全隐藏，官网构建器（`shared/task-issue.mjs`）直接结构化解析；`prepare.rb --template 00-group.yml` 会根据 `answers.json` 中的对应键自动生成：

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

4. **人类可读正文与关联**：
   - 正文仅保留 `00-group.yml` 的 4 个核心章节：`背景与专题总目标`、`任务范围与方向`、`导师`、`参考资料`，各章节的英文版本写在标题下方的注释里。
   - 子任务仍作为独立 `Task` 创建或复用，通过 GitHub Sub-issues 挂载到对应 `Group` 下，存在前置条件时通过 Issue Dependencies（`blockedBy`）建立依赖。

脚本输出 `body.md`、`issue.json` 和 `source.json`。它根据回答生成项目、难度及年度标签，为实践任务设置原生 `type: Task`，检查年度规则存在、标签在目录和远端均存在，并按表单顺序生成 `### 原字段名称` 与回答。任务与专题省略未填写的可选字段，其他表单显示 `_No response_`。标题采用表单的 `title` 前缀。

## 标签与权限

- 创建或评论前，读取实际提交身份的 GitHub 用户名和数字 ID，检查默认分支 `participants/<小写用户名>.json` 中的登记，并核对文件内的 `github_login` 和 `github_id`。尚未登记或身份不匹配时保留草稿，指向 `participants/README.md` 的 Fork 与注册 PR 流程。使用连接工具与 CLI 时分别确认实际提交账号，避免混用身份。

- 任务使用原生 Issue Type `Task`、用户确认的项目标签、唯一的 `difficulty/level0` 至 `difficulty/level4` 标签及唯一的四位数字年度标签。年度须为北京时间的当前年份或未来年份，且已有对应规则与标签，不增加年度前缀。问题报告、建议和求助保留对应模板的默认标签。
- 专题大单使用原生 Issue Type `Group`（模板 `00-group.yml`），仅添加年度标签与可选 `group/partner` 标签（联合培养与专项合作活动），无需绑定项目标签（支持跨项目组织，页面自动汇总子任务所属项目），不添加难度标签、不分配 Assignee、不直接结算经验值；网页渲染元数据统一写入正文顶部 `<!-- mfcp:group ... -->` 注释块；子任务仍作为独立 `Task` 创建或复用现有 Issue，通过 GitHub Sub-issues（`addSubIssue`）挂载到对应 `Group` 下，存在前置条件时通过 GitHub Issue Dependencies（`addBlockedBy`）建立先后依赖。
- 实践任务同时设置 GitHub 原生 Issue Type 为 `Task`。通过连接工具创建时传入原生类型；工具缺少该字段时，使用保留 `issue.json` 中 `type` 字段的 GitHub REST 请求。页面统计及任务事件触发的构建以原生类型为准。
- 难度标签必须与 `mfcp:task` 注释中的难度一致，年度必须对应已发布规则。未确认时继续询问或保留草稿。发布前确认提交身份能够设置所选标签；权限不足时保留准备结果并说明需要维护者设置的内容。
- 指定 Assignee 时确认用户明确授权、该成员已注册且 GitHub 接受该分配；不推断负责人、Mentor 授权、Milestone 或其他标签。
- 正文填写 Mentor 用户名仅记录协作安排。用户明确要求正式配置 Mentor 时，再按 `docs/bot-command-examples.md` 检查权限并发送命令，核对 Bot 的结果回复。
- 用户要求起草时交付草稿。用户明确要求创建该 Issue，且必填事实齐备时可以提交，无需重复确认。泛泛讨论、调用本技能或生成草稿不构成发布授权。

## 校验与发布

1. 审阅 `body.md`：字段顺序与表单一致，标题具体，中英文内容一致，事实有依据，公开内容不含凭据、私人联系方式或薪酬协议。逐项核对技术验收条件完整、协作者标签名称与顺序符合目标仓库当前规则、DCO 由本人确认；明确区分上游强制要求、上游例外与 MFCP 的默认约定。脚本的格式校验不能代替事实核对。
2. 发布前重新核对北京时间的当前年份，拒绝所选年度已经早于当前年份的草稿；检查当前默认分支的表单和标签目录与 `source.json` 记录的版本是否一致，并核对所选年度规则及远端标签仍存在。若内容改变，重新准备草稿并检查新增必填条件；其他无关文件的更新无需重新准备。
3. 再次查询近期相关 Issue。存在等价记录时向用户返回该记录，保留当前草稿；用户明确要求独立事项时按其范围处理。
4. 优先调用 GitHub 创建 Issue 工具，目标固定为 `missionhub-oss/mfcp`，传入 `issue.json` 的标题、正文、标签及用户明确指定的 Assignee。使用 CLI 时执行 `gh api repos/missionhub-oss/mfcp/issues --method POST --input <draft-dir>/prepared/issue.json`。API 不会替调用者执行网页表单必填检查，因此必须先通过准备脚本。
5. 创建请求超时或返回结果不明时，先查询当前用户近期创建的 Issue，核对标题和完整正文。找到匹配项就读取并返回它；结果仍不明时停止自动重试，说明状态与草稿位置，避免重复发布。
6. 创建成功后读取该 Issue，核对目标仓库、标题、正文、原生 `type.name`、项目、难度、年度标签和 Assignee，返回真实链接。实践任务须确认 `type.name` 为 `Task`；GitHub 可能忽略权限不足的类型设置，应由有权限的维护者补设，类型设置完成后自动构建页面。读取不一致时说明具体差异，再按原授权修正；无法设置的字段如实报告，不重复创建 Issue。验证本技能时使用只读查询和本地草稿，保持远端 Issue 列表不变。
