---
id: "yocto"
title: "Yocto 学习与贡献路线图"
subtitle: "从构建第一个 qemu 镜像，到按层向 OpenEmbedded 邮件列表提交并维护配方"
summary: "介绍 Yocto Project 的环境搭建与上游贡献方式，涵盖 Quick Build、常用排障命令、按层邮件列表路由、Upstream-Status 与 OE-Core patchtest、AI-Generated 政策及停滞补丁跟进。"
updated_at: "2026-11-29"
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
  - label: "Contributor Guide"
    url: "https://docs.yoctoproject.org/contributor-guide/index.html"
  - label: "Quick Build"
    url: "https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html"
  - label: "AI 贡献政策"
    url: "https://docs.yoctoproject.org/contributor-guide/ai-assisted-contribution-policy.html"
  - label: "Layer Index"
    url: "https://layers.openembedded.org/"
  - label: "Yocto Git"
    url: "https://git.yoctoproject.org/"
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

## 这个方向主要做什么

目前我们在 Yocto 方向的任务主要面向两块：

- **Yocto 上游本身的问题修复**：包括配方版本升级、CVE 与交叉编译错误修复、`ptest` 补充、软件层兼容性问题等真实上游缺陷。
- **下游维护的 Yocto 中文文档仓库修正与修复**：对照上游最新英文文档核校译文、更新过时命令、修正错误描述和文档构建问题。

当然，这并不限制你的发挥。我先把这两块讲清楚，是因为我们在这些方面有活跃的维护者和评审者，你提交的改动更容易得到跟进和合入；如果你在 Yocto 的其他软件层或硬件支持上想做点新东西，也非常欢迎你自己在 MFCP 里开新坑。

## 先说清楚仓库和结算方式

MFCP 2026 列出的三个 Yocto 上游仓库是 `yoctoproject/poky`、`openembedded/openembedded-core`（OE-Core）和 `openembedded/meta-openembedded`。

> [!IMPORTANT]
> 开工前我先给你提个醒：邮件线程、Patchwork 记录和合入提交用来记录你的实践与评审成果，但 2026 自动结算需要准入仓库默认分支里由你创建的已合入 GitHub PR。这三个 GitHub 仓库都是上游镜像，补丁走的是邮件列表，所以认领前一定先在任务 Issue 里和导师确认好验收和结算方式（细则见 [2026 年晋级规则](../../programs/2026/progression.md)）。

## 搭好环境并上手排障

1. **把主机和缓存一次配好**：在官方支持的 Linux 发行版上按 [Quick Build](https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html) 装好依赖、多留些磁盘空间；强烈建议你在 `conf/local.conf` 里把 `DL_DIR` 和 `SSTATE_DIR` 指到独立共享目录，后面删掉构建目录重来能省掉大半时间。
2. **编出并启动 `core-image-minimal`**：从 Yocto 5.3（Whinlatter）开始，`poky` 聚合仓库的 `master` 已经停止更新，现行 Quick Build 改用 `./bitbake/bin/bitbake-setup init` 初始化开发分支。如果你想先在稳定的 **Scarthgap 5.0 LTS** 上跑通第一个镜像，可以按下面这套流程：

```sh
# Scarthgap 5.0 LTS（poky 流程）；开发主线按 Quick Build 使用 bitbake-setup init
git clone https://git.yoctoproject.org/poky && cd poky
git checkout -t origin/scarthgap -b my-scarthgap
source oe-init-build-env build
bitbake core-image-minimal
runqemu qemux86-64 nographic
```

用 `root` 登录后敲一下 `uname -a` 确认系统，按 `Ctrl-A X` 退出，顺手理清 BitBake、OE-Core、Layer、Recipe（`.bb`）和 `.bbappend` 之间的关系。
3. **从单点配方和小修复练手**：我建议你从配方升级（`devtool upgrade`）、CVE 修复、交叉编译报错修复、补 `run-ptest`（在 qemu 里用 `ptest-runner` 跑通）、简单 `.bbappend` 或文档修正开始，熟悉后再推进 BSP/Meta Layer 适配（用 `yocto-check-layer` 验证）、跨版本/LTS 迁移或 `oe-selftest` 自动化验证。平时排错下面几条命令最常用：

```sh
devtool upgrade <recipe>              # 在 workspace 层升级并修改配方
devtool finish <recipe> <layer>       # 把改动写回目标层
bitbake <recipe> -c cleansstate       # 清掉缓存重编，避免被旧 sstate 盖住问题
bitbake <recipe> -c devshell          # 直接进编译环境排查
bitbake -e <recipe> | grep -E '^(SRC_URI|PV|DEPENDS)='
```

编不过的时候别只看终端最后几行，直接打开 `tmp/work/<arch>/<recipe>/<pv>/temp/log.do_<task>` 和 `run.do_<task>`。如果 [任务广场](../../tasks/?project=yocto) 里开放的 Yocto 任务不多，我也欢迎你根据 Patchwork 升级请求、`cve-check` 缺口或 `ptest` 缺失，直接去[新建 Issue](https://github.com/missionhub-oss/mfcp/issues/new/choose)提议任务。

## 邮件列表投递与补丁规矩

### 按层投递，别发错列表

发信前记得先订阅目标列表，不然邮件会被拦下来等审核：

| 你改了哪里 | 发给哪个列表 | 我提醒你留意 |
| --- | --- | --- |
| OE-Core 的 `meta/` 与 `scripts/` | `openembedded-core@lists.openembedded.org` | 在 `meta/conf/distro/include/maintainers.inc` 查出 `RECIPE_MAINTAINER` 并用 `--cc` 抄送 |
| `meta-openembedded` 各子层 | `openembedded-devel@lists.openembedded.org` | 一定加子层前缀，例如 `--subject-prefix="meta-oe][PATCH"` |
| BitBake | `bitbake-devel@lists.openembedded.org` | BitBake 代码与文档 |
| `meta-poky`、`meta-yocto-bsp` 等 Poky 层 | `poky@lists.yoctoproject.org` | 发行层与参考 BSP |
| Yocto 文档 | `docs@lists.yoctoproject.org` | 文档修正与新增 |

### 必填项与 `patchtest`

- **提交信息**：写 `recipe-or-area: summary`，交代变化和验证机器（我建议至少验证 `qemux86-64` 和 `qemuarm64`，并且对目标配方 `cleansstate` 后重编），末尾带本人实名 `Signed-off-by:`；多人共同完成时，每个 `Co-developed-by:` 紧跟对方本人 `Signed-off-by:`。
- **`Upstream-Status:`**：配方目录下每个 `.patch` 文件头都要写，常用取值有 `Pending`、`Submitted [链接]`、`Backport [版本或提交]`、`Denied`、`Inactive-Upstream`、`Inappropriate [oe specific]`（等固定理由）。
- **`patchtest`（仅支持 `openembedded-core`）**：发 OE-Core 补丁前在本地先跑一遍：

```sh
pip install -r meta/lib/patchtest/requirements.txt
bitbake-layers add-layer ../meta-selftest
patchtest --patch outgoing/0001-example.patch
```

- **纯文本发信**：用 `git format-patch -M -s` 加 `git send-email` 发纯文本，不用 HTML 和附件；先发给自己确认没折行错乱；回复评审一律 `Reply-All` 行内回应，禁止 Top-posting；修订发 `-v2` 并在 `---` 下写清版本变化。

## 用 AI 时请按 Yocto 政策来

Yocto 有专门的 [AI-Assisted Contribution Policy](https://docs.yoctoproject.org/contributor-guide/ai-assisted-contribution-policy.html)（涵盖补丁、提交说明、邮件、Bugzilla、安全报告和 Wiki）：

- **必须写 `AI-Generated:` 标签**：只要贡献里包含 AI 生成的代码或提交说明，提交信息里就必须加 `AI-Generated: <工具或框架>, <模型>`（比如 `AI-Generated: Claude Code, Opus 5.0`）；人机混合编写时再简短写清哪些部分来自工具。
- **邮件和报告里也要披露**：在邮件讨论、Bugzilla 和安全报告里用了 AI 输出，同样要标明。
- **不接受纯 AI 自动化提交**：缺少实质人工参与的纯 AI 贡献会被拒收。
- **注意保密和上游政策**：别把禁发期漏洞等保密信息塞给第三方托管 AI；核查工具条款与版权来源，给配方里的上游软件打补丁时还要同时遵守那个上游的 AI 政策。
- **DCO 必须由你自己签**：AI 不能写 `Signed-off-by:`，每处改动你都要亲自看懂、编过、测过。

## 补丁停滞怎么跟进，笔记怎么记

如果 1–2 周还没收到回应，你先查 Patchwork、patchtest 和 AutoBuilder 的反馈邮件，核对列表和子层前缀没发错，再把补丁变基到目标层仓库（比如 `openembedded-core` 或 `meta-openembedded`）最新 `master` 重测一遍，最后在原线程 `Reply-All` 简短 `ping`：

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
> 别私聊维护者，也别去聊天群里催合入，所有技术讨论都留在公开邮件线程里。

写构建或排错笔记时，顺手把发行分支、各层仓库 SHA、`MACHINE`、`local.conf` 改动、日志路径和 Patchwork 链接记下来，别人就能照着复现；公开前记得清掉凭据和私有路径。
