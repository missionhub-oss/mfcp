---
id: "qemu"
title: "QEMU Learning and Contribution Roadmap"
subtitle: "From booting your first RISC-V guest to modeling peripherals and upstream list review"
summary: "A practical guide to QEMU's dual-track workflow, covering virt debugging, peripheral modeling and qtest, upstream patch series, strict code-provenance rules, and stalled patch follow-up."
updated_at: "2026-11-29"
upstream_repos:
  - label: "processmission/qemu (devel)"
    url: "https://github.com/processmission/qemu"
  - label: "qemu-project/qemu (upstream)"
    url: "https://gitlab.com/qemu-project/qemu"
quick_links:
  - label: "2026 Camp Courses"
    url: "https://github.com/missionhub-oss/mfcp/blob/main/projects/qemu/learning-courses.md"
  - label: "Chinese Docs"
    url: "https://processmission.github.io/qemu/"
  - label: "Developer Docs"
    url: "https://www.qemu.org/docs/master/devel/index.html"
  - label: "Submitting a Patch"
    url: "https://www.qemu.org/docs/master/devel/submitting-a-patch.html"
  - label: "Code Provenance"
    url: "https://www.qemu.org/docs/master/devel/code-provenance.html"
  - label: "qemu-devel Archive"
    url: "https://lore.kernel.org/qemu-devel/"
task_tags:
  - label: "Available tasks"
    query: "project=qemu&status=available"
  - label: "Boards and SoCs"
    query: "project=qemu&status=available&tag=board-soc"
  - label: "Peripherals"
    query: "project=qemu&status=available&tag=driver"
  - label: "Testing"
    query: "project=qemu&status=available&tag=testing"
  - label: "NPU accelerators"
    query: "project=qemu&status=available&tag=npu-accel"
  - label: "Architecture"
    query: "project=qemu&status=available&tag=arch-kernel"
related_blogs:
  - "qemu-riscv-performance-optimization"
  - "linux-contribution-workflow"
  - "zephyr-ivshmem-flat-driver"
---

## What We Focus On Here

Within MFCP, QEMU mainly serves as the foundation supporting our other tracks (Zephyr, Linux, openRuyi, and more). Right now, our tasks focus on two areas:

- **ARM64 and RISC-V hardware support**: adding and completing board, SoC, peripheral, and accelerator models on these architectures, backed by `qtest` coverage.
- **Maintaining existing hardware support**: tracking down and fixing register, interrupt, boot, and performance regressions on boards and devices we already support.

These are the areas where our maintainers and reviewers are most active, so patches move smoothly. You are never limited to them—if there is another architecture or subsystem in QEMU you want to work on, feel free to open a new direction in MFCP yourself.

## How the Two Repositories Work Together

When you work on QEMU here, I usually suggest getting your board or peripheral running in `processmission/qemu` first, then splitting mature models into clean patches for upstream QEMU. If you plan to send a module upstream, follow QEMU's code-provenance rules from your very first line of code.

| What you are doing | Where you submit | What to keep in your MFCP issue |
| --- | --- | --- |
| Board, SoC, peripheral, or operator work | GitHub PR to `devel` on `processmission/qemu` | Boot command, test results, merged PR and SHA; mentor posts `@mfcp-progress settle <PR URL>` |
| Upstreaming mature work to mainline QEMU | Email patch series based on `qemu-project/qemu` `master` to `qemu-devel@nongnu.org` | Public thread, revision, review outcome, and mainline SHA (2026 automated settlement still requires an eligible merged GitHub PR; see [progression rules](../../programs/2026/progression.md)) |

## Boot `virt` First, Then Start with One Peripheral

1. **Build `riscv64-softmmu` first**: install prerequisites from the [QEMU Camp courses](learning-courses.md) on Linux or WSL2, check out `devel` of `processmission/qemu`, and run:

```sh
mkdir -p build-riscv && cd build-riscv
../configure --target-list=riscv64-softmmu
ninja qemu-system-riscv64
./qemu-system-riscv64 -M virt -m 256M -nographic -bios default
```

Seeing OpenSBI output on the serial console confirms guest firmware execution; press `Ctrl-A X` to exit.
2. **Debug and trace it yourself**: append `-S -gdb tcp:127.0.0.1:1234` and step with `gdb-multiarch` (`set architecture riscv:rv64`, `target remote 127.0.0.1:1234`, `x/4i $pc`, `si`, `continue`). Run again with `-trace serial_write` and trace UART creation from QOM to `MemoryRegion` callbacks in the source.
3. **Claim a peripheral or operator task**: pick an open issue from the [Task Plaza](../../tasks/?project=qemu&status=available), explain what behavior you plan to verify on the issue, and wait for a maintainer to set the sole Assignee before starting. Start with an address-map fix, verified boot command, or reset test, then model a standalone device (UART, GPIO, I2C, PWM, timer, RTC) against the TRM/datasheet with `qtest` assertions, or verify accelerator operators with differential tests against a reference or hardware before moving on to full Machine/SoC integration, TCG, or RKNPU chains.

## Preparing Upstream QEMU Patches

1. Branch from current upstream `master`, split docs, refactoring, functional changes, and tests into bisectable patches, and build/test each step:

```sh
meson test --suite qtest-riscv64 --print-errorlogs
```

2. Send with `b4`, `git-publish`, or `git format-patch --cover-letter -o outgoing upstream/master..HEAD` plus `git send-email`; multi-patch series need a `0/N` cover letter.
3. Run `scripts/checkpatch.pl` and `scripts/get_maintainer.pl` on every patch, sending to `qemu-devel@nongnu.org` and copying matching maintainers and sub-lists from `MAINTAINERS`.
4. Send diffs inline in `text/plain` (no HTML or attachments), and reply inline with `Reply All` during review (no top-posting).
5. Post revisions as a complete new thread with `--subject-prefix="PATCH v2"`, summarizing changes and linking the prior version in the cover letter and per-patch notes below `---`. Keep granted `Reviewed-by:` tags when a patch's logic hasn't materially changed; drop them after substantive edits (see [Submitting a Patch](https://www.qemu.org/docs/master/devel/submitting-a-patch.html)).

| Trailer | How to use it |
| --- | --- |
| `Signed-off-by:` / `Co-developed-by:` | Real-name DCO; each `Co-developed-by:` is immediately followed by that co-author's `Signed-off-by:` |
| `Reviewed-by:` / `Acked-by:` / `Tested-by:` | Apply only the exact trailer granted for the covered patch |
| `Reported-by:` / `Resolves:` / `Fixes:` | Credit reporter, link GitLab issue, or cite offending commit SHA (12+ chars) and subject |

## Be Strict About This AI Red Line

> [!CAUTION]
> **Upstream QEMU declines patches known or suspected to contain or derive from AI-generated content** (see `docs/devel/code-provenance.rst` on `master` and [Code provenance](https://www.qemu.org/docs/master/devel/code-provenance.html)). Reading, rewriting, or testing generated code still does not satisfy its GPLv2/DCO provenance rules.

Because of that, I recommend keeping a hard line here:

- Use AI only for background study, searching manuals and list archives, reading source code, analyzing logs, and local debugging help.
- Write all upstream code, tests, commit messages, cover letters, and review replies yourself.
- For exploratory work in `processmission/qemu`, full human review, real testing, and real-name DCO still apply; write anything aimed at upstream by hand from day one.

## Following Up When a Patch Goes Quiet

Before pinging, check for unanswered comments, missing Cc recipients, Patchew/CI failures, or a Soft/Hard Freeze; on `processmission/qemu`, check for conflicts with `devel`.

If 1–2 weeks pass with no reply, send a brief `Reply All` ping on the original thread (or comment on the PR) with fresh test results:

```text
Hi all, a gentle ping on [series title]. I retested [device or workload]
on [commit] and observed [result]. The series and CI results are at [link].
Is there another case you would like me to check? Thanks for your time.
```

Many maintainers review part-time—never chase them privately or demand a merge date; keep everything public and patient.

## Keep Lab and Debugging Notes Others Can Repeat

I suggest keeping three kinds of notes so the next contributor can reproduce your work directly:

- **Register tables**: chip/TRM revision, offsets, bit definitions, and spec vs. hardware vs. QEMU readings (flagging unverified bits).
- **Boot and debug**: host info, QEMU SHA, image versions, full command line, and key `-d` / `-trace` / gdbstub snippets.
- **Performance**: baseline and candidate SHAs, fixed workload, CPU affinity and clock settings, alternating warmed-up runs with raw timings (see [QEMU RISC-V performance optimization](../../blogs/qemu-riscv-performance-optimization.en.md)).
