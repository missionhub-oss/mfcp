---
id: "yocto"
title: "Yocto Learning and Contribution Roadmap"
subtitle: "From booting your first qemu image to maintaining recipes and layers on OpenEmbedded lists"
summary: "A practical guide to Yocto Project setup and upstream contributions covering Quick Build, debugging commands, per-layer mailing-list routing, Upstream-Status and OE-Core patchtest, the AI-Generated policy, and stalled patch follow-up."
updated_at: "2026-11-29"
upstream_repos:
  - label: "yoctoproject/poky"
    url: "https://github.com/yoctoproject/poky"
  - label: "openembedded/openembedded-core"
    url: "https://github.com/openembedded/openembedded-core"
  - label: "openembedded/meta-openembedded"
    url: "https://github.com/openembedded/meta-openembedded"
quick_links:
  - label: "Official Docs"
    url: "https://docs.yoctoproject.org/"
  - label: "Contributor Guide"
    url: "https://docs.yoctoproject.org/contributor-guide/index.html"
  - label: "Quick Build"
    url: "https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html"
  - label: "AI Contribution Policy"
    url: "https://docs.yoctoproject.org/contributor-guide/ai-assisted-contribution-policy.html"
  - label: "Layer Index"
    url: "https://layers.openembedded.org/"
  - label: "Yocto Git"
    url: "https://git.yoctoproject.org/"
task_tags:
  - label: "Available Yocto tasks"
    query: "project=yocto&status=available"
  - label: "All Yocto tasks"
    query: "project=yocto"
  - label: "Linux packaging (related skills)"
    query: "project=linux&tag=packaging"
  - label: "All-project L1 tasks"
    query: "status=available&level=1"
related_blogs:
  - "linux-contribution-workflow"
---

## What We Focus On Here

Right now, our Yocto tasks focus on two main areas:

- **Fixing issues in upstream Yocto**: recipe upgrades, CVE and cross-build fixes, `ptest` additions, and layer compatibility issues on the upstream trees.
- **Fixing and updating our downstream Yocto Chinese documentation repository**: proofreading translations against current upstream docs, updating stale commands, correcting inaccurate explanations, and fixing docs builds.

You are not confined to these two areas. I lay them out first because we have active maintainers and reviewers here who can keep your changes moving smoothly—and if you want to tackle another layer or board in Yocto, I warmly welcome you to open a new direction in MFCP yourself.

## Repositories and Settlement Up Front

MFCP 2026 lists three Yocto upstreams: `yoctoproject/poky`, `openembedded/openembedded-core` (OE-Core), and `openembedded/meta-openembedded`.

> [!IMPORTANT]
> One thing I want you to check before starting: mailing-list threads, Patchwork records, and merged commits document your work, while 2026 automated settlement requires a merged GitHub PR you authored on an eligible repo's default branch. Since these three GitHub repos are mirrors and patches merge via mailing lists, confirm acceptance and settlement handling with your mentor in the task issue before claiming (see [2026 progression rules](../../programs/2026/progression.md)).

## Set Up Your Host and Start Debugging

1. **Set up your host and shared caches once**: install host dependencies on a supported Linux distro per [Quick Build](https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html) with plenty of disk space; I strongly recommend pointing `DL_DIR` and `SSTATE_DIR` in `conf/local.conf` to shared directories so fresh build folders reuse cached work.
2. **Build and boot `core-image-minimal`**: starting with Yocto 5.3 (Whinlatter), `poky`'s `master` branch is retired and current Quick Build uses `./bitbake/bin/bitbake-setup init`. If you want to start on the stable **Scarthgap 5.0 LTS** branch first, you can use the classic `poky` flow:

```sh
# Scarthgap 5.0 LTS (poky flow); for master, follow Quick Build with bitbake-setup init
git clone https://git.yoctoproject.org/poky && cd poky
git checkout -t origin/scarthgap -b my-scarthgap
source oe-init-build-env build
bitbake core-image-minimal
runqemu qemux86-64 nographic
```

Log in as `root`, run `uname -a`, press `Ctrl-A X` to exit, and map out how BitBake, OE-Core, layers, recipes (`.bb`), and `.bbappend` connect.
3. **Start with focused recipe and testing fixes**: I suggest starting with recipe upgrades (`devtool upgrade`), CVE fixes, cross-build fixes, `run-ptest` additions (verified with `ptest-runner`), simple `.bbappend` files, or doc updates before tackling BSP/Meta Layer adaptation (`yocto-check-layer`), LTS migrations, or `oe-selftest` suites. You will rely on these debugging commands constantly:

```sh
devtool upgrade <recipe>              # upgrade and edit in workspace layer
devtool finish <recipe> <layer>       # move changes back to target layer
bitbake <recipe> -c cleansstate       # rebuild cleanly without stale sstate
bitbake <recipe> -c devshell          # open the exact build shell
bitbake -e <recipe> | grep -E '^(SRC_URI|PV|DEPENDS)='
```

When a build fails, look past the last terminal lines and read `tmp/work/<arch>/<recipe>/<pv>/temp/log.do_<task>` and `run.do_<task>`. If few Yocto tasks are listed in the [Task Plaza](../../tasks/?project=yocto), I welcome you to propose one via [New Issue](https://github.com/missionhub-oss/mfcp/issues/new/choose) based on real Patchwork upgrade needs, `cve-check` gaps, or missing `ptest` coverage.

## Mailing-List Routing and Patch Rules

### Route Each Layer to the Right List

Subscribe to the target list before sending so your patch isn't held for moderation:

| Where you made changes | Mailing list | What I suggest checking |
| --- | --- | --- |
| OE-Core `meta/` and `scripts/` | `openembedded-core@lists.openembedded.org` | Look up `RECIPE_MAINTAINER` in `meta/conf/distro/include/maintainers.inc` and copy with `--cc` |
| `meta-openembedded` sublayers | `openembedded-devel@lists.openembedded.org` | Always include the sublayer prefix, e.g. `--subject-prefix="meta-oe][PATCH"` |
| BitBake | `bitbake-devel@lists.openembedded.org` | BitBake code and docs |
| Poky layers (`meta-poky`, `meta-yocto-bsp`) | `poky@lists.yoctoproject.org` | Distro layer and reference BSPs |
| Yocto docs | `docs@lists.yoctoproject.org` | Documentation updates |

### Mandatory Rules and `patchtest`

- **Commit messages**: use `recipe-or-area: summary`, explain the change and verification (I recommend testing at least `qemux86-64` and `qemuarm64` after `cleansstate`), and end with your real-name `Signed-off-by:`; each `Co-developed-by:` must be followed immediately by that co-author's `Signed-off-by:`.
- **`Upstream-Status:`**: required in the header of every `.patch` file under a recipe directory. Recognized values: `Pending`, `Submitted [link]`, `Backport [ref]`, `Denied`, `Inactive-Upstream`, and `Inappropriate [<standard reason>]` (e.g. `Inappropriate [oe specific]`).
- **`patchtest` (`openembedded-core` only)**: run this locally before sending OE-Core patches:

```sh
pip install -r meta/lib/patchtest/requirements.txt
bitbake-layers add-layer ../meta-selftest
patchtest --patch outgoing/0001-example.patch
```

- **Plain-text email**: send with `git format-patch -M -s` and `git send-email` (no HTML or attachments), test on yourself first, reply inline with `Reply All` (never top-post), and post revisions as `-v2` with version notes below `---`.

## Follow Yocto's AI Policy

Yocto publishes a dedicated [AI-Assisted Contribution Policy](https://docs.yoctoproject.org/contributor-guide/ai-assisted-contribution-policy.html) covering patches, commits, emails, Bugzilla, security reports, and the wiki:

- **Mandatory `AI-Generated:` trailer**: whenever AI generated code or commit text, add `AI-Generated: <tool or framework>, <model>` (for example `AI-Generated: Claude Code, Opus 5.0`); for mixed human/AI patches, briefly note which parts came from the tool.
- **Disclose outside commits too**: mention AI output used in mailing-list messages, Bugzilla, and security reports.
- **No purely AI-driven submissions**: fully automated AI contributions lacking substantial human involvement are declined.
- **Confidentiality and upstream rules**: never feed embargoed vulnerabilities or confidential data to third-party hosted AI services; check license terms and copyright, and also obey the upstream software's own AI policy when patching recipes.
- **Sign the DCO yourself**: AI cannot sign `Signed-off-by:`; understand, build, and verify every change personally.

## Following Up on Stalled Patches and Notes

If 1–2 weeks pass without a reply, check Patchwork, patchtest, AutoBuilder feedback, and your list/prefix, rebase onto the target layer repo's latest `master` (e.g. `openembedded-core` or `meta-openembedded`) and retest, then send a short `Reply All` ping on the original thread:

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
> Never DM maintainers or nudge for merges in chat groups—keep all technical discussion in the public mailing-list thread.

When you write build or debugging notes, capture the release branch, each layer repo's commit SHA, `MACHINE`, `local.conf` overrides, log paths, and Patchwork links so others can repeat your build, scrubbing credentials and private paths before publishing.
