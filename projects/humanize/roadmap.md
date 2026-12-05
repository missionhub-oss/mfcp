---
id: "humanize"
title: "Humanize 学习与贡献路线图"
subtitle: "从安装并跑通第一个 flow，到参与 Agent Flow 运行时与 Flowverse 开发"
summary: "介绍 Humanize 2 的双轨结算与上手方式，涵盖 ralph_loop 与 polish 入门、本地检查与凭据隔离红线、Conventional Commits、Flowverse 清单规范及 PR 跟进。"
updated_at: "2026-11-29"
upstream_repos:
  - label: "humanfia/humanize"
    url: "https://github.com/humanfia/humanize"
  - label: "humanfia/flowverse"
    url: "https://github.com/humanfia/flowverse"
quick_links:
  - label: "官方文档"
    url: "https://humanfia.ai/humanize/"
  - label: "实践课程"
    url: "https://github.com/missionhub-oss/mfcp/blob/main/projects/humanize/learning-courses.md"
  - label: "Flow 目录"
    url: "https://humanfia.ai/flows/"
  - label: "上游 CONTRIBUTING"
    url: "https://github.com/humanfia/humanize/blob/main/CONTRIBUTING.md"
  - label: "Flowverse"
    url: "https://github.com/humanfia/flowverse"
task_tags:
  - label: "L1 入门任务"
    query: "project=humanize&status=available&level=1"
  - label: "L2 独立交付"
    query: "project=humanize&status=available&level=2"
  - label: "L3 核心模块"
    query: "project=humanize&status=available&level=3"
  - label: "AI Flow 方向"
    query: "project=humanize&tag=ai-flow"
  - label: "Web 与远程方向"
    query: "project=humanize&tag=web-remote"
related_blogs:
  - "humanize-runtime-and-flow-science"
---

## 这个方向主要做什么

在 Humanize 方向，我最鼓励你关注**用户体验、交互体验以及降低使用门槛**这几类贡献：

- 让新手更容易装好、跑通并看懂每一步（更清晰的 CLI 帮助与错误诊断提示、顺手的终端与 Web 交互、更直观的文档和示例）。
- 打磨运行时、沙箱和后台进程的日常使用细节，补齐对应测试，让普通开发者能轻松上手写自己的 Flow；也可以在 Flowverse 上分享贴近真实场景的工作负载 Flow。

当然，这不意味着只能做体验类任务。我先强调这一块，是因为我们在这些方向上有活跃的维护者和评审者，反馈快、很好推进；如果你在架构、远程连接、安全或新 Flow 玩法上有想法，非常欢迎你自己在 MFCP 里开新坑。

## 先看清两条结算轨道

Humanize 2 把 Claude Code、Codex 这些 Agent CLI 当作节点，用异步 Python 文件编排它们协作，并且直接复用你本机已有的 CLI 登录态、不保存 API Key（想了解背后设计可以看 [Humanize 运行时与 Flow 科学](../../blogs/humanize-runtime-and-flow-science.md)）。MFCP 2026 里有两条并行的上游轨道，你可以按兴趣选：

| 轨道 | 仓库 | 你交付什么 | 结算依据 |
| --- | --- | --- | --- |
| 运行时与工具 | `humanfia/humanize` | CLI、运行时、Web、文档与测试 PR | 合入默认分支的 PR |
| 工作负载 Flow | `humanfia/flowverse` | `flows/<owner>/<flow>/<version>/flow.yaml` 清单 PR | 合入的清单 PR（指向你公开可复现仓库的固定提交） |

## 先在临时仓库跑通第一个 flow

1. **花十几分钟先看课程和文档**：先把 [3 集实践课程](learning-courses.md) 看完（不到 13 分钟），配合官方文档的[安装指南](https://humanfia.ai/humanize/user/install)和[第一次运行](https://humanfia.ai/humanize/tutorials/first-task-terminal)。
2. **在临时测试仓库跑通 `ralph_loop`**：准备好 Python 3.12+、[`uv`](https://docs.astral.sh/uv/)、Rust 工具链（后面编 `coganchor` 要用），以及至少一个本机已经登录好的 Agent CLI。

> [!WARNING]
> 我先提醒你一句：Agent 默认绕过审批，会直接改写工作区里的文件。一定在专门新建的临时仓库或独立 worktree 里跑，千万别直接对着重要仓库试。

注意 `hmz exec` 不会自动帮你装 flow，先在交互界面里把 `ralph_loop` 装好，再按需要用命令行跑：

```sh
uv tool install hmz
mkdir hmz-playground && cd hmz-playground
git init && git commit --allow-empty -m "init"
hmz                         # 输入 /flow → Browse Flowverses → official → ralph_loop 并安装

hmz flows show ralph_loop   # 先看清实际角色名和执行参数
hmz exec -f ralph_loop \
  -a <role>=claude/claude-opus-5:high \
  -p budget.duration=20m,budget.cost=1 \
  "Add a hello-world script and a test for it"
```

想中途停下来就连按两次 `ctrl+c`，用 `git diff` 看改动，或者在 Snapshots 面板里回退（快照保存在 `refs/hmz/snapshots/<name>`）。跑通后，再照着[第一个 flow 教程](https://humanfia.ai/humanize/tutorials/first-flow)把 `polish` 写出来，用 `AGAIN` 循环让同一个 Agent 审查自己的改动两次。
3. **熟悉代码并去任务广场挑任务**：克隆 `humanfia/humanize` 后先读一遍 `README`、`ARCHITECTURE.md` 和 `CONTRIBUTING.md`；想看双 Agent 轮流协作怎么写，用 `hmz flows fork flame_chase` 复制到 `.hmz/flows/` 或直接读 `tests/integration/flows/flame_chase/`。去 [任务广场](../../tasks/?project=humanize&status=available) 挑一个带 `project/humanize` 标签的任务，用 3–5 句话说明背景与计划，等维护者将你加入 Assignees 后再动工（流程见[任务申领](../../CONTRIBUTING.md#申领任务)）。入门建议先做 CLI 诊断提示、文档、单元测试或 Web 小改进；如果你准备做大特性、新后端、Flow API 或任何 `protocol/` 契约改动，**务必先开 Issue 和维护者确认方案再写代码**，不然大 PR 很容易直接被关掉。

## 本地检查、PR 与 Flowverse 规矩

下面这些我都按上游 [CONTRIBUTING.md](https://github.com/humanfia/humanize/blob/main/CONTRIBUTING.md) 整理好了，遇到更新以上游最新版本为准。

### 环境搭建与本地必过检查

```sh
uv sync --all-extras
cargo build --manifest-path crates/coganchor/Cargo.toml
uv run pre-commit install
uv run pre-commit run --all-files
uv run pytest
```

- 一定要用 `uv sync --all-extras`，只跑 `uv sync` 会缺可选依赖。
- 在 git worktree 里开发时，记得单独编一下 `crates/coganchor`，或者把 `HUMANIZE_COGANCHOR` 指向已编译的二进制。
- 测试分 `tests/unit/`、`tests/integration/`、`tests/system/` 三层；如果你改了 `crates/coganchor/`、`desktop/`、`src/hmz/web/` 或 `docs/`，记得同时跑对应的专项检查。

> [!CAUTION]
> **这条安全红线一定不能碰**：测试用的是隔离的 `XDG_*` 和 `HOME`，千万别把你本机的 `~/.codex/auth.json` 或 `~/.claude/.credentials.json` 复制进测试目录或容器里。刷新动作会把你本机登录态踢掉，测试本身也会直接报错拒绝通过。

### PR 与 Flowverse 规范

- **分支和 Conventional Commits**：分支按 `<type>/<short-slug>` 命名；PR 标题和提交写成 `type(scope): imperative summary`（比如 `fix(cli): explain missing agent login`），CI 卡 `ci-ok` 和 `title` 两项门禁。PR 经维护者批准进入 merge queue 后会 squash 合并，标题直接进 Changelog。
- **评审修订直接追加新 commit**：别像在 Zephyr 那样强推改写已经审过的历史，直接追加新 commit，评审者才能看清你每一轮改了什么。
- **MFCP DCO**：上游不强制 DCO，但你要走 MFCP 自动结算的话，Bot 会读取 PR 里的**全部提交**并逐个核对作者实名 `Signed-off-by:`；squash 合并不会影响结算，PR 正文里也不用再附签署行。
- **Flowverse 清单**：flow 代码放在你自己的公开仓库（带可复现测试和示例产物），往 `humanfia/flowverse` 只提 `flows/<owner>/<flow>/<version>/flow.yaml` 清单 PR。**已发布版本不可变**，要更新就发新的 SemVer 版本。

## 用 AI 的底线与 PR 停滞跟进

哪怕 Humanize 本身就是做 Agent 协作的，你提代码时这四条还是得守住：自己读懂每一行改动、本地亲眼看测试通过、不塞任何试图操纵 Agent 或评审者的提示词、自己实名签 DCO，也别把评审意见直接扔给 Agent 敷衍回复。

上游一般 1 周内给首次回复（等作者超过 1 个月的 PR 可能会被关掉，随时能重开）。超过 1 周没回音时，你先确认 `ci-ok` 和 `title` 全绿、没冲突并在最新主干复测过，再到原 PR 下礼貌留言：

```text
Hi @<maintainer>, a gentle ping on this PR. I rebased onto latest main and
re-ran `uv run pre-commit run --all-files` and `uv run pytest`; `ci-ok` and
`title` are green. Could you confirm whether this check belongs in the CLI
layer or the runtime? Thanks!
```

> [!WARNING]
> 不要私聊维护者催合入，所有技术讨论都留在公开 PR 和 Issue 里。

## 顺手记下你的消融实验与排障笔记

Flow 跑出来的结果很吃模型组合和预算，我建议你顺手把这几项记下来：Flow 版本、各角色的 Harness/模型/推理档位、任务与基线、预算和实际消耗、本次唯一改动的变量，以及对应的 Exomyth trace 或提交 SHA；发公开笔记前先清掉凭据和私有路径。
