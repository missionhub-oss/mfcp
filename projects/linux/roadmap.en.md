---
id: "linux"
title: "Linux Contribution Guide"
subtitle: "The essential guide to getting your changes into the Linux kernel and upstream communities"
summary: "A concise Linux contribution guide modeled on the official kernel Submitting Patches document, covering source trees, describing and splitting changes, style and track validation, recipients, plain-text email, DCO and trailers, canonical patch format, base commits, AI tool boundaries, and references."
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

For a person who wishes to submit a change to the Linux kernel and its surrounding upstream communities, the process can sometimes be daunting if you are not familiar with "the system." This document is a collection of suggestions which can greatly increase the chances of your change being accepted.

This guide presents a large number of suggestions in a relatively terse format. For detailed information on how the kernel development process works, see [A guide to the Kernel Development Process](https://docs.kernel.org/process/development-process.html). Also read the [Linux Kernel patch submission checklist](https://docs.kernel.org/process/submit-checklist.html) for items to verify before posting code. For device tree binding patches, read [Submitting Devicetree (DT) binding patches](https://docs.kernel.org/devicetree/bindings/submitting-patches.html). Some subsystems and maintainer trees have additional workflow expectations; see [Subsystem and maintainer tree specific development process notes](https://docs.kernel.org/process/maintainer-handbooks.html).

This document assumes that you are using `git` to prepare your patches. If you are unfamiliar with `git`, you would be well-advised to learn how to use it; it will make your life as an upstream contributor much easier.

Within MFCP, the Linux track centers on two main areas: Linux kernel contributions (subsystem fixes, architecture and driver changes, `Documentation/translations/zh_CN/` proofreading, plus Sashiko and ELISA kernel-review and safety work) and Linux distribution contributions (RISC-V package maintenance, image verification, and documentation for openRuyi as well as the upcoming ProcessONE distribution). Scope is not limited to these areas; active maintainers and reviewers work on both fronts, and you are welcome to propose other genuine upstream Linux tasks in MFCP.

> [!IMPORTANT]
> When working on an MFCP task, pick an open issue labeled `project/linux` from the [Task Plaza](../../tasks/?project=linux&status=available) and follow the [task claiming process](../../CONTRIBUTING.md#申领任务) until a maintainer adds you to Assignees. MFCP 2026 automatic settlement requires a GitHub PR merged into the default branch of one of the 6 eligible repositories above, with each commit signed off by its author. Kernel patches merge via mailing lists; confirm acceptance and settlement terms with your mentor before claiming (see [2026 progression rules](../../programs/2026/progression.md)).

## Obtain a Current Source Tree

If you do not have a repository with the current kernel source handy, use `git` to obtain one. Start with the mainline repository:

```sh
git clone git://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git
```

Note, however, that you may not want to develop against the mainline tree directly. Most subsystem maintainers run their own trees and want to see patches prepared against those trees. Check the `T:` entry for the subsystem in the `MAINTAINERS` file to find that tree (for example, `docs-next` for general documentation, `net` and `net-next` for networking, and `linux-next` only when maintainers ask for it), or simply ask the maintainer if the tree is not listed there.

For the other repositories in the MFCP Linux track, base your changes on each project's default branch:

| Entry point | Typical work | Upstream channel |
| --- | --- | --- |
| Linux kernel | `Documentation/translations/zh_CN/` proofreading, subsystem and driver fixes | Target subsystem mailing list |
| openRuyi | RISC-V RPM package updates, QEMU image verification, packaging and user docs | `openRuyi-Project/openRuyi`, `openRuyi-Project/homepage` (GitHub PR) |
| Sashiko | Sourced maintainer notes and review rules drawn from public reviews | `sashiko-dev/sashiko` (GitHub PR) |
| ELISA | Safety analysis reproduction and `PREEMPT_RT` experiment configurations and latency logs | `elisa-tech/wg-aerospace`, `elisa-tech/wg-lfscs` |

## Describe Your Changes

Describe your problem. Whether your patch is a one-line bug fix or 5000 lines of a new feature, there must be an underlying problem that motivated you to do this work. Convince the reviewer that there is a problem worth fixing and that it makes sense for them to read past the first paragraph.

Describe user-visible impact. Straight-up crashes and lockups are pretty convincing, but not all bugs are that blatant. Even if the problem was spotted during code review, describe the impact you think it can have on users. Keep in mind that the majority of Linux installations run kernels from secondary stable trees or vendor-specific trees that cherry-pick only specific patches from upstream, so include anything that helps route your change downstream: provoking circumstances, excerpts from `dmesg`, crash descriptions, performance regressions, latency spikes, lockups, and so on.

Quantify optimizations and trade-offs. If you claim improvements in performance, memory consumption, stack footprint, or binary size, include numbers that back them up. Also describe non-obvious costs. Optimizations usually involve trade-offs between CPU, memory, and readability, or between different workloads. Describe the expected downsides so the reviewer can weigh costs against benefits.

Once the problem is established, describe what you are actually doing about it in technical detail. Describe the change in plain English so the reviewer can verify that the code behaves as you intend.

The maintainer will thank you if you write your patch description in a form that can be pulled straight into `git` as a commit log. See "The Canonical Patch Format" below.

Solve only one problem per patch. If your description starts to get long, that is a sign you probably need to split up your patch. See "Separate Your Changes" below.

When you submit or resubmit a patch or patch series, include the complete patch description and justification. Do not merely state that this is version N of the series, and do not expect the subsystem maintainer to look up earlier emails or URLs to assemble the commit log. Each patch and its description must be self-contained; some reviewers may not have received earlier versions.

Describe your changes in imperative mood—write `make xyzzy do frotz`, not `[This patch] makes xyzzy do frotz` or `[I] changed xyzzy to do frotz`—as if you are giving orders to the codebase to change its behavior.

If you want to refer to a specific commit, include both the SHA-1 ID and its one-line summary so reviewers know what it is about:

```text
Commit e21d2170f36602ae2708 ("video: remove unnecessary
platform_set_drvdata()") removed the unnecessary
platform_set_drvdata(), but left the variable "dev" unused,
delete it.
```

Use at least the first 12 characters of the SHA-1 ID. The kernel repository contains a huge number of objects, making collisions with shorter IDs likely over time.

If related discussions or background information can be found online, add a `Link:` tag pointing to it. When linking to mailing-list archives, prefer `lore.kernel.org`, forming the URL from the email `Message-ID` header without angle brackets, and check that the link resolves to the right message:

```text
Link: https://lore.kernel.org/30th.anniversary.repost@klaava.Helsinki.FI
```

Still, make your explanation understandable without external resources. Summarize the relevant discussion points in the commit message itself.

If your patch fixes a bug introduced by a specific commit—for example, found with `git bisect`—use a `Fixes:` tag with the first 12 characters of the SHA-1 ID and the one-line summary. To keep parsing scripts simple, do not wrap this tag across multiple lines; it is exempt from the 75-column line-length rule:

```text
Fixes: 54a4f0239f2e ("KVM: MMU: make kvm_mmu_zap_page() return the number of pages it actually freed")
```

The following `git config` settings let `git log` and `git show` format commits in this style:

```ini
[core]
        abbrev = 12
[pretty]
        fixes = Fixes: %h ("%s")
```

Example usage:

```sh
$ git log -1 --pretty=fixes 54a4f0239f2e
Fixes: 54a4f0239f2e ("KVM: MMU: make kvm_mmu_zap_page() return the number of pages it actually freed")
```

## Separate Your Changes

Separate each logical change into a single patch.

For example, if your changes include both bug fixes and performance enhancements, split them into two or more patches. If your changes include an API update and a new driver using that API, split them into separate patches. Conversely, if a single logical change is scattered across multiple patches, squash them into one.

Keep in mind that each patch should be easy for reviewers to verify and should justify itself on its own merits. If one patch depends on another, simply state that dependency in the patch description.

When dividing changes into a series, take special care to ensure that the kernel builds and runs properly after every patch in the series. Developers using `git bisect` to track down regressions may split your series at any point; they will not thank you if you introduce broken intermediate commits.

If you cannot condense your patch set into a smaller series, post roughly 15 patches at a time and wait for review and integration before sending more.

## Style-Check and Validate Your Changes

Check your patch for violations of basic coding style as described in [Linux kernel coding style](https://docs.kernel.org/process/coding-style.html). Failing to do so wastes reviewers' time and will get your patch rejected, possibly without even being read.

One important exception applies when moving code from one file to another: do not modify the moved code in the same patch that moves it. Keeping movement and modification separate clarifies the actual diff and lets tools track file history properly.

Run `scripts/checkpatch.pl` against your patches prior to submission. Treat the checker as a guide, not a replacement for human judgment, but be prepared to justify any remaining violations. The script reports three levels:

- `ERROR`: things that are very likely wrong
- `WARNING`: things requiring careful review
- `CHECK`: things requiring thought

Before posting patches or opening a PR, complete real builds and runtime verification, and keep the exact commands, baseline commit, and logs:

- **Linux kernel and docs**: verify code changes with real builds or QEMU boot logs; for documentation or `Documentation/translations/zh_CN/` changes, run `make htmldocs` and inspect the rendered output and cross-references.
- **openRuyi**: update `SPECS/` per the [packaging guidelines](https://www.openruyi.cn/docs/guide/packaging-guidelines/), build real `riscv64` RPMs, run `rpmlint` on source and binary RPMs, and verify install, runtime, upgrade, or removal inside a QEMU image with full launch commands and logs.
- **Sashiko**: document sourced conventions under `projects/linux/prompts/maintainers/` scoped with `paths` or `symbols`, and pass `cargo test test_shipped_maintainer_notes_parse`, `make check-pr`, and `sashiko review --project sashiko HEAD`.
- **ELISA**: state hardware platform, kernel version, config, workload, and measurement parameters; distinguish real hardware from virtualized runs and never report QEMU latencies as hardware results.

## Select the Recipients for Your Patch

Always copy the appropriate subsystem maintainers on any patch to code they maintain; look through `MAINTAINERS` and source revision history to find them. `scripts/get_maintainer.pl` is very useful here, though you should verify its output rather than blindly copying unrelated people. If you cannot find a maintainer for the subsystem, Andrew Morton (`akpm@linux-foundation.org`) serves as the maintainer of last resort.

You should normally also select at least one mailing list to receive a copy. `linux-kernel@vger.kernel.org` is the default list for all patches, but its volume has driven many developers away from reading it. Check `MAINTAINERS` for a subsystem-specific list where your patch will receive better attention (many lists are listed at [subspace.kernel.org](https://subspace.kernel.org/)). Do not spam unrelated lists.

Common list checks before posting:

| List | Check before sending |
| --- | --- |
| `linux-doc` | Base on `docs-next` and check HTML output; copy the relevant subsystem for driver or architecture docs |
| `linux-riscv` | Verify target tree and record QEMU or hardware configuration; cite spec version and ratification status for extensions |
| `netdev` | Base fixes on `net` and new work on `net-next`, using `--subject-prefix='PATCH net'` or `'PATCH net-next'`; watch merge-window closures |
| `linux-kernel` | Start with specific subsystem maintainers and list; check `MAINTAINERS` before copying LKML |

Linus Torvalds is the final arbiter of all changes accepted into the Linux kernel (`torvalds@linux-foundation.org`). He receives a high volume of mail, so as a general rule do not email patches to him directly.

If you have a patch fixing an exploitable security bug, send it to `security@kernel.org`. Severe bugs may require a short embargo so distributors can ship updates; in such cases, do not send the patch to any public list. See [Security bugs](https://docs.kernel.org/process/security-bugs.html).

Patches that fix a severe bug in a released kernel should be directed toward the stable maintainers by putting the following line in the sign-off area of the patch itself (not in the email recipients):

```text
Cc: stable@vger.kernel.org
```

Read [Everything you ever wanted to know about Linux -stable releases](https://docs.kernel.org/process/stable-kernel-rules.html) in addition to this guide.

If changes affect userland-kernel interfaces, send the manual-pages maintainer a man-pages patch or at least a notification of the change, and copy `linux-api@vger.kernel.org`.

## No MIME, No Links, No Compression, No Attachments. Just Plain Text

Linus and other kernel developers need to read and comment on the changes you submit. It is important that developers can quote your patch with standard email tools and insert comments directly beside your code.

For this reason, all patches must be submitted inline as plain text (`text/plain`). The easiest and recommended way is to use `git send-email` (interactive tutorial at [git-send-email.io](https://git-send-email.io/)) or `b4`.

> [!WARNING]
> After configuring your email setup, send a test patch only to yourself (or run `b4 send --reflect`), save the raw received message, and run `git am` on a clean branch at the same base commit to verify that diffs, tabs, and whitespace survived intact. If you cut-and-paste instead of using `git send-email`, disable HTML, `format=flowed`, and automatic line wrapping.

Do not attach patches as MIME attachments, compressed or uncompressed. Many mail clients do not treat MIME attachments as plain text, preventing inline code review and adding extra work for maintainers, which reduces the chance of your patch being accepted. Only use MIME if your mail path corrupts patches and someone specifically asks you to resend that way.

See [Email clients info for Linux](https://docs.kernel.org/process/email-clients.html) for client setup details. To read and reply to mailing-list threads, tools such as `neomutt` or [CRIEW](https://github.com/ChenMiaoi/CRIEW) work well; you can also inspect a full public series on [lore.kernel.org](https://lore.kernel.org/) (such as the [OpenRISC v5 series](https://lore.kernel.org/openrisc/20250905181258.9430-1-chenmiao.ku@gmail.com/T/) and [v4 review discussion](https://lore.kernel.org/openrisc/CAKxVwgdGe59F=giPXsukmQDO=XY58BH2gAMCV6uCR=vmwkAyyQ@mail.gmail.com/T/)) to see how cover letters, diffs, and revisions are written in practice.

## Respond to Review Comments

Your patch will almost certainly get comments from reviewers on ways it can be improved. You must respond to those comments; ignoring reviewers is a reliable way to get your patch ignored.

Always use `Reply-All` to preserve the mailing list and recipients, trim unrelated quoted text, and answer **inline** below each comment—never top-post. Comments or questions that do not lead to code changes almost certainly call for clearer code comments or commit-log text so the next reviewer understands what is happening.

Tell reviewers what changes you are making and thank them for their time. Code review is a tiring and time-consuming process, and reviewers occasionally get grumpy. Even then, respond politely and address the technical issues using code paths, specification references, and same-baseline test data. When posting the next revision, include a patch changelog below `---` or in the cover letter summarizing what changed since the previous version (see "The Canonical Patch Format" below).

## Do Not Get Discouraged or Impatient

After submitting your change, be patient. Reviewers are busy people and may not get to your patch immediately.

You should normally receive comments within about a week; if you do not, verify that you sent the patch to the right place, check lore, Patchwork, and 0-day/CI bot reports, and check whether the roughly two-week merge window is open. Wait at least one to two weeks before following up or resubmitting—longer during busy periods such as merge windows.

After waiting without feedback, retest on the latest baseline and send a brief `Reply-All` follow-up in the original thread, or resend an unchanged patch after a couple of weeks with `RESEND` in the subject:

```text
[PATCH Vx RESEND] sub/sys: Condensed patch summary
```

Do not add `RESEND` when submitting a modified version of your patch or series—`RESEND` applies strictly to resubmitting an unmodified patch. Modified revisions should increment the version number (`v2`, `v3`). Never message maintainers privately to rush a review, and never ask for a merge promise.

## Include PATCH in the Subject

Due to high email traffic to kernel mailing lists, it is common convention to prefix your subject line with `[PATCH]`. This lets developers distinguish patches from other email discussions. `git format-patch` and `git send-email` add this automatically.

## Sign Your Work — Developer's Certificate of Origin

To improve tracking of who did what—especially for patches that pass through multiple layers of maintainers—the kernel uses a "sign-off" procedure.

The sign-off is a simple line at the end of the patch explanation certifying that you wrote it or otherwise have the right to pass it on as an open-source patch. The rules are simple; if you can certify the following:

### Developer's Certificate of Origin 1.1

By making a contribution to this project, I certify that:

- (a) The contribution was created in whole or in part by me and I have the right to submit it under the open source license indicated in the file; or
- (b) The contribution is based upon previous work that, to the best of my knowledge, is covered under an appropriate open source license and I have the right under that license to submit that work with modifications, whether created in whole or in part by me, under the same open source license (unless I am permitted to submit under a different license), as indicated in the file; or
- (c) The contribution was provided directly to me by some other person who certified (a), (b) or (c) and I have not modified it.
- (d) I understand and agree that this project and the contribution are public and that a record of the contribution (including all personal information I submit with it, including my sign-off) is maintained indefinitely and may be redistributed consistent with this project or the open source license(s) involved.

then add a line saying:

```text
Signed-off-by: Random J Developer <random@developer.example.org>
```

Use your real name (sorry, no pseudonyms, handles, or anonymous contributions; MFCP requires full English or pinyin names—see [commit and DCO rules](../../CONTRIBUTING.md#提交格式与-dco)). `git commit -s` adds this automatically; reverts should also be signed off with `git revert -s`. AI tools cannot sign off.

Any further `Signed-off-by:` tags after the author's come from people handling and transporting the patch along its chain to maintainers and mainline. The chain should reflect the real path the patch took, with the first sign-off naming the primary author and the final sign-off belonging to the submitter.

## When to Use Acked-by:, Cc:, and Co-developed-by:

`Signed-off-by:` means the signer was involved in developing the patch or was in its delivery path.

If someone was not directly involved in preparing or handling a patch but wishes to record approval of it, they may ask to add an `Acked-by:` line to the changelog. `Acked-by:` is often given by the maintainer of affected code when that maintainer neither authored nor forwarded the patch. Note that `Acked-by:` does not necessarily cover the whole patch; if a patch touches multiple subsystems, an `Acked-by:` from one maintainer typically covers only that maintainer's code.

If someone should have an opportunity to comment on a patch but has not yet done so, you may add `Cc:`. This is the only tag that may be added without explicit consent from the named person, and it records that the person was copied on the submission.

`Co-developed-by:` states that a patch was co-created by multiple developers and lists co-authors beyond the `From:` author. Because it represents authorship, every `Co-developed-by:` must be immediately followed by that co-author's own `Signed-off-by:`. The order of `Signed-off-by:` tags should reflect chronological history, and the final `Signed-off-by:` must belong to the developer submitting the patch. The in-body `From:` line is optional if it matches the email header `From:`.

Example submitted by the `From:` author:

```text
<changelog>

Co-developed-by: First Co-Author <first@coauthor.example.org>
Signed-off-by: First Co-Author <first@coauthor.example.org>
Co-developed-by: Second Co-Author <second@coauthor.example.org>
Signed-off-by: Second Co-Author <second@coauthor.example.org>
Signed-off-by: From Author <from@author.example.org>
```

Example submitted by a co-author:

```text
From: From Author <from@author.example.org>

<changelog>

Co-developed-by: Random Co-Author <random@coauthor.example.org>
Signed-off-by: Random Co-Author <random@coauthor.example.org>
Signed-off-by: From Author <from@author.example.org>
Co-developed-by: Submitting Co-Author <sub@coauthor.example.org>
Signed-off-by: Submitting Co-Author <sub@coauthor.example.org>
```

## Using Reported-by:, Tested-by:, Reviewed-by:, Suggested-by:, and Fixes:

- `Reported-by:` gives credit to people who find and report bugs. Ask permission first if the bug was reported privately. Use it strictly for bug reports, not feature requests.
- `Tested-by:` indicates that the patch was successfully tested in some environment by the named person, informing maintainers of test coverage and crediting testers.
- `Reviewed-by:` indicates that the reviewer performed a technical review, had any questions or concerns satisfactorily addressed, and believes the change is worthwhile and free of known contested issues (without implying a warranty). Any reviewer who did the work may offer it, and a `Reviewed-by:` from someone familiar with the area significantly helps merge prospects.
- `Suggested-by:` credits the person who proposed the idea for the patch; ask permission first if the suggestion was not made in a public forum.
- `Fixes:` identifies the earlier commit that introduced the bug being fixed, helping both reviewers and the stable kernel team route the fix to the right releases.

Once `Tested-by:`, `Reviewed-by:`, or `Acked-by:` tags are explicitly offered on the list, include them on the applicable patches in your next revision. If a patch changes substantively in a later version, drop tags that may no longer apply and mention their removal in the patch changelog below `---`.

> [!NOTE]
> Attaching a `Fixes:` tag does not replace the stable-kernel rules or the requirement to add `Cc: stable@vger.kernel.org` for stable candidates.

## The Canonical Patch Format

If your patch lives in a Git repository, `git format-patch` handles most mechanical formatting. Tools cannot write the required explanation for you, so follow the canonical layout carefully.

The canonical patch subject line is:

```text
Subject: [PATCH 001/123] subsystem: summary phrase
```

The canonical patch body contains, in order:

1. A `From:` line naming the author, followed by a blank line (only needed when the sender is not the author).
2. The explanation text, wrapped to at most 75 columns, which becomes the permanent commit log.
3. A blank line.
4. `Signed-off-by:` and other trailers that belong in the permanent commit log.
5. A marker line containing only `---`.
6. Any additional comments unsuitable for the permanent changelog (such as revision changelogs and `diffstat`).
7. The actual patch (`diff` output).

Zero-padded numbering ensures alphabetical and numerical sorting agree. The "subsystem" identifies the kernel area being patched. The "summary phrase" concisely describes what the patch changes and why, in 70–75 characters or fewer; it must not be just a filename, and distinct patches in a series must not reuse the same summary phrase. It becomes the patch's permanent identifier in `git log --oneline` and archive searches.

Bracketed tags precede the summary to describe handling: revision numbers (`v2`, `v3`), `RFC` for requests for comment, and series numbering (`1/4`, `2/4`, etc.). Multi-patch series should include a `[PATCH 0/N]` cover letter. Subject examples:

```text
Subject: [patch 2/5] ext2: improve scalability of bitmap searching
Subject: [PATCH v2 001/207] x86: fix eflags tracking
```

Write the permanent changelog for readers who will view it months or years later without remembering the mailing-list discussion. When fixing a build error, include enough of the error message for someone searching logs to match it—concise yet descriptive.

The `---` marker tells patch tools where the commit log ends. Put revision changelogs and `diffstat` (generated automatically by `git`) **below** `---` so they are stripped automatically when the patch is applied:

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

### Backtraces in Commit Messages

Backtraces help document the call chain leading to a bug, but pasting raw `dmesg` output verbatim adds distracting timestamps, module lists, registers, and dumps. Trim the trace down to the lines relevant to the actual issue:

```text
unchecked MSR access error: WRMSR to 0xd51 (tried to write 0x0000000000000064)
at rIP: 0xffffffffae059994 (native_write_msr+0x4/0x20)
Call Trace:
 mba_wrmsr
 update_domains
 rdtgroup_mkdir
```

## Explicit In-Reply-To Headers

Manually adding `In-Reply-To:` headers (for example with `git send-email`) is useful to associate a fix with prior discussion such as a bug report.

For multi-patch series, however, avoid using `In-Reply-To:` to link new versions to older versions of the same series, so successive revisions do not turn into an unmanageable forest of references in mail clients. Start a fresh thread for each revision and link to earlier versions via `https://lore.kernel.org/` in the cover letter or below `---`.

## Providing Base Tree Information

Reviewers and automated CI pipelines need to know which base commit or branch your work applies on.

When generating patches with `git format-patch`, pass `--base=auto` from a topical branch to include base-tree information automatically:

```sh
$ git checkout -t -b my-topical-branch master
Branch 'my-topical-branch' set up to track local branch 'master'.
Switched to a new branch 'my-topical-branch'

# perform your edits and commits

$ git format-patch --base=auto --cover-letter -o outgoing/ master
outgoing/0000-cover-letter.patch
outgoing/0001-First-Commit.patch
outgoing/...
```

Editing `outgoing/0000-cover-letter.patch` reveals a `base-commit:` trailer at the bottom, allowing reviewers and CI to apply the series cleanly:

```sh
$ git checkout -b patch-review [base-commit-id]
Switched to a new branch 'patch-review'
$ git am patches.mbox
Applying: First Commit
Applying: ...
```

Make sure that the base commit exists in an official mainline or maintainer tree, not in a private local tree inaccessible to anyone else.

## Tooling and AI Tool Boundaries

Many technical aspects of patch preparation can be automated with `b4`, documented at [b4.docs.kernel.org](https://b4.docs.kernel.org/en/latest/), which handles dependency tracking, running `checkpatch`, and formatting and sending mail.

If you use AI coding assistants or code-generation tools, follow each community's accountability rules strictly:

- **Linux kernel**: mainline removed the mandatory `Assisted-by:` trailer (commit [`1e035297`](https://github.com/torvalds/linux/commit/1e035297ffdadf2184c3c773b8c098e372324aaf)). The rule is simple: whoever submits owns every line of the patch. Review every line yourself, verify provenance and licensing, sign the DCO yourself, and disclose substantive tool-generated content in cover letters and changelogs per the [tool-generated content guidelines](https://docs.kernel.org/process/generated-content.html).
- **openRuyi**: follow the [AI-Assisted Contribution Policy](https://openruyi.cn/community/policy/ai-contribution-policy/)—disclose substantial unmodified AI output in the PR description or comments (never in commit messages). The repository [`AGENTS.md`](https://github.com/openRuyi-Project/openRuyi/blob/main/AGENTS.md) forbids agents from pushing, opening PRs or issues, or posting public replies.
- **Fix root causes**: do not let a tool mask an upstream bug with a downstream workaround. Reproduce on the baseline and trace to the first point of failure; repeated rounds of unverified low-quality submissions quickly exhaust maintainer trust in your name and address.

## References

This guide is modeled on the official Linux kernel documentation:

- **Linux kernel documentation (English)**: [Submitting patches: the essential guide to getting your code into the kernel](https://docs.kernel.org/process/submitting-patches.html)
- **Linux kernel documentation (Simplified Chinese)**: [提交补丁：如何让你的改动进入内核](https://docs.kernel.org/translations/zh_CN/process/submitting-patches.html)
- [A guide to the Kernel Development Process](https://docs.kernel.org/process/development-process.html)
- [Linux Kernel patch submission checklist](https://docs.kernel.org/process/submit-checklist.html)
- [Linux kernel coding style](https://docs.kernel.org/process/coding-style.html)
- [Email clients info for Linux](https://docs.kernel.org/process/email-clients.html)
- [Everything you ever wanted to know about Linux -stable releases](https://docs.kernel.org/process/stable-kernel-rules.html)
- [Security bugs](https://docs.kernel.org/process/security-bugs.html)
- [Tool-generated content guidelines](https://docs.kernel.org/process/generated-content.html)
- [b4 documentation](https://b4.docs.kernel.org/en/latest/)
- Andrew Morton, "The perfect patch" (tpp): <https://www.ozlabs.org/~akpm/stuff/tpp.txt>
- Linus Torvalds's mail on the canonical patch format: <https://lore.kernel.org/r/Pine.LNX.4.58.0504071023190.28951@ppc970.osdl.org>
