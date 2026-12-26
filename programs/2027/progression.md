<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission -->
<!-- SPDX-License-Identifier: MIT -->

# 2027 年贡献者晋级规则

当前规则版本为 `2027.v1`，机器读取的数量与积分条件保存在
[rules/v1.json](rules/v1.json)。整体标准与 2026 年最终生效版本（`2026.v9`）保持一致，
并在 Zephyr 方向补充纳入端侧大模型引擎仓库 `missionhub-oss/zllm`。每条晋级记录保存规则版本及文件 SHA。

任务通过 `2027` 标签选择本年度规则，通过 `difficulty/level0` 至
`difficulty/level4` 标签选择难度。多人共同完成任务时，将各位负责人列入 Assignees。
验收后，每位负责人按该难度获得全额经验，个人档案各记一次任务完成记录。
Mentor 指定和经验结算使用 [Bot 简短命令](../../docs/bot-command-examples.md)。

## 实践项目与上游仓库

`2027.v1` 支持 Zephyr、Linux、Yocto、Humanize 和 QEMU 五个实践方向。自动结算的任务成果需要合入
下列 GitHub 仓库之一；结算时按任务记录中的规则版本核对仓库。

| 项目 | 上游仓库 |
| --- | --- |
| Zephyr | `zephyrproject-rtos/zephyr`、`missionhub-oss/zllm`（含历史名 `missionhub-oss/llm-on-zephyr`） |
| Linux | `torvalds/linux`、`elisa-tech/wg-aerospace`、`elisa-tech/wg-lfscs`、`openRuyi-Project/openRuyi`、`openRuyi-Project/homepage`、`sashiko-dev/sashiko` |
| Yocto | `yoctoproject/poky`、`openembedded/openembedded-core`、`openembedded/meta-openembedded` |
| Humanize | `humanfia/humanize`、`humanfia/flowverse` |
| QEMU | `processmission/qemu` |

Zephyr 端侧大模型方向任务使用原生 Type `Task`、`project/zephyr`、`2027` 和已确认的难度标签，
上游目标为 `missionhub-oss/zllm`。openRuyi 的软件包维护、系统验证和文档任务归入 Linux，
使用原生 Type `Task`、`project/linux`、`2027` 和已确认的难度标签。
Humanize 任务使用 `project/humanize` 标签（按 `project_acceptance` 豁免强制 DCO 校验）；
工作负载 flow 的成果通过 `humanfia/flowverse` 的清单 PR 结算。
Sashiko 的 Linux 内核评审资料与工具任务归入 Linux，使用 `project/linux`。
QEMU 任务使用 `project/qemu`，GitHub PR 提交到 `processmission/qemu` 的默认分支 `devel`。

新任务首次结算按命令发生时间选择生效规则；`2027.v1` 自北京时间 2027 年 1 月 1 日
00:00:00 生效。已保存的任务继续使用其记录中的规则版本、文件 SHA 和积分条件。
除规则中显式声明例外的项目外，上游 PR 需要合入默认分支，每个补丁提交包含可核实的作者 DCO。
导师 DCO 为可选签署，结算核对导师配置授权和当前成员资格。

## L0 → L1

1. Fork 本仓库。
2. 从本人的 Fork 提交注册 PR，登记本人 GitHub 数字 ID 和用户名，并以本人真实姓名的英文全称签署 DCO，中文姓名使用完整拼音；通常将姓名各部分的首字母大写，也可以将姓氏全部大写。
3. 通过 JSON 格式与身份校验，由维护者审核并合入默认分支。

完成上述条件后，Bot 直接更新个人 JSON，记录 L1 等级、注册 PR 和合入提交。

## L1 → L2

同时满足以下条件后自动晋级：

- 至少完成 2 个 L2 或以上难度任务。
- 累计正式经验值至少 100。

任务难度 L0、L1、L2、L3、L4 分别计 0、10、30、60、100 分。
成果完成验收并合入上游后，由导师在任务中发表 `@mfcp-bot settle <上游 PR 链接>` 完成核对与结算。

## L2 → L3

累计正式经验值至少 300 分，其中至少完成 6 个 L2 或以上难度任务、
至少 2 个 L3 或以上难度任务。此外必须通过技术面试、导师能力评估及内部审核，
晋级 PR 由两名独立授权审核人员批准后合入。

## L3 → L4

L4 面向在某个领域具有公开影响力的贡献者（KOL），需持续参与上游维护与社区协作，
具备公开可核实的代表性成果，并由至少两名独立 L3 或 L4 贡献者推荐，经评估与双人审核后合入。

## 认定积分

对在某个领域已有公开影响力的贡献者，年度维护者可以用公开评论记录认定决定，
并通过参与者记录 PR 追加 `recognitions` 与晋级记录。L3 认定不低于 300 分，L4 认定不低于 500 分。
