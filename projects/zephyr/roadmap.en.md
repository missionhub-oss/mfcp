---
id: "zephyr"
title: "Zephyr Learning and Contribution Roadmap"
subtitle: "From your first QEMU build to owning modules and driving upstream merges"
summary: "A practical guide to getting started with Zephyr RTOS and contributing upstream, covering setup, commit checks, the four merge gates, MAINTAINERS.yml and Discord, Assisted-by disclosure, and stalled PR follow-up."
updated_at: "2026-11-29"
upstream_repos:
  - label: "zephyrproject-rtos/zephyr"
    url: "https://github.com/zephyrproject-rtos/zephyr"
quick_links:
  - label: "Official Docs"
    url: "https://docs.zephyrproject.org/"
  - label: "Chinese Docs"
    url: "https://processmission.github.io/zephyr/"
  - label: "26-Lesson Course"
    url: "https://github.com/missionhub-oss/mfcp/blob/main/projects/zephyr/learning-courses.md"
  - label: "Contribution Guidelines"
    url: "https://docs.zephyrproject.org/latest/contribute/guidelines.html"
  - label: "Merge List"
    url: "https://merge-list.zephyrproject.io/"
  - label: "Discord"
    url: "https://chat.zephyrproject.org/"
task_tags:
  - label: "L1 starter tasks"
    query: "project=zephyr&status=available&level=1"
  - label: "L2 independent tasks"
    query: "project=zephyr&status=available&level=2"
  - label: "Device drivers"
    query: "project=zephyr&status=available&tag=driver"
  - label: "SoC and boards"
    query: "project=zephyr&status=available&tag=board-soc"
  - label: "Architecture and kernel"
    query: "project=zephyr&status=available&tag=arch-kernel"
  - label: "Testing and Twister"
    query: "project=zephyr&status=available&tag=testing"
related_blogs:
  - "zephyr-contribution-workflow"
  - "zephyr-ivshmem-flat-driver"
---

## What We Focus On Here

Right now, our Zephyr tasks center on three main areas:

- **Virtualization**: virtualized device drivers, inter-VM shared-memory communication (such as the [ivshmem-flat driver](../../blogs/zephyr-ivshmem-flat-driver.en.md)), and related plumbing.
- **High-end SoC and board support**: board bring-up and peripheral drivers for platforms like SpacemiT K3 and RK3588.
- **Architecture-level issues and bug hunting**: digging into architecture code to uncover and fix defects or vulnerabilities, alongside Twister test coverage and docs.

You are by no means restricted to these areas. I highlight them up front because we have active maintainers and reviewers there who can keep reviews moving smoothly—and if you spot a real problem in another part of Zephyr, I warmly welcome you to open up a new area in MFCP yourself.

## Why I Suggest Starting with Zephyr

If you are about to send your first patch to a large systems project, I usually suggest starting with Zephyr:

- **Scripted CI checks**: commit format, `checkpatch`, Kconfig, Devicetree bindings, docs builds, and Twister tests are enforced by scripts you can run locally so you catch basic issues before opening a PR.
- **One test runner with Twister**: the same `west twister` command works on `native_sim`, QEMU, and real boards, giving you clean, reproducible logs to paste into your PR.
- **Fast feedback**: the community is active, and your PR will typically get an initial reply within a day or two so you quickly build a rhythm of revising, retesting, and replying.
- **Skills that transfer**: Kconfig, Devicetree, and the device model share their lineage with the Linux kernel, so what you learn here carries straight over if you move into kernel or driver work later (see [Contributing to Zephyr](../../blogs/zephyr-contribution-workflow.en.md) for a full walkthrough).

## Get Your Build Working and Pick Your First Task

1. **Read the AI rules first**: in the [26-lesson course](learning-courses.md), I recommend going through Chapter 8 before touching any code, then working through Chapters 1–7 for Kconfig, CMake, Devicetree, the device model, threads, and driver APIs.
2. **Run your first QEMU sample on Linux or WSL2** (see the [Getting Started Guide](https://docs.zephyrproject.org/latest/develop/getting_started/index.html)):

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

Once the console prints `Hello World! qemu_x86`, press `Ctrl-A X` to exit and note your tool versions and log.
3. **Start with a well-scoped task**: head to the [Task Plaza](../../tasks/?project=zephyr&status=available) and pick a `project/zephyr` issue—documentation fixes, small Twister or Shell bugs, board samples, or single-peripheral drivers (UART, GPIO, I2C, PWM, Watchdog, RTC, Timer). Reply in 3–5 sentences covering your background, availability, and validation plan, and wait until a maintainer sets you as the sole Assignee before starting (see [claiming tasks](../../CONTRIBUTING.md#申领任务)). Once comfortable, move up to complete drivers, subsystem features, or SoC and board support (such as the [ivshmem-flat driver](../../blogs/zephyr-ivshmem-flat-driver.en.md), SpacemiT K3, or RK3588), splitting large changes into a series of independently reviewable PRs.

## Commit Conventions and Local Checks

Write commits as `<area>: <imperative summary>` (subject under 72 chars, body lines under 75 chars), ending with your real-name `Signed-off-by:`:

```text
drivers: i2c: handle NACK status in transfer callback

Check the NAK flag before marking the transfer complete and return -EIO
so callers can distinguish a bus error from a timeout.

Signed-off-by: Your Real Full Name <your-email@example.com>
```

Before opening a PR, I suggest running these two checks locally so you don't waste CI cycles on basics:

```sh
./scripts/ci/check_compliance.py -c main..HEAD
west twister -p qemu_x86 -T tests/drivers/i2c -v
```

## How PRs Merge, Filing Issues, and Asking on Discord

### The Four Merge Gates

Newcomers often ask me: "Someone approved my PR—why hasn't it merged yet?" Check the [Merge List](https://merge-list.zephyrproject.io/); all four gates must be green before release engineers merge it:

| Gate | Requirement | Where you are most likely to get stuck |
| --- | --- | --- |
| Conflict-free | Applies cleanly to target branch | Main moved and caused a conflict; you need to rebase |
| CI passing | All required checks green | Compliance, Twister, or docs failure; a `ci <N>d` badge means full CI is N days old and needs a rerun |
| Required approvals | Assignee approval plus at least 2 valid approvals in total, no unresolved change requests | Only non-assignee reviewers approved so far |
| Review window | 48 business hours (weekends excluded) for standard PRs, 4 hours for `trivial`, none for `hotfix` | PR is new or received fresh comments during the window |

GitHub Actions automatically picks your Assignee and Reviewers from `MAINTAINERS.yml` (the Assignee cannot be you). Keep watching your PR after approval so you catch conflicts or new comments before the window finishes.

### Filing Issues and Finding Owners

Search existing issues first; if yours is new, fill out the template with `git rev-parse HEAD`, SDK version, board or emulator target, minimal reproduction command, and plain-text logs.

To see who owns a file, inspect `MAINTAINERS.yml` or run:

```sh
python scripts/get_maintainer.py path drivers/i2c/i2c_nrfx_twim.c
```

Keep daily technical questions in public subsystem channels on [Zephyr Discord](https://chat.zephyrproject.org/), including what you are building, tool versions, a minimal reproducer, and what you already tried.

## Boundaries When You Use AI

Zephyr welcomes AI coding assistants as long as you follow the [official guidelines](https://docs.zephyrproject.org/latest/contribute/guidelines.html#ai-coding-assistants):

- **Disclose with `Assisted-by:`**: add `Assisted-by: <Agent>:<Model> [Tools]` to the commit message, listing only specialized analysis tools (such as `coccinelle`) in the optional tool slot—never `git`, `gcc`, or `make`. Official example: `Assisted-by: Claude:claude-opus-4.6 coccinelle`.
- **Sign the DCO yourself**: AI never adds `Signed-off-by:`. You must understand and verify every line you submit and confirm Apache-2.0 compatibility and provenance.
- **Vet automated suggestions**: double-check automated review suggestions (like GitHub Copilot comments) against the code before clicking apply—blindly accepting them often introduces new mistakes.
- **Reply in your own words**: reviewers want your reasoning, not an AI proxy. Read each comment yourself, verify your fix, and write a brief reply explaining what changed and how you tested it.

## Following Up When a PR Stalls

Zephyr carries thousands of open PRs at once, and most maintainers review in time left over from their day jobs. Before nudging anyone, check your own side first: CI is green, no conflicts, 48 business hours have elapsed, every comment is answered, and you clicked "Re-request review".

- **After 1 week without a reply**: leave a short, polite ping on the PR mentioning the Assignee or area maintainer with fresh rebase and test results.
- **After 2 weeks without a reply**: post the PR link, area, and a quick summary in `#pr-help` on Discord.

```text
Hi @<assignee>, a gentle ping on this PR. I rebased onto main (<short-sha>)
and reran `west twister -p <board> -T <test_path>` — all checks pass.
Could you take a look when you have time? Thanks!
```

> [!WARNING]
> One rule I always emphasize: never DM or privately email maintainers to chase a merge. Keep every follow-up and technical conversation in the public PR or public channels, stay patient, and focus on facts and test data.

## Keep Reusable Notes as You Go

Drop brief 3–5 sentence progress updates in your MFCP task issue. Whenever you solve a tricky bug, verify registers, or find useful Twister flags, write them down so the next contributor can reproduce your steps—and scrub any credentials or private paths before publishing.
