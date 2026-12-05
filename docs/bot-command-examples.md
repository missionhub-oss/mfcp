<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission -->
<!-- SPDX-License-Identifier: MIT -->

# Bot 命令完整示例

在原任务 Issue 中发表普通评论，第一行写 `@mfcp-progress` 和命令。
复制示例时取代码块内部的内容。每次操作发表新评论，编辑旧评论不会执行。
将尖括号中的内容替换为真实 HTTPS 链接，并去掉尖括号；评估说明也需要
替换成实际结论。以下模板说明格式，实际验收和通过评估后再发表。

命令作者必须是 [Mentors Team](https://github.com/orgs/missionhub-oss/teams/mentors)
的有效成员，并满足各项操作的职责要求。
权限和运行方式见 [Bot 操作说明](progression-bot.md)。

## 查看命令结果

Bot 在原命令评论上标记处理状态：

- **👀 处理中**：命令正在执行，或等待任务按 Completed 关闭、CI 检查或晋级 PR 审核。等待条件会通过评论说明。
- **👍 成功**：操作完成后移除 👀，添加 👍。
- **失败**：移除处理表情，在同一 Issue 回复，@命令作者并附上原评论链接、失败原因和命令指南。

参数错误和不支持的命令也会收到回复。通过评估的命令评论经身份和职责
核验后，Bot 确认其可用作晋级证据；实际晋级仍需通过相应审核。
成功时通过表情确认；已有的失败或等待回复会更新为成功结果。
同一命令只保留一条结果回复，等待状态会随实际处理结果更新。
Bot 只调整自己的表情，保留其他用户添加的表情。
已经确认成功的回复保留当时的结果；后续人工调整记录在 GitHub 时间线或
贡献者历史中。回复失败会在定时处理时重试，不重复发放经验值。

## 使用 GitHub 分配任务

以 `hongquan-prog` 负责、`zevorn` 指导的任务为例，在 Issue 右侧完成：

| GitHub 字段 | 设置 | 用途 |
| --- | --- | --- |
| Assignees | 一位或多位已注册的贡献者 | 指定共同完成任务的负责人 |
| Type | `Task` | 使用 GitHub 原生 Issue Type 标记实践任务 |
| Labels | `difficulty/level1`，仅一个难度标签 | 指定任务难度为 L1 |
| Labels | `2026`，仅一个年度标签 | 选择已发布的 2026 年任务规则 |

设置 Assignee 就完成了任务分配。Bot 读取这些字段确定负责人、难度和年度。
新的实践任务表单默认带有 `2026`；已有任务需要维护者补充年度标签。
当前仅有 `2026` 年度标签，未来年度先发布对应规则，再增加如 `2027` 的标签。
共同完成一个任务时，把每位负责人加入 Assignees。例如，L2 任务结算一次，两位负责人各获得 30 XP。

## Mentor 代为分配任务：configure assignee

Mentor 没有仓库 Assignee 设置权限时，可以在该 Issue 发表：

```text
@mfcp-progress configure assignee @hongquan-prog
```

Bot 直接调用 GitHub 设置 Assignee，GitHub 时间线会记录这次分配。
例如，要同时添加 #348 的两位负责人，可以使用 `@mfcp-progress configure assignee @yydawx @yeyumeng7799`。
也可以分两条命令添加，已有负责人会保留。
这条命令只要求作者属于 Mentors Team，无需额外的年度维护者身份。
目标成员需要已经注册，并且是该 Issue 的作者，或已经在该 Issue 发表过
评论。仅在评论中被其他人 @提及不满足参与讨论的条件。

任务必须处于开放状态，且原生 Type 为 `Task`。Bot 不覆盖已有的其他
负责人，也不转移已经保存的任务贡献。后续对某位负责人的分配变更会使该人此前的分配命令失效。
负责人分配和 Mentor 配置可以按任意顺序完成。

## 指定 Mentor：configure

由 Mentors Team 成员发表。

```text
@mfcp-progress configure mentor @zevorn
```

也支持真实 GitHub 数字 ID，以下写法选择同一账号；选择一种写法即可：

```text
@mfcp-progress configure mentor 62325246
```

一个任务可以配置多位导师，每条命令添加一位导师。例如，已有 `zevorn`
时执行 `@mfcp-progress configure mentor @hongquan-prog` 会保留两位导师。
Bot 按 GitHub 数字 ID 去重。重复添加同一导师会刷新其登记信息和 DCO，
保留原配置证据及其他导师；内容一致时跳过 Issue 正文更新。

Mentor 必须已注册并属于 Mentors Team，同时在命令所属年度的
`programs/<year>/governance.json` 中登记 DCO。Bot 按导师的 GitHub
数字 ID 查找 `mentors[].signoffs`，读取默认分支当前提交中的签署记录。
每条记录填写 `Mentor Real Full Name <导师签署邮箱>`。姓名使用导师本人
真实姓名的英文全称，中文姓名使用完整拼音；通常将姓名各部分的首字母大写，
也可以将姓氏全部大写。由导师确认并
与其实际签署保持一致，Bot 添加 `Signed-off-by:` 前缀；
登记多个签署记录时逐条展示。缺少导师记录或同一 GitHub ID 对应多条
导师记录时，Bot 提示先完善 JSON。
配置时要求 Issue 的原生 Type 为 `Task`，可以在尚未分配负责人、
设置难度和年度时执行。
Bot 更新 Issue 正文现有的 `### Mentor / 导师` 区域，显示 Mentor
账号及可复制的 DCO 签署文本，保留职责说明及其他正文，替换 `TBD` 占位内容。
各位导师的配置命令链接保存在 HTML 注释中，供 Bot 校验，页面不显示。
验证并更新成功后，Bot 给命令添加 👍。原命令作为权限证据保留。
需要添加导师时发表新命令，保留原评论和已记录的导师授权。

已登记导师的 Issue 可通过重新处理原配置命令补充或更新 DCO；
定期检查任务时也会处理这些配置命令。仅展示导师账号的既有记录仍可用于
导师身份验证。已展示的 DCO 须与 JSON 一致，结算会检查该内容。

结算时，Bot 检查每位 Assignee 的注册记录、独立的导师、难度和年度标签。
导师审核成果后发送 `settle`，任务负责人不能结算自己的任务。
首次结算将负责人名单、导师配置、难度和年度规则版本写入各自的档案。Bot 在同一个提交中给每人记入全额经验和一次任务完成记录。个人上游 PR 数量按 PR 的实际作者统计。
每个上游补丁提交须包含作者 DCO，导师 DCO 为可选签署。结算仍要求已配置且
属于 Mentors Team 的独立导师，其配置命令须早于结算命令。
这里说明 MFCP 自动结算的校验要求。实际补丁的共同作者标签、DCO 与签署
顺序另按[目标仓库的贡献规范](../.agents/skills/mfcp-create-issue/references/upstream-signoffs.md)
和任务验收条款核对；导师实际参与创作时，经本人同意添加共同作者标签及
对应签署。上游不要求 DCO 的例外与 MFCP 的自动结算要求须分别说明。
已有任务的 Assignee、难度和年度须与记录一致；
误改时先恢复原设置，新的独立交付范围使用新任务。标签修改不会改变历史积分。

新任务的年度按北京时间计算，须为命令发生时的当前年份或未来年份，并有
对应的已发布规则。例如在 2026 年不能选择 2025 年，进入 2027 年后不能
为新任务选择 2026 年。已有任务继续使用记录中的年度；
重新处理历史命令时使用原命令时间。

## 结算经验：settle

审核任务成果、验证记录和上游 PR 合入情况后，由 Mentors Team 成员发表：

```text
@mfcp-progress settle <已合入的上游PR链接>
```

一项独立任务包含多个上游 PR 时，在同一条命令中列出：

```text
@mfcp-progress settle <第一个已合入PR链接> <第二个已合入PR链接>
```

Bot 校验通过并将经验与贡献记录写入默认分支后，自动把当前 Issue 关闭为
Completed。Issue 已被手动关闭为 Completed 时，同样发送该命令结算。
关闭事件可以重试已有的结算命令；上游 PR 链接由 `settle` 命令提供。
按 Not planned 关闭的任务需要重新打开后再申请结算。

结算需要满足：

- Assignee、难度标签和年度标签与任务记录一致。
- 已通过配置命令指定独立 Mentor，Mentor 当前仍有资格。
- PR 来自该年度支持的上游仓库，作者是负责人之一，且已合入默认分支。
- 每个补丁提交归属于负责人之一，并包含作者使用真实姓名英文全称签署的 DCO，
  中文姓名使用完整拼音；通常将姓名各部分的首字母大写，也可以将姓氏全部大写。
  作者的 `Signed-off-by` 姓名和邮箱与提交作者一致。
- 导师 DCO 为可选签署。Bot 核对独立导师的配置授权和当前成员资格，
  按配置顺序记录首位符合条件的导师。导师签名资料继续登记在年度
  `governance.json` 的 `mentors` 字段中，用于导师区域展示。
- PR 未在其他有效结算中重复计分。

个人记录更新成功并关闭 Issue 后，Bot 在原 Issue 中 @负责人并祝贺完成任务，
列出本次经验值和难度。同时满足 L2 条件时，Bot 额外发表晋级祝贺，注明原等级和新等级。
两类通知分别检查是否已经发送。自动关闭或通知暂时失败时，后续重试继续完成这些操作。

## 撤销结算：使用 Reopen issue

任务尚未完成时，使用 GitHub 的 **Reopen issue**。Bot 自动创建撤销 PR，
经独立授权人员审核并合入后扣除原结算经验。再次结算需要在撤销 PR 合入
之后发送新的 `settle` 命令。旧命令不会重新结算或自动关闭已重新打开的任务。

## 导师能力评估：endorse

独立 Mentor 在原任务 Issue 中发表，命令下面填写至少十个字符的实际结论：

```text
@mfcp-progress endorse @hongquan-prog L3

这里填写实际观察到的能力、对应证据，以及通过导师评估的理由。
```

L4 的导师评估格式：

```text
@mfcp-progress endorse @hongquan-prog L4

这里填写社区协作、指导新人等实际成果，以及通过导师评估的理由。
```

候选人不能评估自己。记录评估评论链接，供晋级申请引用。

## 面试通过：interview

由年度名单中的面试人员发表，面试人员同时需要属于 Mentors Team，
并且与该次导师评估者不同：

```text
@mfcp-progress interview @hongquan-prog L3 <公开面试结论链接>

这里填写本次面试考察范围、实际表现及通过结论，至少十个字符。
```

公开评论只记录可公开的结论和适当的引用，内部面试材料保存在受限位置。
将这条命令评论的链接用于晋级申请的 `interview` 参数。

## L4 推荐：recommend

推荐人必须已获 L3 或 L4 等级，同时属于 Mentors Team，并与候选人不同：

```text
@mfcp-progress recommend @hongquan-prog L4 <社区贡献证据链接> <指导新人证据链接>

这里填写实际协作经历、社区反馈与推荐理由，至少十个字符。
```

2026 年规则要求至少两名不同的合格推荐人分别发表评论，保留各自评论链接。

## 提交 L3 晋级审核：promote

由独立年度维护者发表，候选人需要满足年度规则中的积分和任务难度条件：

```text
@mfcp-progress promote @hongquan-prog L3 mentor <endorse评论链接> interview <interview评论链接>

这里填写申请晋级的实际依据，以及量化成果、导师评估和面试结论。
```

链接必须指向本仓库对应候选人、对应目标等级的真实评估命令评论。
Bot 创建晋级 PR，两名独立授权审核人员批准当前版本后按规则自动合入。

## 提交 L4 晋级审核：promote

由独立年度维护者发表，引用导师评估和至少两名推荐人的评论：

```text
@mfcp-progress promote @hongquan-prog L4 mentor <endorse评论链接> recommend <第一位推荐人的评论链接> <第二位推荐人的评论链接>

这里填写邀请或推荐依据、社区影响、指导新人经历和公开反馈。
```

Bot 通过晋级 PR 保存决定，人工审核条件按年度规则执行。

## 注册晋级使用原生 PR 流程

贡献者完成 Fork、提交本人注册 PR 并合入后，Bot 自动记录 L0 → L1，
在该 PR 中 @原作者，祝贺晋级并欢迎加入计划。这个流程无需 Mentor 参与，
也无需额外发表晋级命令。
