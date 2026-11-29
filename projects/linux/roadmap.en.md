---
id: "linux"
title: "Linux Learning and Contribution Roadmap"
subtitle: "Start through the kernel mailing lists, openRuyi, Sashiko, or ELISA and grow into maintaining a domain"
summary: "A practical guide to the four Linux track entry points, covering local build and email setup, kernel patch preparation, openRuyi/Sashiko/ELISA validation, AI policies, and polite follow-ups."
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
  - label: "Kernel Docs"
    url: "https://docs.kernel.org/"
  - label: "Submitting Patches"
    url: "https://docs.kernel.org/process/submitting-patches.html"
  - label: "Email Clients Guide"
    url: "https://docs.kernel.org/process/email-clients.html"
  - label: "lore Archives"
    url: "https://lore.kernel.org/"
  - label: "openRuyi Docs"
    url: "https://www.openruyi.cn/docs/"
  - label: "Sashiko"
    url: "https://github.com/sashiko-dev/sashiko"
task_tags:
  - label: "L1 starter tasks"
    query: "project=linux&status=available&level=1"
  - label: "L2 independent tasks"
    query: "project=linux&status=available&level=2"
  - label: "Docs and translation"
    query: "project=linux&status=available&tag=docs"
  - label: "Packaging"
    query: "project=linux&status=available&tag=packaging"
  - label: "Kernel and arch"
    query: "project=linux&status=available&tag=arch-kernel"
  - label: "Testing"
    query: "project=linux&status=available&tag=testing"
related_blogs:
  - "linux-contribution-workflow"
  - "qemu-riscv-performance-optimization"
---

## What We Focus On Here

Our Linux work splits into two main parts—pick whichever fits your background best:

- **Linux kernel contributions**: upstream mailing-list patches for subsystems, drivers, architecture fixes, `zh_CN` docs proofreading, plus kernel-review and safety work around Sashiko and ELISA.
- **Linux distribution contributions**: RISC-V package maintenance for openRuyi as well as the upcoming ProcessONE distribution, covering RPM upgrades, QEMU image verification, and distribution guides and test docs.

You are not limited to these two areas. I spell them out first because we have active maintainers and reviewers on both sides who can help move your work forward—and you are always welcome to start a new thread of work in MFCP if you have another real upstream problem you want to tackle.

| Entry point | What I suggest trying first | Upstream channel |
| --- | --- | --- |
| Linux kernel | Proofread a section under `Documentation/translations/zh_CN/`, or verify and fix a subsystem bug | Target subsystem mailing list |
| openRuyi | Update a RISC-V RPM package and verify it in QEMU, or improve docs | `openRuyi-Project/openRuyi`, `openRuyi-Project/homepage` (GitHub PR) |
| Sashiko | Pick a public review thread and add a sourced maintainer convention or rule | `sashiko-dev/sashiko` (GitHub PR) |
| ELISA | Reproduce a working-group safety analysis or log a `PREEMPT_RT` experiment | `elisa-tech/wg-aerospace`, `elisa-tech/wg-lfscs` |

> [!IMPORTANT]
> One settlement detail I want to flag up front: MFCP 2026 automatic settlement requires a GitHub PR merged into the default branch of one of the 6 eligible repos above, with your real-name DCO on every commit. Kernel patches merge via mailing lists, where public threads and commits document your work; check acceptance and settlement details with your mentor before claiming (see [2026 progression rules](../../programs/2026/progression.md)).

## Getting Set Up and Claiming Your First Task

1. **Read a real patch series**: open [lore.kernel.org](https://lore.kernel.org/) and follow one public series (for example the [OpenRISC v5 series](https://lore.kernel.org/openrisc/20250905181258.9430-1-chenmiao.ku@gmail.com/T/) and [v4 review discussion](https://lore.kernel.org/openrisc/CAKxVwgdGe59F=giPXsukmQDO=XY58BH2gAMCV6uCR=vmwkAyyQ@mail.gmail.com/T/)) to see how the cover letter, diffs, and revisions answer feedback.
2. **Complete one local build**: on Linux, build a kernel and boot it in QEMU with saved serial logs, run `make htmldocs` to inspect rendered docs, or follow the [openRuyi newcomer guide](https://www.openruyi.cn/docs/guide/new-contributor-guide/) to build an existing RPM.
3. **Practice plain-text email delivery**: configure `git send-email` or `b4` per the [Email Clients Guide](https://docs.kernel.org/process/email-clients.html) alongside a plain-text client like `neomutt` or [CRIEW](https://github.com/ChenMiaoi/CRIEW). Send a test patch only to yourself (or use `b4 send --reflect`), apply the raw message with `git am` on a clean branch, and check that tabs and whitespace arrived intact.
4. **Pick a well-scoped task**: browse the [Task Plaza](../../tasks/?project=linux&status=available), read the issue and recent comments, reply with your background, availability, and validation plan, and wait for a maintainer to set the sole Assignee before starting (see [claiming tasks](../../CONTRIBUTING.md#申领任务)). Keep one logical change per commit with baseline SHA, reproduction commands, and before/after results, and remember what regular reviewers care about so you address those points early and thank them in changelogs.

## Kernel Patches, Email Format, and Track Verification

### Preparing a Kernel Patch

1. Check `F:`, `T:`, and `P:` in `MAINTAINERS` to pick the right tree (`docs-next` for general docs; use `linux-next` as a submission base only when asked) and export with `git format-patch --base=auto`.
2. Make sure every intermediate commit builds and passes relevant tests so `git bisect` stays usable.
3. Run `scripts/checkpatch.pl <patch>` and `scripts/get_maintainer.pl <patch>` on each patch, verifying `To`/`Cc` against `MAINTAINERS` without copying unrelated recipients.

These are the commit trailers you will use most often (full rules in [Submitting Patches](https://docs.kernel.org/process/submitting-patches.html)):

| Trailer | How to use it |
| --- | --- |
| `Signed-off-by:` | Your real-name DCO; the submitter signs last when multiple sign-offs exist; AI never signs |
| `Co-developed-by:` | Co-author, immediately followed by that co-author's own `Signed-off-by:` |
| `Reported-by:` / `Suggested-by:` | Credits the reporter or idea author; ask permission for private info |
| `Tested-by:` / `Reviewed-by:` / `Acked-by:` | Add only when explicitly offered by that person; re-confirm after substantive edits |
| `Fixes:` / `Link:` / `Closes:` | 12-char SHA and subject of the offending commit, or links to public discussion/bugs |

### Mailing Lists and Formatting

| List | What to check before posting |
| --- | --- |
| `linux-doc` | Base on `docs-next` and check HTML output; also check subsystem recipients for driver/arch docs |
| `linux-riscv` | Verify target tree and log QEMU/hardware config; cite spec version and ratification status for extensions |
| `netdev` | Fixes go to `net`, new work to `net-next` with `--subject-prefix='PATCH net'` or `'PATCH net-next'`; watch merge-window closures |
| `linux-kernel` | Start with the specific subsystem maintainers and list; check `MAINTAINERS` before copying LKML |

- Put diffs inline in `text/plain` messages with HTML, `format=flowed`, line wrapping, and trailing-whitespace stripping turned off; never attach `.patch` files.
- Always use `Reply All` to keep recipients and the list, trim unrelated quotes, and answer **inline** below each comment—never top-post.
- Add a `[PATCH 0/N]` cover letter for multi-patch series; send revisions as `-v2` in a fresh thread with per-patch changes below `---` and a link to the prior lore thread.

### Verification in openRuyi, Sashiko, and ELISA

- **openRuyi**: update `SPECS/` per the [packaging guidelines](https://www.openruyi.cn/docs/guide/packaging-guidelines/), build real `riscv64` RPMs, run `rpmlint` on source and binary RPMs, and test install/runtime in QEMU with full launch commands and logs.
- **Sashiko**: document sourced conventions under `projects/linux/prompts/maintainers/` scoped with `paths` or `symbols`; run `cargo test test_shipped_maintainer_notes_parse`, `make check-pr`, and `sashiko review --project sashiko HEAD`.
- **ELISA**: state hardware, kernel version, and config clearly; for real-time experiments log workload, tool options, and measured latencies, keeping conclusions bounded to the actual platform measured.

## Take Ownership When You Use AI

- **Linux kernel**: mainline removed the mandatory `Assisted-by:` trailer (commit [`1e035297`](https://github.com/torvalds/linux/commit/1e035297ffdadf2184c3c773b8c098e372324aaf)). The rule is simple: whoever submits owns the whole patch. Review every line yourself, check provenance and licensing, sign the DCO yourself, and disclose substantive tool-generated content in cover letters and changelogs per the [tool-generated content guidelines](https://docs.kernel.org/process/generated-content.html).
- **openRuyi**: follow the [AI-Assisted Contribution Policy](https://openruyi.cn/community/policy/ai-contribution-policy/)—disclose substantial unmodified AI output in the PR description or comments (not commit messages). The repository [`AGENTS.md`](https://github.com/openRuyi-Project/openRuyi/blob/main/AGENTS.md) forbids agents from pushing, opening PRs/issues, or posting public replies.
- **Fix root causes first**: don't let an agent add a downstream workaround that hides a bug. Reproduce on the baseline and trace to the first divergence; even one or two rounds of unverified AI slop will burn trust in your name and address.

## Handling Disagreement and Stalled Submissions

When you get review feedback, my habit is to trace the exact code path the reviewer mentioned first. If you made a mistake, say directly how you'll fix it in the next revision; if you still disagree, share the relevant function, spec section, and same-baseline test data calmly.

If 1–2 weeks pass with no reply, check lore, Patchwork, 0-day/CI bots, recipients, and whether the ~2-week merge window is open. Retest on the latest baseline, then send one brief `Reply All` follow-up (or comment on the PR):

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
> Never message maintainers privately, nudge repeatedly, or ask for a merge promise—keep everything public, patient, and strictly technical.

## Keep Reusable Notes as You Go

My single test for a good note is whether someone on the same revision can reproduce your steps directly. Record tool versions, commands, code paths, and public thread links, and scrub mail credentials, tokens, and private info before publishing.
