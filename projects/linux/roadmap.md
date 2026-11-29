---
id: "linux"
title: "Linux 学习与贡献路线图"
subtitle: "从内核邮件列表、openRuyi、Sashiko 与 ELISA 起步，走到独立维护一个方向"
summary: "介绍 Linux 方向的四个实践入口，涵盖环境与纯文本发信准备、内核补丁与邮件格式、openRuyi/Sashiko/ELISA 验证、AI 工具政策以及评审停滞跟进。"
updated_at: "2026-11-29"
upstream_repos:
  - label: "torvalds/linux"
    url: "https://github.com/torvalds/linux"
  - label: "openRuyi-Project/openRuyi"
    url: "https://github.com/openRuyi-Project/openRuyi"
  - label: "openRuyi-Project/homepage"
    url: "https://github.com/openRuyi-Project/homepage"
  - label: "sashiko-dev/sashiko"
    url: "https://github.com/sashiko-dev/sashiko"
  - label: "elisa-tech/wg-aerospace"
    url: "https://github.com/elisa-tech/wg-aerospace"
  - label: "elisa-tech/wg-lfscs"
    url: "https://github.com/elisa-tech/wg-lfscs"
quick_links:
  - label: "内核文档"
    url: "https://docs.kernel.org/"
  - label: "补丁投稿指南"
    url: "https://docs.kernel.org/process/submitting-patches.html"
  - label: "邮件客户端指南"
    url: "https://docs.kernel.org/process/email-clients.html"
  - label: "lore 邮件归档"
    url: "https://lore.kernel.org/"
  - label: "openRuyi 文档"
    url: "https://www.openruyi.cn/docs/"
  - label: "Sashiko"
    url: "https://github.com/sashiko-dev/sashiko"
task_tags:
  - label: "L1 入门任务"
    query: "project=linux&status=available&level=1"
  - label: "L2 独立交付"
    query: "project=linux&status=available&level=2"
  - label: "文档与翻译"
    query: "project=linux&status=available&tag=docs"
  - label: "软件包维护"
    query: "project=linux&status=available&tag=packaging"
  - label: "内核与体系结构"
    query: "project=linux&status=available&tag=arch-kernel"
  - label: "测试与验证"
    query: "project=linux&status=available&tag=testing"
related_blogs:
  - "linux-contribution-workflow"
  - "qemu-riscv-performance-optimization"
---

## 这个方向主要做什么

Linux 方向的任务整体分成两大块，你可以按自己的兴趣和基础来选：

- **面向 Linux 内核**：上游内核邮件列表里的子系统修复、架构与驱动改动、中文文档核校，以及围绕内核评审和安全分析的 Sashiko、ELISA 实践。
- **面向 Linux 发行版**：围绕 openRuyi 的 RISC-V 发行版软件包维护，以及未来的 ProcessONE 发行版，涵盖 RPM 构建升级、QEMU 镜像验证与发行版指南和测试文档。

当然，你的探索可以超出这两块。我先把这些重点讲清楚，是因为我们在内核和发行版这两条线上都有活跃的维护者和评审者，推进起来更顺畅；如果你想在 Linux 生态的其他领域做真实贡献，也非常欢迎你自己在 MFCP 里开新坑。

| 入口 | 我建议你做的第一件事 | 上游渠道 |
| --- | --- | --- |
| Linux 内核 | 核校 `Documentation/translations/zh_CN/` 译文，或验证并修复子系统问题 | 目标子系统公开邮件列表 |
| openRuyi | 升级一个 RISC-V RPM 软件包并在 QEMU 镜像中验证，或完善文档 | `openRuyi-Project/openRuyi`、`openRuyi-Project/homepage`（GitHub PR） |
| Sashiko | 找一封公开评审，补充一条有出处的维护者笔记或规则 | `sashiko-dev/sashiko`（GitHub PR） |
| ELISA | 复现工作组安全分析步骤，或记录 `PREEMPT_RT` 实验配置与延迟 | `elisa-tech/wg-aerospace`、`elisa-tech/wg-lfscs` |

> [!IMPORTANT]
> 开工前我提醒你留意一下结算规则：MFCP 2026 自动结算需要上面 6 个准入仓库默认分支中已合入的 GitHub PR，且每个提交都要有你的实名 DCO。内核补丁走邮件列表，公开线程和合入提交记录你的实践成果；认领前先和导师确认好验收与结算方式（细则见 [2026 年晋级规则](../../programs/2026/progression.md)）。

## 起步准备与认领任务

1. **先读懂一组真实补丁邮件**：打开 [lore.kernel.org](https://lore.kernel.org/)，挑一组完整的公开补丁系列（比如 [OpenRISC v5 系列](https://lore.kernel.org/openrisc/20250905181258.9430-1-chenmiao.ku@gmail.com/T/) 和 [v4 评审讨论](https://lore.kernel.org/openrisc/CAKxVwgdGe59F=giPXsukmQDO=XY58BH2gAMCV6uCR=vmwkAyyQ@mail.gmail.com/T/)），对照看 Cover Letter、`diff` 上下文，以及新版如何回应评审意见。
2. **跑通一项本地构建**：在 Linux 环境里任选一项并保存日志——编一个内核在 QEMU 里启动到控制台，或跑 `make htmldocs` 检查中文文档，或按 [openRuyi 指南](https://www.openruyi.cn/docs/guide/new-contributor-guide/)编出一个已有 RPM 包。
3. **自己先演练一遍纯文本发信**：按[邮件客户端指南](https://docs.kernel.org/process/email-clients.html)配好 `git send-email` 或 `b4`，再准备 `neomutt` 或 [CRIEW](https://github.com/ChenMiaoi/CRIEW) 读线程。第一次发信只发给你自己（或者用 `b4 send --reflect`），把收到的原始邮件存下来，在同基线的干净分支跑 `git am`，确认 diff 和制表符没有被邮件服务改坏。
4. **去任务广场挑边界清楚的任务开始**：到 [任务广场](../../tasks/?project=linux&status=available) 挑一个带 `project/linux` 标签的任务，读清要求和讨论后在原 Issue 留言说明你的背景、可投入时间和验证计划，等维护者设好唯一 Assignee 再动工（流程见[任务申领](../../CONTRIBUTING.md#申领任务)）。习惯一个 commit 只解决一件逻辑事，并给评审者留下基线 SHA、复现命令和改前改后结果；遇到经常评审你补丁的维护者，记下他们关心的问题，新版提前处理并在 changelog 里致谢。

## 内核补丁、邮件格式与其他子方向验证

### 准备内核补丁

1. 查 `MAINTAINERS` 里的 `F:`、`T:`、`P:` 选对维护树（通用文档一般走 `docs-next`，`linux-next` 只有在维护者要求时才拿来当基线），导出时用 `git format-patch --base=auto`。
2. 保证系列里的每个中间提交都能独立编译通过，不要把 `git bisect` 弄断。
3. 每个补丁都跑一遍 `scripts/checkpatch.pl <patch>` 和 `scripts/get_maintainer.pl <patch>`，对照 `MAINTAINERS` 核对 `To`/`Cc`，别把无关人员一股脑抄送进去。

常用提交标签你记住下面这张表就够用（完整细则看[内核补丁投稿指南](https://docs.kernel.org/process/submitting-patches.html)）：

| 标签 | 怎么用 |
| --- | --- |
| `Signed-off-by:` | 本人实名 DCO，多人签署时最后一条是实际投稿者，AI 不能签 |
| `Co-developed-by:` | 共同作者，下一行必须紧跟对方本人提供的 `Signed-off-by:` |
| `Reported-by:` / `Suggested-by:` | 标注问题报告者或方案建议者，私下提供的信息要先征得对方同意 |
| `Tested-by:` / `Reviewed-by:` / `Acked-by:` | 只能加对方明确给你的标签；实质改写后请对方重新确认 |
| `Fixes:` / `Link:` / `Closes:` | 标明引入缺陷的 12 位 SHA 与原标题，或链接公开讨论和缺陷报告 |

### 常见列表与发信习惯

| 列表 | 发信前先核对 |
| --- | --- |
| `linux-doc` | 尽量基于 `docs-next` 并构建 HTML 看页面；涉及特定驱动或架构时同时抄送该子系统 |
| `linux-riscv` | 核对目标维护树并写清 QEMU/硬件配置；涉及扩展时注明规范版本和批准状态 |
| `netdev` | 修复走 `net`、新开发走 `net-next`，带 `--subject-prefix='PATCH net'` 或 `'PATCH net-next'`，留意合入窗口关闭公告 |
| `linux-kernel` | 仍先找具体子系统的维护者和列表，按 `MAINTAINERS` 确认是否需要抄送 LKML |

- 补丁直接放进 `text/plain` 正文，关掉 HTML、`format=flowed`、自动折行和自动删除行尾空格的功能，别把 `.patch` 当附件发。
- 回复评审一律用 `Reply-All` 保留邮件列表和收件人，删掉无关引用，在对应意见下方**行内回复**，不要在整段引文最上面回信（Top-posting）。
- 多封补丁一定写 `[PATCH 0/N]` 封面信；修订发 `-v2` 开启新线程，在 `---` 下方写明相对上一版改了什么，并附旧版 lore 链接。

### openRuyi、Sashiko 与 ELISA 怎么验证

- **openRuyi**：按[打包规范](https://www.openruyi.cn/docs/guide/packaging-guidelines/)改 `SPECS/`，编出真正的 `riscv64` RPM，对源码包和二进制包跑 `rpmlint`，再到 QEMU 镜像里测安装与运行，把完整启动参数和日志贴进 PR。
- **Sashiko**：在 `projects/linux/prompts/maintainers/` 写一条有公开评审出处的约定，用 `paths` 或 `symbols` 限制命中范围；跑通 `cargo test test_shipped_maintainer_notes_parse`、`make check-pr` 和 `sashiko review --project sashiko HEAD`。
- **ELISA**：把硬件、内核版本和配置写清楚；做实时实验时记录负载、测量参数和实测延迟，标明是实机还是虚拟环境，别把 QEMU 的延迟拿去当实机结论。

## 用 AI 时你自己把关

- **Linux 内核**：主线已经移除了强制 `Assisted-by:` 标签（见提交 [`1e035297`](https://github.com/torvalds/linux/commit/1e035297ffdadf2184c3c773b8c098e372324aaf)）。原则很简单——谁提交，谁负全责。你自己审阅每一行改动、核对来源与许可证并签署 DCO；如果有重要的工具生成内容，按[工具生成内容指南](https://docs.kernel.org/process/generated-content.html)在 Cover Letter 和变更说明里交代所用工具、影响部分和验证方法。
- **openRuyi**：按 [AI 辅助贡献政策](https://openruyi.cn/community/policy/ai-contribution-policy/)，如果 AI 生成了主要部分且你没作实质修改，要在 PR 描述或评论中披露（别写进提交说明）；主仓库的 [`AGENTS.md`](https://github.com/openRuyi-Project/openRuyi/blob/main/AGENTS.md) 明确禁止 Agent 直接推送、开 PR/Issue 或代写公开回复。
- **先找根因再改代码**：别让 Agent 在下游加个判断把错误遮住。先复现并沿着调用链找到第一个出错的位置；连发一两轮没核查的低质量补丁，维护者对你署名和邮箱的信任很快就会耗光。

## 遇到分歧或久未回复怎么处理

收到意见时，我的习惯是先顺着对方指出的代码路径查一遍：真有错就直接说下一版怎么改；如果你仍坚持自己的判断，贴上相关函数、规范章节和同基线测试数据，平心静气讨论。

如果 1–2 周没人回复，你先查一下 lore、Patchwork、0-day/CI 反馈、收件人，以及是不是正碰上约两周的 Merge Window。在最新基线上复测一遍后，回到原线程用 `Reply-All`（或在原 PR 评论区）简短跟进一次：

```text
Hi,

I'm following up on [patch or PR title], which addresses [problem].
I retested it on [tree/branch and commit] on [date]; [build or test command]
passed on [configuration or platform]. Is there anything else I can provide
to help with the review?

Thanks,
[Your name]
```

> [!WARNING]
> 别为了催进度去私聊维护者，也不要反复催促或要求对方保证合入，保持公开、耐心，只讨论技术本身。

## 顺手记下你的笔记

我判断一篇笔记好不好用只有一个标准：别人拿到同一版本能不能直接复现。环境写清工具版本和命令，源码导读标出入口和关键路径，邮件复盘附上公开线程链接；发公开文档前记得把邮箱凭据、令牌和私人信息清理干净。
