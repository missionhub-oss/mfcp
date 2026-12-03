---
id: "yocto"
title: "Yocto 贡献指南"
subtitle: "如何让你的改动进入 Yocto Project 与 OpenEmbedded 上游"
summary: "参考 Yocto Project 官方贡献者指南整理，覆盖构建环境、确定组件、拆分与描述改动、DCO 签署、Upstream-Status 与 CVE 标签、测试、patchtest、选择邮件列表、纯文本发信、稳定分支、回复评审、跟踪补丁状态、AI 辅助贡献政策与参考文献。"
updated_at: "2026-12-03"
upstream_repos:
  - label: "yoctoproject/poky"
    url: "https://github.com/yoctoproject/poky"
  - label: "openembedded/openembedded-core"
    url: "https://github.com/openembedded/openembedded-core"
  - label: "openembedded/meta-openembedded"
    url: "https://github.com/openembedded/meta-openembedded"
quick_links:
  - label: "官方文档"
    url: "https://docs.yoctoproject.org/"
  - label: "提交改动"
    url: "https://docs.yoctoproject.org/contributor-guide/submit-changes.html"
  - label: "Quick Build"
    url: "https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html"
  - label: "AI 贡献政策"
    url: "https://docs.yoctoproject.org/contributor-guide/ai-assisted-contribution-policy.html"
  - label: "Patchwork"
    url: "https://patchwork.yoctoproject.org/"
  - label: "Layer Index"
    url: "https://layers.openembedded.org/"
task_tags:
  - label: "Yocto 可申领任务"
    query: "project=yocto&status=available"
  - label: "Yocto 全部任务"
    query: "project=yocto"
  - label: "Linux 软件包维护（思路相通）"
    query: "project=linux&tag=packaging"
  - label: "全站 L1 入门任务"
    query: "status=available&level=1"
related_blogs:
  - "linux-contribution-workflow"
---

Yocto Project 和 OpenEmbedded 的大部分核心组件都通过邮件列表收补丁，不收 GitHub PR。第一次接触这套流程的人常会觉得门槛高。本文档把官方贡献者指南里最要紧的规矩整理到一起，照着做能大大提高你的补丁被接受的机会。

本文档行文简洁，细节请以官方原文为准：完整流程见 [Contributing Changes to a Component](https://docs.yoctoproject.org/contributor-guide/submit-changes.html)，配方写法见 [Recipe Style Guide](https://docs.yoctoproject.org/contributor-guide/recipe-style-guide.html)。本文档假设你用 `git` 准备改动；如果还不熟悉 `git`，先花点时间学会它。

在 MFCP 中，Yocto 方向主要做两类事：一是修复上游 Yocto 的真实问题，比如配方升级、CVE 修复、交叉编译报错、补 `ptest` 测试、软件层兼容问题；二是修正我们维护的 Yocto 中文文档，对照最新英文原文校对译文、更新过时命令、修正错误描述和文档构建问题。范围不限于此。这两类有活跃的维护者和评审者，推进更顺畅；如果你想做其他软件层或开发板支持，也欢迎直接在 MFCP 提出。

> [!IMPORTANT]
> 参与 MFCP 任务时，请先到[任务广场](../../tasks/?project=yocto&status=available)选择带有 `project/yocto` 标签的任务，并按[任务申领流程](../../CONTRIBUTING.md#申领任务)等维护者确认负责人后再动工。MFCP 2026 自动结算只认一种成果：你本人在准入仓库默认分支上合入的 GitHub PR。而上面三个 GitHub 仓库都是上游镜像，Yocto 补丁走邮件列表合入，邮件线程、Patchwork 记录和合入提交不会被自动结算。所以认领前一定先在任务 Issue 里和导师确认验收与结算方式（细则见 [2026 年晋级规则](../../programs/2026/progression.md)）。

## 为什么用邮件列表

Yocto 看重同行评审。补丁发到公开列表后，除了最终拍板的维护者，还会有很多你不认识的人来看，常常是这些“意外的审阅者”发现了最关键的问题。很多老开发者的工具和习惯也都围绕邮件流程建立。为了降低门槛，项目用 [Patchwork](https://patchwork.yoctoproject.org/) 跟踪每个补丁的状态，用 `patchtest` 在补丁进列表前自动检查格式。

## 搭好构建环境

在[官方支持的 Linux 发行版](https://docs.yoctoproject.org/ref-manual/system-requirements.html)上按 [Quick Build](https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html) 装好主机依赖，磁盘留足空间，Yocto 非常吃空间。

从 Yocto 5.3（Whinlatter）开始，`poky` 聚合仓库已经停止更新，现在统一用 `bitbake-setup` 初始化构建目录。建议先在当前长期支持版 **Wrynose 6.0 LTS**（支持到 2030 年 4 月）上跑通第一个镜像：

```sh
python3 -m venv --clear ./bitbake-setup-venv
. ./bitbake-setup-venv/bin/activate
pip install bitbake-setup
bitbake-setup init --non-interactive poky-wrynose poky distro/poky machine/qemux86-64
source poky-wrynose/build/init-build-env
bitbake-config-build enable-fragment core/yocto/root-login-with-empty-password
bitbake core-image-minimal
runqemu nographic
```

用 `root` 登录（上面启用的配置片段允许空密码登录），运行 `uname -a` 确认系统，按 `Ctrl-A X` 退出 QEMU。如果要给开发主线提补丁，把上面的 `poky-wrynose` 换成 `poky-master`。

强烈建议在 `conf/local.conf` 里把 `DL_DIR`（源码下载目录）和 `SSTATE_DIR`（编译缓存目录）指到一个独立的共享目录。以后删掉构建目录重来，大部分东西不用重新下载、重新编译。

跑通之后，花点时间弄清这几样东西的关系：BitBake（构建工具）、OE-Core（核心元数据层）、Layer（软件层）、Recipe（配方，即 `.bb` 文件）和 `.bbappend`（对已有配方的追加修改）。

## 确定要修改的组件

Yocto 生态由一个个软件层组成，先找准问题出在哪个组件：

- 硬件相关问题通常属于你所用的 BSP 层，先找 BSP 提供方。
- 构建或配置问题如果用了某个发行版层，先问那个发行版层。
- 通用问题、核心类或核心元数据问题，归 OE-Core 或 BitBake。

每个软件层都应该有一份 `README`，写明问题报给谁、补丁发到哪里、怎么联系维护者，动手前先读一遍。想新增一个既不适合 OE-Core、也不适合 `meta-openembedded` 的配方时，去 [Layer Index](https://layers.openembedded.org/) 找合适的层。拿不准时，可以在 `yocto` 通用列表或 `openembedded-devel` 列表上问。

如果任务广场里开放的 Yocto 任务不多，可以从 Patchwork 上的升级请求、`cve-check` 报出但还没修的漏洞、缺少 `ptest` 的配方里找真实需求，再[新建 Issue](https://github.com/missionhub-oss/mfcp/issues/new/choose)提议任务。

## 获取源码并新建分支

先配好 `git` 身份，并去掉 `git format-patch` 默认附在补丁末尾的 Git 版本签名：

```sh
git config --global user.name "Your Real Full Name"
git config --global user.email "you@example.com"
git config --global format.signature ""
```

克隆要修改的组件仓库，从上游参考分支（通常是 `master`）新建分支。互不相关的几组改动，各开一个分支：

```sh
git clone https://git.openembedded.org/openembedded-core
cd openembedded-core
git checkout master
git checkout -b my-changes
```

## 先从小改动练手

建议先挑范围小的活：升级一个配方（`devtool upgrade`）、修一个 CVE、修一个交叉编译报错、给配方补 `run-ptest`（在 qemu 里用 `ptest-runner` 跑通）、写个简单的 `.bbappend` 或改改文档。熟练之后再做 BSP 或软件层适配（用 `yocto-check-layer` 检查）、跨版本或 LTS 迁移、`oe-selftest` 自动化测试。

下面几条命令排错时最常用：

```sh
devtool upgrade <recipe>              # 在临时 workspace 层里升级、修改配方
devtool finish <recipe> <layer>       # 改好后写回目标软件层
bitbake <recipe> -c cleansstate       # 清掉缓存从头编，免得旧缓存把问题藏起来
bitbake <recipe> -c devshell          # 进入这个配方的编译环境排查
bitbake -e <recipe> | grep -E '^(SRC_URI|PV|DEPENDS)='   # 查看变量最终取值
```

编译失败时，终端最后几行通常看不出原因。直接去看 `tmp/work/<arch>/<recipe>/<pv>/temp/` 下的 `log.do_<task>`（完整日志）和 `run.do_<task>`（实际执行的脚本）。

## 拆分并描述你的改动

每个逻辑改动单独做成一个提交，每个提交对应最终发出的一个补丁。改动小而独立，审阅更容易，变基和合并更省事，历史也更干净。

例如，一次新增多个配方时，每个配方单独一个提交；升级已有配方时，在同一个提交里删掉旧版本、加入新版本。

用 `git commit -s` 提交，它会自动加上 `Signed-off-by:` 行。

提交信息的写法：

- **标题**：一行简短说明，前面加上配方名；改的不是配方时，加上被改文件的简短路径。不确定用什么前缀，就看看同一文件以前的提交是怎么写的：`git log --oneline <paths>`。
- **正文**：写清楚改了什么、为什么改、怎么改的，最好再写怎么测的。简单改动如果标题已经说清楚，正文可以留空。
- **缺陷编号**：修复 Yocto Bugzilla 里的缺陷时，在正文写上 `Fixes [YOCTO #<bug-id>]`。
- **致谢标签**：用 `Reported-by:` 感谢报告缺陷的人，用 `Suggested-by:` 感谢提出思路的人。`Tested-by:` 和 `Reviewed-by:` 通常由维护者在接受补丁时添加，或者在别人明确给出后由你加上。`Cc:` 列出要抄送的人，`git send-email` 会自动读取。

示例：

```text
zlib: upgrade 1.3 -> 1.3.1

Fixes [YOCTO #12345]

Drop the backported patch that is now part of the release.
Tested with core-image-minimal and ptest on qemux86-64 and qemuarm64.

Signed-off-by: Your Real Full Name <you@example.com>
```

漏了标签可以用 `git commit --amend` 补上。

## 签署你的作品——开发者来源认证

`Signed-off-by:` 表示你认同[开发者来源认证 1.1](https://developercertificate.org/)（DCO），即你有权按对应开源许可证提交这份贡献。规则与 Linux 内核相同。

请使用你的真实姓名（不能用假名、GitHub 用户名或匿名；MFCP 同时要求中文姓名使用完整拼音，参见[提交规范](../../CONTRIBUTING.md#提交格式与-dco)）。AI 工具不能签署 DCO。

多人共同完成时，每个 `Co-developed-by:` 下方必须紧跟该合作者本人的 `Signed-off-by:`，最后一个 `Signed-off-by:` 是实际发出补丁的人。

## 给配方补丁写上 Upstream-Status 和 CVE

配方目录里的每个 `.patch` 文件都要在头部写一行 `Upstream-Status:`，说明它在上游的状态，方便以后跟踪和减少需要长期维护的补丁。补丁描述里还应写清它解决的问题，附上缺陷跟踪链接或邮件列表存档链接。

| 取值 | 含义 |
| --- | --- |
| `Pending` | 还没提交给上游。只在确实有障碍时使用，并在补丁里写明原因 |
| `Submitted [where]` | 已提交给上游，正在等待接受；方括号里写提交到了哪里 |
| `Backport [version]` | 已被上游接受，或从上游新版本搬回来的；写上提交 ID 或版本 |
| `Denied` | 上游拒绝了，在补丁里写明原因 |
| `Inactive-Upstream [lastcommit: when (and/or) lastrelease: when]` | 上游项目已多年无人维护，最好附上能看出这一点的链接 |
| `Inappropriate [reason]` | 不适合提交给上游。目前只接受两种理由：`oe specific`，或 `upstream ticket <link>` |

修复 CVE 的补丁还必须加 `CVE:` 标签，列出它修复的所有 CVE，多个之间用空格分隔：

```text
Upstream-Status: Backport [https://example.org/project/commit/<sha>]
CVE: CVE-2026-12345
Signed-off-by: Your Real Full Name <you@example.com>
```

## 测试你的改动

每次贡献都要测试。根据改动类型选择合适的测试：

- **构建环境**：BitBake 内部改动跑 `bitbake-selftest`；多种 BitBake 运行组合跑 `oe-selftest`；构建性能相关跑 `oe-build-perf-test`。
- **配方**：有 `ptest` 就跑 `ptest`；用 `testimage` 构建镜像、启动并运行测试用例；适用时确认 `native` 和 `nativesdk` 变体也能构建。
- **SDK**：用 `testsdk` 和 `testsdk_ext` 构建、安装并测试 SDK 或扩展 SDK。

建议至少在 `qemux86-64` 和 `qemuarm64` 上验证，并先对目标配方执行 `cleansstate` 再重新构建，避免旧缓存掩盖问题。更多测试类型见 [Yocto Project Tests](https://docs.yoctoproject.org/test-manual/intro.html)。

## 生成补丁

分支里有多个提交时，建议附一封封面信说明整组补丁。最方便的做法是把封面信内容存在分支描述里，第一行会作为封面信标题：

```sh
git branch --edit-description
git format-patch --cover-letter --cover-from-description=auto <ref-branch>
```

只有一个提交、不需要封面信时，直接运行 `git format-patch <ref-branch>`。生成的 `.patch` 文件按序号排列，封面信是 `0000-cover-letter.patch`。

发送前把每个补丁文件（包括封面信）再从头读一遍。换个角度看，常能发现错别字、空白问题，或者不小心改到的行和文件。

## 用 patchtest 检查补丁

`patchtest` 是 OE-Core 自带的检查工具，检查补丁格式和维护所需的信息（例如是否有 `Signed-off-by:`），但不测试功能。目前只支持 `openembedded-core` 的分支。在 OE-Core 源码树中设置：

```sh
pip install -r meta/lib/patchtest/requirements.txt
source oe-init-build-env
bitbake-layers add-layer ../meta-selftest
```

然后检查单个补丁或整个目录：

```sh
patchtest --patch <patch_name>
patchtest --directory <directory_name>
```

`patchtest` 逐个独立检查补丁。如果你的补丁依赖同一系列中前面的补丁，`merge on head` 测试可能误报失败。

## 选择邮件列表

改了哪里，就发到哪个列表，以各组件 `README` 为准。发错列表的补丁基本没人看：

| 你改了哪里 | 发到哪个列表 | 注意什么 |
| --- | --- | --- |
| OE-Core 的 `meta/`、`meta-selftest/`、`meta-skeleton/` 和 `scripts/` | `openembedded-core@lists.openembedded.org` | 在 `meta/conf/distro/include/maintainers.inc` 查到配方的 `RECIPE_MAINTAINER`，用 `--cc` 抄送对方 |
| `meta-openembedded` 下的各子层 | `openembedded-devel@lists.openembedded.org` | 标题一定要带子层前缀，例如 `--subject-prefix="meta-oe][PATCH"` |
| BitBake | `bitbake-devel@lists.openembedded.org` | BitBake 代码与文档 |
| `meta-yocto` 仓库（`meta-poky/`、`meta-yocto-bsp/`） | `poky@lists.yoctoproject.org` | 参考发行版与参考开发板支持 |
| Yocto 文档 | `docs@lists.yoctoproject.org` | 文档修正与新增 |

发信前先订阅目标列表，否则邮件会被退回。不想收到列表的所有邮件，可以把订阅设为“no email”：照样能发信，别人回复时也会默认抄送你。列表历史可以在网页存档或 [lore.kernel.org](https://lore.kernel.org/) 上查看。

## 只发纯文本：用 git send-email

维护者要用 `git am` 直接从你的邮件应用补丁，所以邮件里不能有被邮件客户端改动过的空白，也不能有 HTML 格式。`git send-email` 是唯一不会出错的方式。不要把补丁当普通附件发，否则审阅者没法引用具体代码行来评论。

通过 SMTP 发信的配置示例：

```sh
git config --global sendemail.smtpserver smtp.example.com
git config --global sendemail.smtpserverport 587
git config --global sendemail.smtpencryption tls
git config --global sendemail.smtpuser you@example.com
```

如果你的邮箱域名启用了 DMARC，列表可能把发件人改写成 `Your Name via lists.openembedded.org`，导致 `git am` 记录的作者出错。设置下面这项，让邮件正文开头多带一行正确的 `From:`，它应与 `user.email` 和 `Signed-off-by:` 一致：

```sh
git config --global sendemail.from "you@example.com"
```

发送补丁：

```sh
git send-email --to <mailing-list-address> *.patch
```

发送前逐个核对标题和收件人。`git send-email` 会自动抄送 `Signed-off-by:`、`Reported-by:` 等标签里列出的人。第一次发之前，先发给自己确认格式没乱、没被折行。

为了不用每次都记参数，可以给仓库单独配置收件列表和子层前缀（子层前缀只适用于仓库里只有一个层的情况）：

```sh
git config --local sendemail.to openembedded-devel@lists.openembedded.org
git config --local format.subjectprefix "meta-something][PATCH"
```

## 向稳定分支提交改动

稳定分支只接受已确认的缺陷修复或 CVE 修复，改动要小、要独立、容易看懂。改动量大、复杂度高的修复很难被接受，已经停止维护（EOL）的分支通常不再接受改动。各稳定分支的状态和维护者见 [Releases](https://wiki.yoctoproject.org/wiki/Releases) 页面。

1. 先确认要修的缺陷或 CVE，收集好相关信息。
2. 查看 `master` 上是否已经修复：
   - **已修复**：给稳定分支维护者和邮件列表发一封回移请求，写明缺陷或 CVE、`master` 上的修复提交，以及希望回移到哪些分支。
   - **未修复**：先把修复提交到 `master`，合入后再按上一条申请回移。
   - **`master` 上的修复不适用**（例如 `master` 已升级到自带修复的新版本）：作为最后手段，直接向稳定分支提交补丁，并在标题里写上分支名，例如 `git format-patch --subject-prefix='wrynose][PATCH' ...`。

## 回复审阅意见并发送新版本

你可能会收到社区成员或 `patchtest` 的反馈。有问题的补丁通常要改好才会被接受。

- 回复时用 `Reply-All` 保留列表和所有收件人，在对应意见下方**行内回复**，不要在最上方回信（Top-posting）。
- 修改时直接改原有提交，**不要**在分支末尾追加“修复上一版”的新提交。单个提交用 `git commit --amend`，多个提交用 `git rebase -i <ref-branch>` 调整。
- 新版本用 `git format-patch -v2 <ref-branch>` 生成，标题会变成 `[PATCH v2]`。
- 在每个补丁的 `---` 下方写清各版本的变化，这部分不会进入提交历史：

```text
<commit message>

Signed-off-by: Your Real Full Name <you@example.com>
---
changes in v2:
- provide a clearer commit message
- fix spelling mistakes
---
<diffstat output>
```

- 在提交信息里用 `Cc:` 抄送上一版给过意见的审阅者。
- 新版本同样要重新测试。不要只手动改一下 `git format-patch` 生成的补丁文件就重发。

## 跟踪补丁状态，不要泄气

在 [Patchwork](https://patchwork.yoctoproject.org/) 上可以看到每个补丁的状态，`patchtest` 发现问题时也会通知你。

几天没有回复不一定是被忽略了。很多维护者合入补丁时不发确认邮件，先 `git pull` 看看是否已经合入，或者看看补丁有没有进入 `master-next` 测试分支（OE-Core、BitBake 和 `meta-yocto` 都有）。功能补丁和配方升级在功能冻结期间不会合入，可能要等冻结结束。

如果 1–2 周仍没有回复，先检查 Patchwork、`patchtest` 和 AutoBuilder 的反馈，确认列表和子层前缀没写错，再把补丁变基到目标仓库最新的 `master` 上重新测试。都没问题，就在原线程 `Reply-All` 简短提醒一次：

```text
Subject: Re: [OE-core][PATCH] zlib: upgrade 1.3 -> 1.3.1

Hi <maintainer>, a gentle ping on this patch. I rebased it onto current
master (<short-sha>) and rebuilt core-image-minimal for qemux86-64 and
qemuarm64 (cleansstate + ptest passed; Patchwork is clean).
Please let me know if any changes or extra tests are needed.

Thanks,
Your Real Full Name
```

> [!WARNING]
> 不要私信维护者，也不要在聊天群里催合入。所有技术讨论都留在公开邮件线程里。

## AI 辅助贡献政策

Yocto 有专门的 [AI-Assisted Contribution Policy](https://docs.yoctoproject.org/contributor-guide/ai-assisted-contribution-policy.html)，适用于补丁、提交信息、封面信、评审意见、邮件讨论、Bugzilla、安全报告和 Wiki 中所有含有非少量 AI 生成内容的贡献。偶尔复制一行 AI 输出或自动补全函数签名不在此列，但拿不准时宁可披露。

- **提交中注明**：只要代码或提交信息由 AI 生成，就在提交信息里加 `AI-Generated: <工具或框架>, <模型>`，例如 `AI-Generated: Claude Code, Opus 5.0`。人机混合编写时，再简要说明哪些部分由工具生成。
- **邮件和报告中也要披露**：在邮件、缺陷报告和安全报告里使用 AI 输出时，同样要清楚说明，可以用 `AI-Generated` 标签，也可以写一句话。
- **你要为提交的内容负责**：你必须能理解并解释每一处改动，能回应评审意见并跟进修改。缺陷和安全报告要有 AI 输出以外的证据。不要当 AI 和社区之间的传话筒，把评审问题原样丢给 AI 再把回答原样贴回去。
- **不接受全自动贡献**：完全依赖 AI、没有实质人工参与、判断和审查的贡献会被拒收。
- **`Signed-off-by:` 只能你自己加**：AI 绝不能添加该标签。
- **保密、版权与上游政策**：不要把保密信息（包括禁发期漏洞）交给第三方托管的 AI 服务。确认 AI 工具的条款不限制其输出按开源许可证使用；如果输出里包含第三方已有代码，确认许可并注明出处。给上游软件写补丁时，还要遵守该上游项目自己的 AI 政策。

## 记录可复现的实践笔记

写构建或排错笔记时，记下发行分支、各软件层仓库的提交 SHA、`MACHINE`、`local.conf` 改动、日志路径和 Patchwork 链接，让别人能照着复现。公开前删掉凭据和私有路径。

## 参考文献

本文档主要参考以下 Yocto Project 官方文档编写，完整原文请参阅：

- [Contributing Changes to a Component](https://docs.yoctoproject.org/contributor-guide/submit-changes.html)
- [Identifying the component](https://docs.yoctoproject.org/contributor-guide/identify-component.html)
- [Recipe Style Guide](https://docs.yoctoproject.org/contributor-guide/recipe-style-guide.html)（含 Patch Upstream Status 与 CVE patches）
- [AI-Assisted Contribution Policy](https://docs.yoctoproject.org/contributor-guide/ai-assisted-contribution-policy.html)
- [Yocto Project Quick Build](https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html)
- [Yocto Project Tests — Types of Testing Overview](https://docs.yoctoproject.org/test-manual/intro.html)
- [Yocto Project Releases](https://wiki.yoctoproject.org/wiki/Releases)
- [OpenEmbedded Layer Index](https://layers.openembedded.org/)
- [Linux 内核文档：提交补丁](https://docs.kernel.org/translations/zh_CN/process/submitting-patches.html)（Yocto 的拆分补丁与标签用法参考此文）
