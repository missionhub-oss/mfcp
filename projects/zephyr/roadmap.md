---
id: "zephyr"
title: "Zephyr 学习与贡献路线图"
subtitle: "从在 QEMU 跑通第一个示例，到独立承担模块开发并推进上游合入"
summary: "介绍如何上手 Zephyr RTOS 并向社区提交代码，涵盖环境搭建、提交与自检规范、PR 合并四项门槛、MAINTAINERS.yml 与 Discord 沟通、Assisted-by 披露和停滞跟进。"
updated_at: "2026-11-29"
upstream_repos:
  - label: "zephyrproject-rtos/zephyr"
    url: "https://github.com/zephyrproject-rtos/zephyr"
quick_links:
  - label: "官方文档"
    url: "https://docs.zephyrproject.org/"
  - label: "中文文档"
    url: "https://processmission.github.io/zephyr/"
  - label: "26 节课程"
    url: "https://github.com/missionhub-oss/mfcp/blob/main/projects/zephyr/learning-courses.md"
  - label: "贡献指南"
    url: "https://docs.zephyrproject.org/latest/contribute/guidelines.html"
  - label: "Merge List"
    url: "https://merge-list.zephyrproject.io/"
  - label: "Discord"
    url: "https://chat.zephyrproject.org/"
task_tags:
  - label: "L1 入门任务"
    query: "project=zephyr&status=available&level=1"
  - label: "L2 独立交付"
    query: "project=zephyr&status=available&level=2"
  - label: "设备驱动"
    query: "project=zephyr&status=available&tag=driver"
  - label: "SoC 与板卡"
    query: "project=zephyr&status=available&tag=board-soc"
  - label: "架构与内核"
    query: "project=zephyr&status=available&tag=arch-kernel"
  - label: "测试与 Twister"
    query: "project=zephyr&status=available&tag=testing"
related_blogs:
  - "zephyr-contribution-workflow"
  - "zephyr-ivshmem-flat-driver"
---

## 这个方向主要做什么

目前我们在 Zephyr 方向的任务主要集中在下面几块：

- **虚拟化**：虚拟化设备驱动、跨虚机共享内存通信（如 [ivshmem-flat 驱动](../../blogs/zephyr-ivshmem-flat-driver.md)）等相关能力。
- **高端 SoC 与板卡支持**：面向 SpacemiT K3、RK3588 这类中高端 SoC 及开发板的板级适配与外设驱动开发。
- **Architecture 体系结构与缺陷修复**：深入架构层代码做问题排查、漏洞挖掘与修复，以及配套的 Twister 测试和文档完善。

当然，这并不限制你的选择。我先把这些范围写清楚，是因为我们在这些领域里有活跃的维护者和评审者，你提交的改动更容易得到及时评审和推进；如果你在 Zephyr 的其他子系统里发现了想做的真实问题，也非常欢迎你自己在 MFCP 里开新坑。

## 为什么我建议你从 Zephyr 起步

如果你准备第一次向大型系统开源项目提补丁，我通常会建议你先从 Zephyr 入手：

- **自动化检查全**：提交格式、`checkpatch`、Kconfig、Devicetree 绑定、文档构建和大量 Twister 用例都有脚本把关，你在本地就能先跑一遍，提前把绝大多数低级错误拦下来。
- **Twister 一套命令通吃测试**：不管是 `native_sim`、QEMU 还是真实开发板，你用同一套 `west twister` 就能跑完并拿到可复现的日志，贴进 PR 评审者一眼就能看明白。
- **反馈周期短**：社区平时很活跃，你的 PR 发出去往往一两天内就会有人回应，很快能进入“修改、复测、回复”的节奏。
- **学到的东西后面能带走**：Kconfig、Devicetree 和设备模型都跟 Linux 内核一脉相承，你在这里摸熟了，后面转去做内核或驱动会顺手很多（完整流程也可以配合 [Zephyr 开源贡献实践](../../blogs/zephyr-contribution-workflow.md) 一起看）。

## 先跑通环境，再挑第一个任务

1. **先学 AI 贡献准则**：打开 [Zephyr 26 节课程](learning-courses.md)，我建议你先看第 8 章再碰代码，再按第 1–7 章把 Kconfig、CMake、Devicetree、设备模型、线程和驱动接口过一遍。
2. **在 Linux 或 WSL2 上跑通第一个 QEMU 示例**（步骤参考 [Getting Started Guide](https://docs.zephyrproject.org/latest/develop/getting_started/index.html)）：

```sh
python3 -m venv ~/zephyrproject/.venv
source ~/zephyrproject/.venv/bin/activate
pip install west
west init ~/zephyrproject && cd ~/zephyrproject && west update
west zephyr-export
west packages pip --install
west sdk install

cd zephyr
west build -b qemu_x86 samples/hello_world
west build -t run
```

看到串口打印出 `Hello World! qemu_x86` 后按 `Ctrl-A X` 退出，把工具版本和运行输出记下来。
3. **去任务广场挑边界清楚的任务起步**：到 [任务广场](../../tasks/?project=zephyr&status=available) 挑一个带 `project/zephyr` 标签的任务（文档修正、Twister/Shell 小缺陷、板级配置，或 UART、GPIO、I2C、PWM、Watchdog、RTC、Timer 等单外设驱动），在原 Issue 下用 3–5 句话说明你的背景、可投入时间和验证思路，等维护者将你加入 Assignees 再动工（细则见[任务申领说明](../../CONTRIBUTING.md#申领任务)）。熟练之后再往完整驱动、子系统特性或新 SoC/板卡支持（如 [ivshmem-flat 驱动](../../blogs/zephyr-ivshmem-flat-driver.md)、SpacemiT K3、RK3588）推进，大改动拆成一组可独立评审的系列 PR 会顺利得多。

## 提交规范与本地自检

你的提交信息按 `<area>: <imperative summary>` 写（标题不超过 72 字符，正文每行不超过 75 字符），最后带本人实名 `Signed-off-by:`：

```text
drivers: i2c: handle NACK status in transfer callback

Check the NAK flag before marking the transfer complete and return -EIO
so callers can distinguish a bus error from a timeout.

Signed-off-by: Your Real Full Name <your-email@example.com>
```

提 PR 之前，我建议你先把下面两行在本地跑绿，别把基础格式问题留给 CI：

```sh
./scripts/ci/check_compliance.py -c main..HEAD
west twister -p qemu_x86 -T tests/drivers/i2c -v
```

## PR 怎么合入、Issue 怎么提、Discord 怎么问

### 合并四项门槛

很多人第一次都会问我：“已经有人 Approve 了，怎么还没合？”你可以直接去 [Merge List](https://merge-list.zephyrproject.io/) 看，每个 PR 要过下面四关，全绿后发布工程师才会合入：

| 门槛 | 要求 | 你最容易卡在哪 |
| --- | --- | --- |
| 无冲突 | 能干净合进目标分支 | 主干往前走了产生冲突，需要你 rebase |
| CI 全绿 | 所有必过检查都绿 | 合规、Twister 或文档报错；出现 `ci <N>d` 标签表示上次完整 CI 已过去 N 天，合入前得重跑 |
| 有效 Approve | Assignee 批准，且累计至少 2 位有效批准，没有未处理的 Request Changes | 只有普通评审者点了批准，Assignee 还没批 |
| 评审窗口 | 标准 PR 48 个工作小时（不算周末），`trivial` 4 小时，`hotfix` 免等 | 刚开 PR，或者窗口期内又来了新意见 |

PR 一开出来，自动化脚本就会按根目录的 `MAINTAINERS.yml` 给你指派 Assignee 和 Reviewers（Assignee 不能是你本人）。拿到 Approve 之后你也别撒手不管，窗口期内主干冲突或新评论都可能把 PR 退回待处理状态。

### 提上游 Issue 与找对人

报上游 Bug 前先搜一遍已有 Issue；确认没有重复后按模板填清 `git rev-parse HEAD`、SDK 版本、板卡或仿真目标、最小复现命令和完整纯文本日志。

想知道某个文件归谁管，查 `MAINTAINERS.yml` 或者直接跑：

```sh
python scripts/get_maintainer.py path drivers/i2c/i2c_nrfx_twim.c
```

平时讨论都在 [Zephyr Discord](https://chat.zephyrproject.org/) 对应子系统的公开频道里。提问时把你在做什么、环境版本、最小复现命令和试过什么一次性写清楚，大家才好接得上话。

## 用 AI 时请守住这几条

Zephyr 欢迎你用 AI 编码助手，但要按[官方贡献指南](https://docs.zephyrproject.org/latest/contribute/guidelines.html#ai-coding-assistants)来：

- **如实写 `Assisted-by:`**：提交信息里加上 `Assisted-by: <Agent>:<Model> [Tools]`，工具位只列专门分析工具（比如 `coccinelle`），不用写 `git`、`gcc`、`make`。官方示例是 `Assisted-by: Claude:claude-opus-4.6 coccinelle`。
- **DCO 必须你自己签**：AI 不能写 `Signed-off-by:`。你发出去的每一行代码都要自己读懂、测过，并确认符合 Apache-2.0 许可证和来源要求。
- **自动评审建议自己把关**：PR 上常有 GitHub Copilot 这类自动建议，采纳前先结合上下文核对，我见过不少直接点应用结果引出新错的例子。
- **别替 AI 传话**：评审者花时间写意见是想听你的判断。先自己看懂意见、改完复测，再用你自己的话简短回复改了什么、怎么测的，千万别把评论原文丢给 AI 再把回答直接贴回去。

## PR 卡住怎么礼貌跟进

Zephyr 每天挂着几千个 PR，大部分维护者都是在工作之余兼职看评审。在催任何人之前，你先自查一遍：CI 绿了没有、有没有冲突、48 个工作小时满没满、每条意见是不是都回过并点了“Re-request review”。

- **1 周没回音**：在原 PR 评论区礼貌 `@` Assignee 或对应区域维护者，顺带附上你最新的 rebase 和测试结果。
- **2 周还没动静**：去 Discord 官方 `#pr-help` 频道贴上 PR 链接、涉及区域和一两句背景。

```text
Hi @<assignee>, a gentle ping on this PR. I rebased onto main (<short-sha>)
and reran `west twister -p <board> -T <test_path>` — all checks pass.
Could you take a look when you have time? Thanks!
```

> [!WARNING]
> 这一条我必须反复强调：不要通过 Discord 私信或私人邮件去私聊维护者催合入。所有跟进和技术讨论都留在公开 PR 或公开频道里，保持耐心，只聊技术事实和测试数据。

## 顺手记下你的协作笔记

做任务的时候，顺手在 MFCP 任务 Issue 评论区用 3–5 句话同步进展；踩过的坑、核对过的寄存器和管用的 Twister 命令，整理成别人照着做就能复现的笔记留下来。发公开笔记之前，记得把里面的凭据、本地路径和私人信息清干净。
