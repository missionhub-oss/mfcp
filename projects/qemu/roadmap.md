---
id: "qemu"
title: "QEMU 学习与贡献路线图"
subtitle: "从启动第一个 RISC-V 客户机，到完成外设建模与上游邮件评审"
summary: "介绍 QEMU 方向的双轨协作方式，涵盖 virt 启动调试、外设与 qtest 验证、上游补丁准备、严格的代码来源规则以及停滞补丁跟进。"
updated_at: "2026-11-29"
upstream_repos:
  - label: "processmission/qemu (devel)"
    url: "https://github.com/processmission/qemu"
  - label: "qemu-project/qemu (upstream)"
    url: "https://gitlab.com/qemu-project/qemu"
quick_links:
  - label: "2026 训练营课程"
    url: "https://github.com/missionhub-oss/mfcp/blob/main/projects/qemu/learning-courses.md"
  - label: "中文文档"
    url: "https://processmission.github.io/qemu/"
  - label: "官方开发文档"
    url: "https://www.qemu.org/docs/master/devel/index.html"
  - label: "补丁投稿指南"
    url: "https://www.qemu.org/docs/master/devel/submitting-a-patch.html"
  - label: "代码来源要求"
    url: "https://www.qemu.org/docs/master/devel/code-provenance.html"
  - label: "qemu-devel 归档"
    url: "https://lore.kernel.org/qemu-devel/"
task_tags:
  - label: "可认领任务"
    query: "project=qemu&status=available"
  - label: "板级与 SoC"
    query: "project=qemu&status=available&tag=board-soc"
  - label: "外设与驱动"
    query: "project=qemu&status=available&tag=driver"
  - label: "测试与验证"
    query: "project=qemu&status=available&tag=testing"
  - label: "NPU 加速器"
    query: "project=qemu&status=available&tag=npu-accel"
  - label: "架构与内核"
    query: "project=qemu&status=available&tag=arch-kernel"
related_blogs:
  - "qemu-riscv-performance-optimization"
  - "linux-contribution-workflow"
  - "zephyr-ivshmem-flat-driver"
---

## 这个方向主要做什么

在 MFCP 里，QEMU 更多扮演支撑其他项目（Zephyr、Linux、openRuyi 等）的基础角色，目前任务主要聚焦在两块：

- **ARM64 与 RISC-V 的硬件支持**：新增或完善这两类架构下的板级、SoC、外设和加速卡模型，并补齐对应的 `qtest` 验证。
- **现有支持硬件的维护**：排查并修复已有板卡和外设的寄存器行为、中断、启动流程与性能回归问题。

这些范围是我们目前维护者和评审者最活跃的地方，任务推进效率高；同时我们绝不把你框死在这里，如果你在 QEMU 的其他架构或子系统里有想做的事，非常欢迎你自己在 MFCP 里开新坑。

## 先分清两个仓库怎么配合

做 QEMU 开发，我一般建议你先在 `processmission/qemu` 上把板子和外设跑通，等模型成熟了，再拆成干净的补丁逐项送给 QEMU 上游。如果你一开始就打算把某个模块送上游，记住从第一行代码起就按上游的代码来源规则来写。

| 你在做什么 | 往哪里提交 | 在 MFCP 任务里留什么 |
| --- | --- | --- |
| 板级、SoC、外设或算子开发 | `processmission/qemu` 的 `devel` 分支（GitHub PR） | 启动命令、测试结果、合入 PR 和 SHA；合入后由导师发 `@mfcp-progress settle <PR 链接>` 自动结算 |
| 把成熟模型送进 QEMU 主线 | 基于 `qemu-project/qemu` 的 `master` 发往 `qemu-devel@nongnu.org` | 公开邮件线程、系列版本、评审记录与最终主线 SHA（2026 自动结算凭证仍为准入仓库的 GitHub PR，见[晋级规则](../../programs/2026/progression.md)） |

## 先跑通 `virt`，再从单外设开始

1. **只编 `riscv64-softmmu` 先跑通**：按 [QEMU 训练营课程](learning-courses.md) 在 Linux 或 WSL2 配好依赖，拉下 `processmission/qemu` 的 `devel` 分支执行：

```sh
mkdir -p build-riscv && cd build-riscv
../configure --target-list=riscv64-softmmu
ninja qemu-system-riscv64
./qemu-system-riscv64 -M virt -m 256M -nographic -bios default
```

串口里打出 OpenSBI 的版本和平台名，说明客户机固件已经跑起来了，按 `Ctrl-A X` 退出。
2. **亲手做一次调试与追踪**：在上面的启动命令末尾加上 `-S -gdb tcp:127.0.0.1:1234`，另开终端用 `gdb-multiarch` 连上去单步（`set architecture riscv:rv64`、`target remote 127.0.0.1:1234`、`x/4i $pc`、`si`、`continue`）；再跑一遍加上 `-trace serial_write`，对照源码追一遍 `virt` 是怎么创建 QOM 设备、再把客户机写入送到 `MemoryRegion` 回调的。
3. **去任务广场认领外设或算子任务**：到 [任务广场](../../tasks/?project=qemu&status=available) 挑一个带 `project/qemu` 标签的任务，在原 Issue 里写清你打算验证什么行为，等维护者将你加入 Assignees 再动工。初次下手可以修地址表、补启动命令或复位测试；做单外设建模（UART、GPIO、I2C、PWM、Timer、RTC）时，对照芯片 TRM/Datasheet 核准寄存器偏移、宽度、复位值和中断清除逻辑，并用 `qtest` 断言每一步读数与中断电平；做算子任务则固定输入张量、布局和量化参数，用 difftest 对比参考实现或真机结果并说明容差依据。后续再逐步推进完整 Machine/SoC 集成、TCG 翻译或 RKNPU 多算子组合。

## 给 QEMU 上游准备补丁

1. 基于最新上游 `master` 拉主题分支，把文档、代码移动、功能改动和回归测试拆成逻辑独立的提交，每一步都能编过并跑通测试，比如：

```sh
meson test --suite qtest-riscv64 --print-errorlogs
```

2. 用 `b4`、`git-publish`，或者 `git format-patch --cover-letter -o outgoing upstream/master..HEAD` 配 `git send-email`；多补丁系列一定要写好 `0/N` 封面信。
3. 每个补丁都跑 `scripts/checkpatch.pl` 和 `scripts/get_maintainer.pl`，发到 `qemu-devel@nongnu.org` 并抄送 `MAINTAINERS` 匹配到的维护者和子列表。
4. 用 `text/plain` 把 diff 直接放进邮件正文，不用 HTML 或附件；回复评审一律用 `Reply-All` 行内回应，不要 Top-posting。
5. 修订时加 `--subject-prefix="PATCH v2"` 开启新线程整组重发，在封面信里写清变化并附上一版链接，单个补丁的变更记录放在 `---` 下方。某个补丁逻辑没大改就保留已拿到的 `Reviewed-by:`，实质改写过就去掉并请对方复核（细则见[上游补丁指南](https://www.qemu.org/docs/master/devel/submitting-a-patch.html)）。

| 常用标签 | 怎么用 |
| --- | --- |
| `Signed-off-by:` / `Co-developed-by:` | 本人实名 DCO；共同开发时 `Co-developed-by:` 下一行紧跟对方本人 `Signed-off-by:` |
| `Reviewed-by:` / `Acked-by:` / `Tested-by:` | 只记录对方明确给出的标签，并注意适用范围 |
| `Reported-by:` / `Resolves:` / `Fixes:` | 署名报告者、链接 GitLab Issue、写明引入问题的至少 12 位 SHA 与原标题 |

## 用 AI 前务必看清这条红线

> [!CAUTION]
> **QEMU 上游明确拒绝包含或源自 AI 生成内容的补丁**（见当前 `master` 的 `docs/devel/code-provenance.rst` 和 [Code provenance](https://www.qemu.org/docs/master/devel/code-provenance.html)）。哪怕你把 AI 生成的代码亲自读过、改写过、测过，仍然无法满足上游的 GPLv2 与 DCO 来源证明要求。

所以在这个方向里，我建议你把边界划得很清楚：

- 你可以用 AI 辅助学背景知识、查芯片手册和邮件归档、读源码、分析日志和排查问题。
- 所有准备送进 QEMU 上游的代码、测试、提交说明、封面信和评审回复，都必须由你自己独立编写。
- 在 `processmission/qemu` 里做探索时，进 PR 前同样要你自己全面审查、实测并实名签署 DCO；打算送上游的模块从一开始就亲手写。

## 补丁久未回复怎么礼貌跟进

跟进前先检查几件事：原线程有没有漏回的意见、收件人全不全、Patchew/CI 绿没绿、当前是不是处在 Soft Freeze 或 Hard Freeze；`processmission/qemu` 的 PR 则先看和 `devel` 有没有冲突。

等了 1–2 周还没动静时，回到原补丁或封面信上用 `Reply-All` 礼貌 `ping` 一次（进程使命 PR 就在原 PR 评论区提醒），附上最新的基线和实测结果：

```text
Hi all, a gentle ping on [series title]. I retested [device or workload]
on [commit] and observed [result]. The series and CI results are at [link].
Is there another case you would like me to check? Thanks for your time.
```

很多维护者都是兼职评审，别去私聊催促，也别要求对方限期合入，保持公开和耐心。

## 顺手记下实验和调试记录

我建议你重点把三类信息写清楚，这样下一个人接手能直接复现：

- **寄存器对照表**：芯片与手册修订号、偏移、位定义，把手册、实板和 QEMU 读数并排记下来，没证实的位单独标出。
- **启动与调试**：主机环境、QEMU SHA、镜像版本、完整启动命令，以及说明现象的 `-d` / `-trace` / gdbstub 片段。
- **性能对比**：固定基线和候选 SHA、输入负载、绑核和频率，预热后交替测量并保留原始耗时（实战思路可以参考 [QEMU RISC-V 性能优化实践](../../blogs/qemu-riscv-performance-optimization.md)）。
