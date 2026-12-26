<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission -->
<!-- SPDX-License-Identifier: MIT -->

# 2027 年培养安排

项目方向：

- [Zephyr](../../projects/zephyr/README.md)：Zephyr RTOS 上游主线与端侧大模型引擎 [`missionhub-oss/zllm`](https://github.com/missionhub-oss/zllm)。
- [Linux](../../projects/linux/README.md)：内核贡献、Sashiko 评审资料与工具，以及 openRuyi 软件包维护、系统验证与文档。
- [Yocto](../../projects/yocto/README.md)
- [Humanize](../../projects/humanize/README.md)
- [QEMU](../../projects/qemu/README.md)：`processmission/qemu` 仓库与 QEMU 上游 `qemu-devel` 邮件列表。

参与流程见[参与规则](../../docs/program.md)，任务提议按[贡献指南](../../CONTRIBUTING.md)提交。

贡献者晋级采用 [2027 年晋级规则](progression.md)，自动化使用 [v1 规则](rules/v1.json)。
Zephyr 方向涵盖 `zephyrproject-rtos/zephyr` 上游主线及 [`missionhub-oss/zllm`](https://github.com/missionhub-oss/zllm)。
openRuyi 任务使用 `project/linux` 标签，上游目标为 `openRuyi-Project/openRuyi`
和 `openRuyi-Project/homepage`。Sashiko 使用 `project/linux`，上游目标为
`sashiko-dev/sashiko`。Humanize 任务使用 `project/humanize` 标签，
上游目标为 `humanfia/humanize`；工作负载 flow 的上游目标为
`humanfia/flowverse` 的清单。QEMU 任务使用 `project/qemu` 标签，
GitHub PR 目标为 [`processmission/qemu`](https://github.com/processmission/qemu)；
上游补丁通过 [`qemu-devel@nongnu.org`](https://lists.nongnu.org/mailman/listinfo/qemu-devel)
评审，并在任务中关联[公开邮件线程](https://lore.kernel.org/qemu-devel/)。
维护操作见 [Bot 操作说明](../../docs/progression-bot.md)。
