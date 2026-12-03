---
id: "linux"
title: "Linux 贡献指南"
subtitle: "如何让你的改动进入 Linux 内核与相关上游社区"
summary: "参考 Linux 内核官方《提交补丁》文档整理的贡献指南，覆盖源码树获取、改动描述、补丁拆分、代码风格与各子方向验证、收件人选择、纯文本邮件、DCO 与常用标签、标准补丁格式、基础树信息、AI 工具规则与参考文献。"
updated_at: "2026-12-03"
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
  - label: "提交补丁（中文）"
    url: "https://docs.kernel.org/translations/zh_CN/process/submitting-patches.html"
  - label: "邮件客户端指南"
    url: "https://docs.kernel.org/translations/zh_CN/process/email-clients.html"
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

对于想要将改动提交到 Linux 内核及相关上游社区的个人来说，如果不熟悉“规矩”，提交流程会让人畏惧。本文档包含一系列建议，可以大大提高你的改动被接受的机会。

本文档以较为简洁的行文给出了大量建议。关于内核开发流程的详细信息，参见[内核开发过程指南](https://docs.kernel.org/translations/zh_CN/process/development-process.html)。提交补丁之前要逐项核对的清单，参见[Linux 内核补丁提交检查单](https://docs.kernel.org/translations/zh_CN/process/submit-checklist.html)。设备树绑定相关补丁，请参阅 [Submitting Devicetree (DT) binding patches](https://docs.kernel.org/devicetree/bindings/submitting-patches.html)。部分子系统和维护者树有额外的工作流程要求，请参阅 [Subsystem and maintainer tree specific development process notes](https://docs.kernel.org/process/maintainer-handbooks.html)。

本文档假设你正在使用 `git` 准备改动。如果你不熟悉 `git`，最好先学习如何使用它，这会让你的上游开发过程轻松得多。

在 MFCP 中，Linux 方向重点覆盖两条主线：面向 Linux 内核的贡献（子系统缺陷修复、体系结构与驱动改动、`Documentation/translations/zh_CN/` 中文文档核校，以及围绕内核评审和安全分析的 Sashiko、ELISA 实践），以及面向 Linux 发行版的贡献（openRuyi 的 RISC-V 软件包维护、镜像测试与文档，以及未来的 ProcessONE 发行版）。范围不限于此；这两条线有活跃的维护者和评审者，推进更顺畅，若有其他真实的 Linux 生态任务，也欢迎直接在 MFCP 提出。

> [!IMPORTANT]
> 参与 MFCP 任务时，请先到[任务广场](../../tasks/?project=linux&status=available)选择带有 `project/linux` 标签的任务，并按[任务申领流程](../../CONTRIBUTING.md#申领任务)等待维护者确认负责人后再动工。MFCP 2026 自动结算要求改动以 GitHub PR 合入 6 个准入仓库的默认分支，且每个提交包含作者本人实名 DCO；Linux 内核补丁通过公开邮件列表合入，认领前请先与导师确认验收与结算方式（细则见[2026 年晋级规则](../../programs/2026/progression.md)）。

## 获取当前源码树

如果你手头没有当前内核源代码的仓库，请使用 `git` 获取一份。你需要先获取主线仓库，可以通过以下命令拉取：

```sh
git clone git://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git
```

但是，请注意，你可能不想直接针对主线树进行开发。大多数子系统维护者维护着自己的代码树，并希望看到针对这些树准备的补丁。请查阅 `MAINTAINERS` 文件中对应子系统的 `T:` 条目以找到目标树（例如通用文档通常基于 `docs-next`，网络修复与新特性分别对应 `net` 和 `net-next`，`linux-next` 仅在维护者要求时作为基线）；如果其中未列出，直接询问维护者即可。

如果你参与的是 Linux 方向的其他子项目，请直接从对应上游仓库拉取最新默认分支：

| 入口 | 常见任务 | 上游渠道 |
| --- | --- | --- |
| Linux 内核 | 核校 `Documentation/translations/zh_CN/` 译文、修复子系统与驱动缺陷 | 目标子系统公开邮件列表 |
| openRuyi | 升级 RISC-V RPM 软件包并在 QEMU 镜像中验证、完善打包与使用文档 | `openRuyi-Project/openRuyi`、`openRuyi-Project/homepage`（GitHub PR） |
| Sashiko | 结合公开评审补充带出处的维护者笔记或规则 | `sashiko-dev/sashiko`（GitHub PR） |
| ELISA | 复现工作组安全分析步骤或记录 `PREEMPT_RT` 实验配置与延迟 | `elisa-tech/wg-aerospace`、`elisa-tech/wg-lfscs` |

## 描述你的改动

描述你的问题。无论你的补丁是一行缺陷修复还是 5000 行新功能，都必须有一个底层问题促使你完成这项工作。说服审阅者相信有一个问题值得解决，让他们读完第一段后就能明白这一点。

描述用户可见的影响。直接崩溃和死锁很有说服力，但并非所有错误都如此显眼。即使是在代码审阅中发现的问题，也要说明它可能对用户产生的影响。记住，绝大多数 Linux 系统运行的是稳定分支或厂商定制内核，它们只会从上游挑选特定补丁，因此请包含有助于下游定位更改的信息：触发场景、`dmesg` 摘录、崩溃现象、性能退化、延迟尖峰、死锁等。

量化优化和权衡。如果你声称在性能、内存消耗、函数调用 `stack` 占用或二进制体积方面有所改进，请提供支撑数据，同时写明不明显的代价。优化很少零成本，通常需要在 CPU、内存与可读性之间取舍，或者在不同工作负载之间权衡。说明优化的预期缺点，以便审阅者评估成本和收益。

提出问题之后，详细描述你实际执行的技术细节。对审阅者来说，用简练准确的英文说明代码变化非常重要，这样他们才能核对代码行为是否符合你的意图。

如果你将补丁说明写成“标准格式”，维护者可以直接将其作为提交日志合入 `git` 历史，他们会非常感谢你。参见下文“标准补丁格式”一节。

每个补丁只解决一个问题。如果你的描述开始变长，这就表明你可能需要拆分补丁。请见下文“拆分你的改动”一节。

提交或重新提交补丁及补丁系列时，请包含完整的补丁说明和理由。不要只写这是第几版，也不要期望子系统维护者翻查早期版本邮件或外部 URL 来补全提交说明。补丁及其说明应当自成一体；一些审阅者可能根本没有收到过早期版本。

用祈使句描述你的变更，例如写 `make xyzzy do frotz`，不要写 `[This patch] makes xyzzy do frotz` 或 `[I] changed xyzzy to do frotz`，就像你在向代码库下达指令，要求它改变行为一样。

如果你要引用一个特定提交，不要只写 SHA-1 哈希，同时附上该提交的一行标题，以便审阅者明白它做了什么。例如：

```text
Commit e21d2170f36602ae2708 ("video: remove unnecessary
platform_set_drvdata()") removed the unnecessary
platform_set_drvdata(), but left the variable "dev" unused,
delete it.
```

请确保至少使用前 12 位 SHA-1 哈希。内核仓库包含海量对象，过短的哈希很容易冲突；即使今天 6 位前缀没有冲突，几年后也可能发生变化。

如果变更相关的讨论或背景信息可以在网上查阅，请添加 `Link:` 标签指向它。链接到邮件列表存档时，首选 `lore.kernel.org`，用邮件的 `Message-ID` 头（去掉尖括号）即可拼接 URL，并请确认链接有效且指向正确邮件：

```text
Link: https://lore.kernel.org/30th.anniversary.repost@klaava.Helsinki.FI
```

不过，即便没有外部链接，你的提交说明本身也要能够被直接读懂。除了附上邮件存档或缺陷报告 URL，还应在正文中概括相关讨论要点。

如果补丁修复了某个特定提交引入的错误（例如通过 `git bisect` 定位），请使用带有前 12 位 SHA-1 哈希和单行标题的 `Fixes:` 标签。为了便于脚本解析，不要把该标签折成多行；此标签不受 75 列折行规则限制。例如：

```text
Fixes: 54a4f0239f2e ("KVM: MMU: make kvm_mmu_zap_page() return the number of pages it actually freed")
```

下列 `git config` 配置可以让 `git log` 和 `git show` 直接输出上述格式：

```ini
[core]
        abbrev = 12
[pretty]
        fixes = Fixes: %h ("%s")
```

使用示例：

```sh
$ git log -1 --pretty=fixes 54a4f0239f2e
Fixes: 54a4f0239f2e ("KVM: MMU: make kvm_mmu_zap_page() return the number of pages it actually freed")
```

## 拆分你的改动

将每个逻辑更改拆分成一个单独的补丁。

例如，如果你的改动同时包含缺陷修复和性能优化，把它们拆成两个或多个补丁。如果你的改动修改了某个接口，并新增了一个使用该接口的驱动，把接口修改和驱动实现分成两个补丁。反过来，如果你把同一个逻辑改动拆成了好几个补丁，请将它们合并成一个。

记住：每个补丁都应当易于理解和验证，并能独立说明自身价值。如果一个补丁依赖另一个补丁，在描述中直接注明即可。

将改动拆分为补丁系列时，务必确保内核在应用系列中的每一个补丁之后都能正常构建和运行。使用 `git bisect` 追踪问题的开发者可能在任意位置切分你的补丁系列；如果你在中间引入了构建失败或运行故障，他们不会感谢你。

如果补丁系列实在无法压缩得更小，每次发送大约 15 个补丁，等待审阅和合入后再继续。

## 检查你的更改风格与验证结果

提交前请检查改动是否违反基本代码风格，详见[Linux 内核代码风格](https://docs.kernel.org/translations/zh_CN/process/coding-style.html)。如果不这样做，只会浪费审阅者的时间，并导致你的补丁被拒绝，甚至根本没有被阅读。

有一个重要原则：将代码从一个文件移动到另一个文件时，不要在移动代码的同一个补丁中修改代码逻辑。把“移动”和“修改”拆成两个补丁，能够让审阅者看清实际差异，也让工具正确追踪代码历史。

提交内核补丁前，使用样式检查脚本 `scripts/checkpatch.pl` 检查每个补丁。请注意，检查脚本应作为辅助指南，不要用它替代人工判断；如果你的代码按原样更清晰，可以保留，但你必须能够解释补丁中每一条告警的原因。脚本报告三个级别：

- `ERROR`：很可能出错的问题
- `WARNING`：需要仔细审阅的事项
- `CHECK`：需要斟酌的细节

在发送补丁或发起 PR 前，请完成真实构建和运行验证，并保存可复现的命令、基线版本与日志：

- **Linux 内核与文档**：在真实内核构建或 QEMU 启动中验证代码改动；修改文档或 `Documentation/translations/zh_CN/` 译文后运行 `make htmldocs` 检查输出页面与交叉引用。
- **openRuyi**：按[打包规范](https://www.openruyi.cn/docs/guide/packaging-guidelines/)修改 `SPECS/`，构建真实的 `riscv64` RPM，对源码包与二进制包运行 `rpmlint`，在 QEMU 镜像中验证安装、运行、升级或卸载，并附上完整启动参数与日志。
- **Sashiko**：在 `projects/linux/prompts/maintainers/` 中编写带公开评审出处的规则，使用 `paths` 或 `symbols` 限定作用域，并运行通过 `cargo test test_shipped_maintainer_notes_parse`、`make check-pr` 与 `sashiko review --project sashiko HEAD`。
- **ELISA**：写明硬件平台、内核版本、内核配置、工作负载与测试参数；实时实验明确区分实机与虚拟环境，不要把 QEMU 的延迟数据当作实机结论。

## 选择补丁收件人

始终通知改动所涉代码的子系统维护者。查阅 `MAINTAINERS` 文件与源代码提交历史确定收件人，`scripts/get_maintainer.pl` 在这一步非常有用；但请核对脚本输出，不要盲目把无关人员抄送进去。如果确实找不到子系统维护者，Andrew Morton（`akpm@linux-foundation.org`）充当最后的维护者。

通常还应选择至少一个邮件列表接收补丁副本。`linux-kernel@vger.kernel.org` 是所有补丁的默认列表，但该列表流量极大，许多开发者已不再逐封查看。在 `MAINTAINERS` 中查找子系统专属列表，你的补丁在那里会获得更多关注（许多内核列表托管在 [subspace.kernel.org](https://subspace.kernel.org/)）。切勿向无关列表群发邮件。

常见子系统列表发信前需特别核对的习惯：

| 列表 | 发信前核对要点 |
| --- | --- |
| `linux-doc` | 尽量基于 `docs-next` 并构建 HTML 检查页面；涉及特定驱动或体系结构时同步抄送该子系统 |
| `linux-riscv` | 核对目标维护树并写明 QEMU 或硬件配置；涉及扩展时注明规范版本和批准状态 |
| `netdev` | 缺陷修复基于 `net`、新开发基于 `net-next`，分别使用 `--subject-prefix='PATCH net'` 或 `'PATCH net-next'`，留意合并窗口关闭公告 |
| `linux-kernel` | 仍先查找具体子系统的维护者与专属列表，按 `MAINTAINERS` 确认是否需要抄送 LKML |

Linus Torvalds 是决定改动能否进入 Linux 内核的最终裁决者，他的邮箱是 `torvalds@linux-foundation.org`。他每天收到的邮件极多，一般情况下最好不要直接给他发补丁邮件。

如果补丁修复的是可利用的安全漏洞，请发送至 `security@kernel.org`。严重漏洞可能需要短期保密窗口以便发行版向用户发布更新，在这种情况下显然不应发往任何公开列表。参见[安全缺陷处理说明](https://docs.kernel.org/translations/zh_CN/process/security-bugs.html)。

修复已发布内核中严重错误的补丁应抄送稳定版维护者。方法是将下面一行放进补丁的签准区（不要直接填入邮件收件人栏）：

```text
Cc: stable@vger.kernel.org
```

同时请阅读[关于 Linux 稳定版发布的所有须知](https://docs.kernel.org/translations/zh_CN/process/stable-kernel-rules.html)。

如果改动影响了用户空间内核接口，请向手册页维护者发送手册页补丁或变更通知，并将用户空间 API 更改抄送至 `linux-api@vger.kernel.org`。

## 不要 MIME 编码，不要链接，不要压缩，不要附件，只要纯文本

Linus 和其他内核开发者需要直接阅读并逐行评论你提交的改动。对内核开发者而言，使用常规邮件工具直接“引用”你的代码并在任意位置插入评论至关重要。

因此，所有内核补丁都必须以纯文本（`text/plain`）内嵌在邮件正文中。最简单且推荐的方式是使用 `git send-email`（交互式教程见 [git-send-email.io](https://git-send-email.io/)）或 `b4`。

> [!WARNING]
> 首次配置发信环境后，先只把补丁发给自己（或使用 `b4 send --reflect`），将收到的原始邮件在同基线的干净分支上执行 `git am`，确认 `diff`、制表符和行尾空白没有被邮件服务破坏。如果不用 `git send-email` 而手动复制粘贴，务必关闭 HTML、`format=flowed` 和自动换行功能。

不要把补丁作为 MIME 编码附件发送，无论是否压缩。许多邮件客户端不会把 MIME 附件当作纯文本直接展示，导致别人无法在代码中行内评论，也会增加维护者处理补丁的成本，降低改动被接受的几率。只有在你的邮路确实损坏了补丁、且审阅者明确要求时，才可以例外使用 MIME 重发。

更多客户端配置细节，请参阅[Linux 邮件客户端配置信息](https://docs.kernel.org/translations/zh_CN/process/email-clients.html)。阅读与回复公开邮件列表线程可选用 `neomutt` 或 [CRIEW](https://github.com/ChenMiaoi/CRIEW)；新手也可以先在 [lore.kernel.org](https://lore.kernel.org/) 上对照阅读一组完整的公开补丁系列（例如 [OpenRISC v5 系列](https://lore.kernel.org/openrisc/20250905181258.9430-1-chenmiao.ku@gmail.com/T/)与 [v4 评审讨论](https://lore.kernel.org/openrisc/CAKxVwgdGe59F=giPXsukmQDO=XY58BH2gAMCV6uCR=vmwkAyyQ@mail.gmail.com/T/)），熟悉封面信、差异上下文与版本修订的写法。

## 回复审阅意见

你的补丁几乎肯定会收到审阅者关于改进方案的回复邮件。你必须逐条回应这些意见；让补丁被晾在一边的最快方式就是忽略审阅意见。

回复时务必使用 `Reply-All` 以保留邮件列表和所有收件人，删去无关引文，并在对应意见下方**行内回复**，不要在整段引文最上方回信（Top-posting）。即使某条提问最终不会引发代码改动，也几乎必然意味着代码注释或提交日志写得不够清楚，应当借此改进，方便下一位审阅者理解。

请明确告诉审阅者你在下一版准备做什么修改，并感谢对方花时间审阅。代码审阅耗时且耗神，审阅者有时会显得直接甚至暴躁。即便如此，也请保持礼貌、回到代码路径、规范原文与同基线测试数据本身展开讨论。发送下一版时，在封面信或单补丁的 `---` 分隔线下方附上版本变更记录（参见下文“标准补丁格式”一节）。

## 不要泄气或不耐烦

提交改动后，请耐心等待。审阅者很忙，未必能立即处理你的补丁。

通常你会在一周左右收到评论。如果没有收到任何回复，请先检查 lore、Patchwork、0-day/CI 机器人报告、收件人地址，以及当前是否正处于约两周的合并窗口（Merge Window）。在重新提交或跟进之前至少等待一至两周（合并窗口等繁忙时段可能需要更久）。

如果确实石沉大海，可以在最新基线上重新测试后，回到原线程用 `Reply-All` 简短跟进一次，或在等待数周后使用带有 `RESEND` 的主题重发未经修改的补丁：

```text
[PATCH Vx RESEND] sub/sys: Condensed patch summary
```

发布修改后的新版补丁（系列）时，不要加 `RESEND`——`RESEND` 只适用于重发之前完全未作修改的补丁，修改后的补丁应递增版本号（如 `v2`、`v3`）。切勿私聊催促维护者，也不要反复催问或要求对方承诺合入。

## 主题中包含 PATCH

由于发往内核邮件列表的邮件流量极大，补丁主题行通常以 `[PATCH]` 开头，方便维护者和开发者将补丁与普通邮件讨论区分开。`git format-patch` 与 `git send-email` 会自动为你加上该前缀。

## 签署你的作品——开发者来源认证

为了清晰追踪代码来源，尤其是那些经由多层维护者才最终进入主线的补丁，内核社区引入了“签署（sign-off）”流程。

“签署”位于提交说明末尾，用一行简明文字认证你编写了该补丁，或有权以开源许可传递该补丁。规则很简单：如果你能够认证下面这组声明：

### 开发者来源认证 1.1

对于本项目的贡献，我认证如下信息：

- (a) 这些贡献完全或部分由我创建，我有权利以文件中指出的开源许可证提交它；或者
- (b) 这些贡献基于以前的工作，据我所知，这些以前的工作受恰当的开源许可证保护，且根据文件中指出的许可证，我有权以同一开源许可证提交修改后的贡献（除非被允许使用其他许可证）；或者
- (c) 这些贡献由认证 (a)、(b) 或 (c) 的人直接提供给我，且我没有修改它。
- (d) 我理解并同意本项目及其贡献是公开的，贡献记录（包括我随贡献一起提交的个人记录与 sign-off）将被永久保存，并可随本项目或对应开源许可证一同再分发。

那么在提交说明末尾加入这样一行：

```text
Signed-off-by: Random J Developer <random@developer.example.org>
```

请使用你的真实姓名（抱歉，不能使用假名、GitHub 用户名或者匿名；MFCP 同时要求中文姓名使用完整拼音，参见[提交规范](../../CONTRIBUTING.md#提交格式与-dco)）。使用 `git commit -s` 会自动添加签署行，撤销提交同样需要签署，使用 `git revert -s` 即可。AI 工具不能签署 DCO。

作者签署之后的任何其他 `Signed-off-by:` 均来自处理和传递补丁的维护者。签署链应当反映补丁传递到子系统维护者并最终到达主线的真实路径，首个签署标明主要作者，最后一个签署必须是提交补丁的人。

## 何时使用 Acked-by:、Cc: 和 Co-developed-by:

`Signed-off-by:` 表示签名者参与了补丁开发，或处于补丁的传递路径上。

如果某人没有直接参与准备或传递补丁，但希望公开记录自己对补丁的批准，可以要求在变更日志中加入 `Acked-by:`。该标签常由受影响代码的维护者提供，表示其至少已审阅补丁并同意接受。`Acked-by:` 不一定覆盖整个补丁：如果补丁跨越多个子系统，某位维护者的 `Acked-by:` 通常只针对其负责的代码部分。

如果某人理应有机会评论你的补丁但尚未回复，你可以在签准区添加 `Cc:`。这是唯一无需对方明确同意即可添加的标签，用于记录该补丁已抄送给相关利益方。

`Co-developed-by:` 声明补丁由多位开发者共同完成，用于列出除 `From:` 之外的合作作者。由于它代表作者身份，每一条 `Co-developed-by:` 下方都必须紧跟该合作作者本人的 `Signed-off-by:`。`Signed-off-by:` 的顺序应尽量反映补丁的时间历史，最后一个 `Signed-off-by:` 必须是实际提交补丁的开发者。如果 `From:` 作者与邮件头 `From:` 一致，正文顶部的 `From:` 行可以省略。

由 `From:` 作者提交的补丁示例：

```text
<changelog>

Co-developed-by: First Co-Author <first@coauthor.example.org>
Signed-off-by: First Co-Author <first@coauthor.example.org>
Co-developed-by: Second Co-Author <second@coauthor.example.org>
Signed-off-by: Second Co-Author <second@coauthor.example.org>
Signed-off-by: From Author <from@author.example.org>
```

由合作作者代为提交的补丁示例：

```text
From: From Author <from@author.example.org>

<changelog>

Co-developed-by: Random Co-Author <random@coauthor.example.org>
Signed-off-by: Random Co-Author <random@coauthor.example.org>
Signed-off-by: From Author <from@author.example.org>
Co-developed-by: Submitting Co-Author <sub@coauthor.example.org>
Signed-off-by: Submitting Co-Author <sub@coauthor.example.org>
```

## 使用 Reported-by:、Tested-by:、Reviewed-by:、Suggested-by: 和 Fixes:

- `Reported-by:`：向发现并报告缺陷的人致谢。如果缺陷是以私下方式报告的，添加前请先征得对方许可。该标签仅用于缺陷报告，不要用于功能请求。
- `Tested-by:`：表示补丁已由指定人员在特定环境中测试通过，既告知维护者已完成的验证，也记录测试者的贡献。
- `Reviewed-by:`：表示审阅者已完成技术审阅，确认针对补丁提出的问题均已获得满意回应，且该改动在当前状态下具有价值、不含已知争议问题（但默认不构成法律意义上的担保）。任何认真完成审阅的开发者都可以给出该标签；来自熟悉该子系统的审阅者的 `Reviewed-by:` 会显著提高合入机会。
- `Suggested-by:`：表明补丁思路出自指定人员。若建议未在公开渠道发表，添加前同样必须征得许可。
- `Fixes:`：标明补丁修复了哪一个既有提交引入的错误，既便于溯源，也帮助稳定内核团队判断哪些稳定版本需要合入该修复。

一旦测试者或审阅者在邮件列表中明确给出 `Tested-by:`、`Reviewed-by:` 或 `Acked-by:`，作者应在发送下一版时把这些标签加入对应补丁。但如果新版补丁发生了实质性修改，原有标签可能不再适用，此时应当移除，并在 `---` 分隔线后的版本变更记录中注明移除原因。

> [!NOTE]
> 添加 `Fixes:` 标签不会改变稳定内核流程，也不能替代在签准区加上 `Cc: stable@vger.kernel.org` 的要求。

## 标准补丁格式

如果补丁保存在 Git 仓库中，`git format-patch` 可以完成大部分格式化工作；但工具不会替你写出合格的说明文字，因此仍须熟悉标准格式。

标准的补丁标题行如下：

```text
Subject: [PATCH 001/123] 子系统: 一句话概述
```

标准补丁的信体依次包含以下部分：

1. 一个 `From:` 行指明补丁作者，后跟空行（仅当发送邮件的人不同于作者时需要）。
2. 说明文字，每行最长 75 列，这部分将被写入永久提交日志。
3. 一个空行。
4. `Signed-off-by:` 等签准标签，同样会进入永久提交日志。
5. 只包含 `---` 的分隔线。
6. 不适合进入永久提交日志的附加说明（如版本变更记录与 `diffstat`）。
7. 实际补丁内容（`diff` 输出）。

序号使用零填充，使邮件客户端按字母序和按数字排序结果一致。“子系统”标明受影响的内核模块；“一句话概述”简洁准确地概括改动内容与原因，不超过 70–75 个字符，不要只写文件名，系列中各补丁也不要共用同一概述。它会成为提交在 `git log --oneline` 与邮件存档中的永久标识。

方括号前缀可用于标注处理方式，例如版本号（`v2`、`v3`）、审阅请求（`RFC`）以及系列编号（`1/4`、`2/4` 等）。多补丁系列请配合 `[PATCH 0/N]` 封面信说明整体背景。标题示例：

```text
Subject: [patch 2/5] ext2: improve scalability of bitmap searching
Subject: [PATCH v2 001/207] x86: fix eflags tracking
```

永久提交说明要写给几周、几个月甚至几年后阅读历史、早已不记得当时邮件讨论的读者。如果修复了编译错误，摘录足以让人搜索定位的关键错误信息即可，既要简洁，也要有描述性。

`---` 分隔线帮助补丁工具识别永久提交日志的结束位置。版本变更记录（例如 v1 到 v2 改了什么）以及 `diffstat`（`git` 默认会生成合适的 `diffstat`）只服务于当前评审，必须放在 `---` **下方**，应用补丁时会自动剥离：

```text
<commit message>
...
Signed-off-by: Author <author@mail>
---
V2 -> V3: Removed redundant helper function
V1 -> V2: Cleaned up coding style and addressed review comments

v2: https://lore.kernel.org/bar
v1: https://lore.kernel.org/foo

path/to/file | 5 +++--
...
```

### 提交消息中的回溯（Backtraces）

调用回溯有助于记录触发问题的调用链，但并非所有输出都有价值。逐字粘贴完整 `dmesg` 会夹杂大量时间戳、模块列表、寄存器和内存转储，反而分散注意力。应裁剪保留直指问题的关键信息，例如：

```text
unchecked MSR access error: WRMSR to 0xd51 (tried to write 0x0000000000000064)
at rIP: 0xffffffffae059994 (native_write_msr+0x4/0x20)
Call Trace:
 mba_wrmsr
 update_domains
 rdtgroup_mkdir
```

## 明确回复邮件头（In-Reply-To）

使用 `git send-email` 时，手动指定 `In-Reply-To:` 邮件头可以把缺陷修复补丁关联到原先的错误报告或讨论线程。

但是，对于多补丁系列的新版本，最好不要用 `In-Reply-To:` 挂载到旧版本线程之下，否则多个版本会纠缠成邮件客户端里难以管理的深层引用树。新版系列应新开线程，如有需要，在封面信或 `---` 下方用 `https://lore.kernel.org/` 链接指向旧版本。

## 给出基础树信息

审阅者收到补丁时，必须清楚改动基于哪一个提交或分支；这对在维护者介入前先自动执行测试的 CI 流水线尤其重要。

使用 `git format-patch` 时，可以通过 `--base` 参数自动附带基础树信息。最省事的做法是配合主题分支：

```sh
$ git checkout -t -b my-topical-branch master
Branch 'my-topical-branch' set up to track local branch 'master'.
Switched to a new branch 'my-topical-branch'

# 进行修改并提交

$ git format-patch --base=auto --cover-letter -o outgoing/ master
outgoing/0000-cover-letter.patch
outgoing/0001-First-Commit.patch
outgoing/...
```

打开生成的 `outgoing/0000-cover-letter.patch`，末尾会自动出现 `base-commit:` 尾注，审阅者和 CI 工具据此即可准确检出同一基线并执行 `git am`：

```sh
$ git checkout -b patch-review [base-commit-id]
Switched to a new branch 'patch-review'
$ git am patches.mbox
Applying: First Commit
Applying: ...
```

请确保该 `base-commit` 存在于公开的官方主线或维护者树中；如果它只存在于你本地的私有分支里，对他人毫无用处。

## 工具与 AI 辅助工具使用规则

补丁流程中的许多机械工作可以借助 `b4` 自动完成，文档见 [b4.docs.kernel.org](https://b4.docs.kernel.org/en/latest/)。它可以帮助处理依赖追踪、运行 `checkpatch`、格式化补丁以及发送邮件。

如果开发过程中使用了 AI 编程助手或代码生成工具，请严格遵守目标社区的责任边界：

- **Linux 内核**：主线已移除强制 `Assisted-by:` 标签（见提交 [`1e035297`](https://github.com/torvalds/linux/commit/1e035297ffdadf2184c3c773b8c098e372324aaf)）。核心规则很明确：谁提交，谁对每一行改动负全责。你必须逐行审查改动、核实代码来源与许可证并由本人签署 DCO；若包含重要的工具生成内容，按[工具生成内容指南](https://docs.kernel.org/process/generated-content.html)在封面信和变更说明中写明所用工具、涉及部分及验证方法。
- **openRuyi**：遵循 [AI 辅助贡献政策](https://openruyi.cn/community/policy/ai-contribution-policy/)，如果 AI 生成了主要部分且你未作实质性修改，须在 PR 描述或评论中披露（不要写入提交说明）；[`AGENTS.md`](https://github.com/openRuyi-Project/openRuyi/blob/main/AGENTS.md) 明确禁止 Agent 直接推送代码、发起 PR/Issue 或代写公开回复。
- **坚持排查根因**：不要让工具在下游打补丁掩盖上游错误。先在同一基线上复现问题并沿着调用链找到首个出错位置；连续发出未经核实的低质量改动，会迅速耗尽维护者对你署名和邮箱的信任。

## 参考文献

本文档主要参考以下 Linux 内核官方文档编写，完整原文请参阅：

- **Linux 内核官方文档（简体中文）**：[提交补丁：如何让你的改动进入内核](https://docs.kernel.org/translations/zh_CN/process/submitting-patches.html)
- **Linux 内核官方文档（英文原文）**：[Submitting patches: the essential guide to getting your code into the kernel](https://docs.kernel.org/process/submitting-patches.html)
- [内核开发过程指南](https://docs.kernel.org/translations/zh_CN/process/development-process.html)
- [Linux 内核补丁提交检查单](https://docs.kernel.org/translations/zh_CN/process/submit-checklist.html)
- [Linux 内核代码风格](https://docs.kernel.org/translations/zh_CN/process/coding-style.html)
- [Linux 邮件客户端配置信息](https://docs.kernel.org/translations/zh_CN/process/email-clients.html)
- [所有你想知道的事情——关于 Linux 稳定版发布](https://docs.kernel.org/translations/zh_CN/process/stable-kernel-rules.html)
- [安全缺陷处理说明](https://docs.kernel.org/translations/zh_CN/process/security-bugs.html)
- [工具生成内容指南（Tool-generated content）](https://docs.kernel.org/process/generated-content.html)
- [b4 官方文档](https://b4.docs.kernel.org/en/latest/)
- Andrew Morton，“The perfect patch”（tpp）：<https://www.ozlabs.org/~akpm/stuff/tpp.txt>
- Linus Torvalds 关于标准补丁格式的邮件：<https://lore.kernel.org/r/Pine.LNX.4.58.0504071023190.28951@ppc970.osdl.org>
