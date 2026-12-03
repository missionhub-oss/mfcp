---
id: "yocto"
title: "Yocto Contribution Guide"
subtitle: "How to get your changes into the Yocto Project and OpenEmbedded upstreams"
summary: "A Yocto contribution guide modeled on the official Yocto Project Contributor Guide, covering build setup, identifying the component, splitting and describing changes, DCO sign-off, Upstream-Status and CVE tags, testing, patchtest, choosing a mailing list, plain-text email, stable branches, review follow-up, patch tracking, the AI-assisted contribution policy, and references."
updated_at: "2026-12-03"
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
  - label: "Submitting Changes"
    url: "https://docs.yoctoproject.org/contributor-guide/submit-changes.html"
  - label: "Quick Build"
    url: "https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html"
  - label: "AI Contribution Policy"
    url: "https://docs.yoctoproject.org/contributor-guide/ai-assisted-contribution-policy.html"
  - label: "Patchwork"
    url: "https://patchwork.yoctoproject.org/"
  - label: "Layer Index"
    url: "https://layers.openembedded.org/"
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

Most core components of the Yocto Project and OpenEmbedded take patches by mailing list, not by GitHub PR. If you haven't worked this way before, the process can feel daunting. This guide collects the rules from the official Contributor Guide that matter most; following them will greatly improve the chances of your patches being accepted.

This guide is deliberately brief. The official documents are authoritative: see [Contributing Changes to a Component](https://docs.yoctoproject.org/contributor-guide/submit-changes.html) for the full process and the [Recipe Style Guide](https://docs.yoctoproject.org/contributor-guide/recipe-style-guide.html) for how recipes should be written. It assumes you use `git` to prepare your changes; if you don't know `git` yet, learn it first.

Within MFCP, the Yocto track covers two kinds of work. The first is fixing real problems in upstream Yocto: recipe upgrades, CVE fixes, cross-compile errors, new `ptest` coverage, and layer compatibility issues. The second is fixing our downstream Chinese translation of the Yocto docs: checking translations against the latest English docs, updating outdated commands, correcting mistakes, and fixing the docs build. You're not limited to these. Both have active maintainers and reviewers, so work moves faster there; if you want to work on another layer or board, propose it in MFCP.

> [!IMPORTANT]
> When working on an MFCP task, pick an open issue labeled `project/yocto` from the [Task Plaza](../../tasks/?project=yocto&status=available) and follow the [task claiming process](../../CONTRIBUTING.md#申领任务) until a maintainer confirms you as the assignee. MFCP 2026 automatic settlement only counts one thing: a GitHub PR you authored that was merged into the default branch of an eligible repository. The three GitHub repositories above are mirrors, and Yocto patches merge through mailing lists, so mailing-list threads, Patchwork records, and merged commits are not settled automatically. Before claiming, agree with your mentor in the task issue on how your work will be accepted and settled (see the [2026 progression rules](../../programs/2026/progression.md)).

## Why Mailing Lists

Yocto values peer review. A patch posted to a public list is read not only by the maintainer who makes the final call, but by many people the maintainer may not even know, and it's often these surprise reviewers who catch the most interesting issues. Many long-time developers have also built their tools and habits around email. To make things easier for newcomers, the project tracks every patch in [Patchwork](https://patchwork.yoctoproject.org/) and uses `patchtest` to check formatting automatically.

## Set Up a Build Environment

Install the host dependencies from [Quick Build](https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html) on a [supported Linux distribution](https://docs.yoctoproject.org/ref-manual/system-requirements.html), and leave plenty of disk space; Yocto uses a lot.

Since Yocto 5.3 (Whinlatter), the combined `poky` repository is no longer updated; build directories are now set up with `bitbake-setup`. We suggest getting your first image working on the current long-term support release, **Wrynose 6.0 LTS** (supported until April 2030):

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

Log in as `root` (the fragment enabled above allows an empty password), run `uname -a`, and press `Ctrl-A X` to quit QEMU. To send patches against the development branch, use `poky-master` instead of `poky-wrynose`.

We strongly recommend pointing `DL_DIR` (source downloads) and `SSTATE_DIR` (build cache) in `conf/local.conf` at a separate shared directory. Then, when you delete a build directory and start again, most things won't need to be downloaded or rebuilt.

Once it works, take some time to understand how these pieces fit together: BitBake (the build tool), OE-Core (the core metadata layer), layers, recipes (`.bb` files), and `.bbappend` files (additions to an existing recipe).

## Identify the Component

The Yocto ecosystem is made of layers, so first work out which component the problem belongs to:

- Hardware problems usually belong to the BSP layer you're using; ask the BSP provider first.
- Build or configuration problems in a distro setup should go to that distro layer first.
- Generic problems, or problems in core classes or metadata, belong to OE-Core or BitBake.

Every layer should have a `README` that says where to report issues, where to send patches, and how to reach the maintainers. Read it before you start. If you want to add a recipe that fits neither OE-Core nor `meta-openembedded`, look for a suitable layer in the [Layer Index](https://layers.openembedded.org/). If you're unsure, ask on the general `yocto` list or on `openembedded-devel`.

If the Task Plaza has few open Yocto tasks, look for real needs among upgrade requests on Patchwork, vulnerabilities reported by `cve-check` that nobody has fixed, or recipes without `ptest`, and then propose a task by [opening an issue](https://github.com/missionhub-oss/mfcp/issues/new/choose).

## Get the Source and Create a Branch

Set your `git` identity, and remove the Git version signature that `git format-patch` adds to the end of each patch by default:

```sh
git config --global user.name "Your Real Full Name"
git config --global user.email "you@example.com"
git config --global format.signature ""
```

Clone the repository of the component you're changing and create a branch from the upstream reference branch (usually `master`). Use a separate branch for each unrelated set of changes:

```sh
git clone https://git.openembedded.org/openembedded-core
cd openembedded-core
git checkout master
git checkout -b my-changes
```

## Practise on Small Changes First

Start with something small: upgrade a recipe (`devtool upgrade`), fix a CVE or a cross-compile error, add `run-ptest` to a recipe (and check it passes with `ptest-runner` in qemu), write a simple `.bbappend`, or fix some docs. Once you're comfortable, move on to BSP or layer adaptation (checked with `yocto-check-layer`), migrations between releases or LTS versions, and `oe-selftest` automation.

You'll use these commands all the time when something breaks:

```sh
devtool upgrade <recipe>              # upgrade and edit the recipe in a temporary workspace layer
devtool finish <recipe> <layer>       # write the changes back to the target layer
bitbake <recipe> -c cleansstate       # wipe the cache and rebuild so stale output can't hide the problem
bitbake <recipe> -c devshell          # open a shell in the recipe's build environment
bitbake -e <recipe> | grep -E '^(SRC_URI|PV|DEPENDS)='   # see the final values of variables
```

When a build fails, the last few terminal lines rarely tell you why. Go to `tmp/work/<arch>/<recipe>/<pv>/temp/` and read `log.do_<task>` (the full log) and `run.do_<task>` (the script that actually ran).

## Separate and Describe Your Changes

Make each logical change its own commit; each commit becomes one of the patches you send. Small, self-contained changes are easier to review, easier to rebase and merge, and keep the history clean.

For example, when adding several new recipes, add each one in its own commit. When upgrading an existing recipe, remove the old version and add the new one in the same commit.

Commit with `git commit -s`, which adds the `Signed-off-by:` line for you.

How to write the commit message:

- **Subject**: a short one-line summary, prefixed with the recipe name, or with a short path to the changed file if it isn't a recipe. If you're unsure of the prefix, see what earlier commits to the same files used: `git log --oneline <paths>`.
- **Body**: say what you changed, why, and how, and ideally how you tested it. For a simple change that the subject already explains, the body can be empty.
- **Bug IDs**: when fixing a bug in Yocto Bugzilla, write `Fixes [YOCTO #<bug-id>]` in the body.
- **Credit tags**: `Reported-by:` credits whoever reported the bug, and `Suggested-by:` credits whoever suggested the idea. `Tested-by:` and `Reviewed-by:` are usually added by the maintainer who accepts the patch, or by you once someone has explicitly given them. `Cc:` lists people to copy; `git send-email` picks these up automatically.

Example:

```text
zlib: upgrade 1.3 -> 1.3.1

Fixes [YOCTO #12345]

Drop the backported patch that is now part of the release.
Tested with core-image-minimal and ptest on qemux86-64 and qemuarm64.

Signed-off-by: Your Real Full Name <you@example.com>
```

If you forgot a tag, add it with `git commit --amend`.

## Sign Your Work — Developer's Certificate of Origin

`Signed-off-by:` means you agree to the [Developer's Certificate of Origin 1.1](https://developercertificate.org/) (DCO): you have the right to submit the contribution under the relevant open source license. The rules are the same as for the Linux kernel.

Use your real name (no pseudonyms, GitHub usernames, or anonymous contributions; MFCP also requires the full Pinyin for Chinese names, see the [commit rules](../../CONTRIBUTING.md#提交格式与-dco)). AI tools can't sign the DCO.

When several people worked on a patch, each `Co-developed-by:` line must be followed right away by that co-author's own `Signed-off-by:`, and the last `Signed-off-by:` must be the person who sends the patch.

## Add Upstream-Status and CVE Tags to Recipe Patches

Every `.patch` file in a recipe directory needs an `Upstream-Status:` line in its header, stating where the patch stands upstream. This helps track patches and keep down the number that have to be carried long-term. The patch description should also explain the problem it fixes and link to the bug tracker or mailing-list archive.

| Value | Meaning |
| --- | --- |
| `Pending` | Not yet sent upstream. Use only when there's a real obstacle, and give the reason in the patch |
| `Submitted [where]` | Sent upstream and awaiting acceptance; say where in the brackets |
| `Backport [version]` | Accepted upstream, or taken from a newer upstream version; give the commit ID or version |
| `Denied` | Rejected upstream; give the reason in the patch |
| `Inactive-Upstream [lastcommit: when (and/or) lastrelease: when]` | The upstream project has had no activity for years; ideally link to where this can be seen |
| `Inappropriate [reason]` | Not suitable for upstream. Only two reasons are accepted today: `oe specific` or `upstream ticket <link>` |

Patches that fix CVEs must also have a `CVE:` tag listing every CVE they fix, separated by spaces:

```text
Upstream-Status: Backport [https://example.org/project/commit/<sha>]
CVE: CVE-2026-12345
Signed-off-by: Your Real Full Name <you@example.com>
```

## Test Your Changes

Test every contribution. Pick the tests that fit what you changed:

- **Build environment**: `bitbake-selftest` for changes inside BitBake, `oe-selftest` for combinations of BitBake runs, and `oe-build-perf-test` for build performance.
- **Recipes**: run `ptest` if the recipe has it, and use `testimage` to build an image, boot it, and run test cases on it. Where relevant, make sure the `native` and `nativesdk` variants build too.
- **SDK**: use `testsdk` and `testsdk_ext` to build, install, and test the SDK or extensible SDK.

Test at least on `qemux86-64` and `qemuarm64`, and run `cleansstate` on the target recipe before rebuilding so that stale cached output can't hide problems. See [Yocto Project Tests](https://docs.yoctoproject.org/test-manual/intro.html) for more test types.

## Create Your Patches

If your branch has more than one commit, include a cover letter describing the series. The easiest way is to keep the cover letter in the branch description; its first line becomes the cover letter's subject:

```sh
git branch --edit-description
git format-patch --cover-letter --cover-from-description=auto <ref-branch>
```

For a single commit with no cover letter, just run `git format-patch <ref-branch>`. The resulting `.patch` files are numbered, and the cover letter is `0000-cover-letter.patch`.

Read every patch file (including the cover letter) once more before sending. Seeing your changes from a different angle often turns up typos, whitespace problems, or lines and files you didn't mean to change.

## Check Patches with patchtest

`patchtest` ships with OE-Core. It checks patch formatting and information needed for maintenance (such as `Signed-off-by:`), but doesn't test functionality. It currently supports only `openembedded-core` branches. Set it up in an OE-Core tree:

```sh
pip install -r meta/lib/patchtest/requirements.txt
source oe-init-build-env
bitbake-layers add-layer ../meta-selftest
```

Then check a single patch or a whole directory:

```sh
patchtest --patch <patch_name>
patchtest --directory <directory_name>
```

`patchtest` checks each patch on its own, so if a patch depends on earlier patches in the same series, the `merge on head` test may report a false failure.

## Choose the Mailing List

Send each patch to the list for the code you changed; the component's `README` has the final say. Patches sent to the wrong list rarely get read:

| What you changed | Send to | Watch out for |
| --- | --- | --- |
| OE-Core `meta/`, `meta-selftest/`, `meta-skeleton/`, and `scripts/` | `openembedded-core@lists.openembedded.org` | Look up the recipe's `RECIPE_MAINTAINER` in `meta/conf/distro/include/maintainers.inc` and copy them with `--cc` |
| Any `meta-openembedded` sublayer | `openembedded-devel@lists.openembedded.org` | Always include the sublayer prefix, e.g. `--subject-prefix="meta-oe][PATCH"` |
| BitBake | `bitbake-devel@lists.openembedded.org` | BitBake code and docs |
| The `meta-yocto` repository (`meta-poky/`, `meta-yocto-bsp/`) | `poky@lists.yoctoproject.org` | Reference distro and reference board support |
| Yocto docs | `docs@lists.yoctoproject.org` | Doc fixes and new pages |

Subscribe to the list before sending, or your email will bounce. If you don't want every message, set your subscription to "no email": you can still post, and people replying to you will copy you by default. List history is available in the web archives or on [lore.kernel.org](https://lore.kernel.org/).

## Plain Text Only: Use git send-email

Maintainers apply your patches straight from your email with `git am`, so the email must not contain whitespace altered by a mail client, or any HTML. `git send-email` is the only reliable way to send them. Don't send patches as regular attachments; reviewers won't be able to quote specific lines to comment on them.

Example SMTP configuration:

```sh
git config --global sendemail.smtpserver smtp.example.com
git config --global sendemail.smtpserverport 587
git config --global sendemail.smtpencryption tls
git config --global sendemail.smtpuser you@example.com
```

If your email domain uses DMARC, the list may rewrite your sender as `Your Name via lists.openembedded.org`, and `git am` will record the wrong author. Set the following so an extra, correct `From:` line is added at the top of the message body; it should match `user.email` and your `Signed-off-by:`:

```sh
git config --global sendemail.from "you@example.com"
```

Send the patches:

```sh
git send-email --to <mailing-list-address> *.patch
```

Check each subject line and recipient list before you confirm. `git send-email` automatically copies anyone named in tags such as `Signed-off-by:` and `Reported-by:`. Before your first real send, email the patches to yourself to make sure they aren't mangled or line-wrapped.

To avoid remembering options every time, set the list and sublayer prefix per repository (the prefix setting only works when the repository contains a single layer):

```sh
git config --local sendemail.to openembedded-devel@lists.openembedded.org
git config --local format.subjectprefix "meta-something][PATCH"
```

## Submit Changes to Stable Branches

Stable branches only take fixes for identified bugs or CVEs, and the changes must be small, isolated, and easy to understand. Large or complex fixes are unlikely to be accepted, and branches that have reached end of life (EOL) usually take no changes at all. See the [Releases](https://wiki.yoctoproject.org/wiki/Releases) page for each stable branch's status and maintainer.

1. Identify the bug or CVE you're fixing and collect the details.
2. Check whether `master` already has the fix:
   - **It does**: email the stable branch maintainer and the mailing list with a backport request naming the bug or CVE, the fixing commit on `master`, and the branches you want it backported to.
   - **It doesn't**: get the fix into `master` first, then request the backport as above.
   - **The `master` fix doesn't apply** (for example, `master` already has a newer version that includes the fix): as a last resort, send a patch directly for the stable branch, with the branch name in the subject, e.g. `git format-patch --subject-prefix='wrynose][PATCH' ...`.

## Respond to Review and Send New Versions

You may get feedback from community members or from `patchtest`. Patches with problems usually have to be fixed before they're accepted.

- Use `Reply All` to keep the list and everyone else copied, and reply **inline** below each comment rather than at the top (no top-posting).
- Fix the original commits. **Don't** add new "fix the previous version" commits at the tip of your branch. Use `git commit --amend` for a single commit and `git rebase -i <ref-branch>` for several.
- Generate the new version with `git format-patch -v2 <ref-branch>`, which changes the subject to `[PATCH v2]`.
- Under the `---` line of each patch, list what changed in each version. This part doesn't go into the commit history:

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

- Add `Cc:` tags in the commit message for reviewers who commented on the previous version.
- Test the new version too. Don't just hand-edit the patch files that `git format-patch` produced and resend them.

## Track Your Patches and Don't Get Discouraged

[Patchwork](https://patchwork.yoctoproject.org/) shows the status of every patch, and `patchtest` notifies you when it finds problems.

A few days without a reply doesn't mean you've been ignored. Many maintainers don't send acknowledgement emails when they merge patches, so run `git pull` to check whether your patch is already in, or look for it in a `master-next` testing branch (OE-Core, BitBake, and `meta-yocto` all have one). Feature patches and recipe upgrades aren't merged during a feature freeze, so you may need to wait until it's lifted.

If 1–2 weeks go by with no reply, check Patchwork, `patchtest`, and AutoBuilder feedback, make sure you used the right list and sublayer prefix, then rebase onto the target repository's latest `master` and test again. If everything checks out, send one short reminder with `Reply All` on the original thread:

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
> Don't message maintainers privately, and don't ask for merges in chat groups. Keep all technical discussion in the public mailing-list thread.

## AI-Assisted Contribution Policy

Yocto has its own [AI-Assisted Contribution Policy](https://docs.yoctoproject.org/contributor-guide/ai-assisted-contribution-policy.html). It applies to any contribution with non-trivial AI-generated content: patches, commit messages, cover letters, review comments, mailing-list discussions, Bugzilla, security reports, and the wiki. Copying a single line of AI output or autocompleting a function signature doesn't count, but if in doubt, disclose.

- **Disclose in commits**: whenever code or commit message text was generated by AI, add `AI-Generated: <tool or framework>, <model>` to the commit message, e.g. `AI-Generated: Claude Code, Opus 5.0`. For mixed human and AI work, briefly say which parts came from the tool.
- **Disclose in emails and reports too**: when you use AI output in emails, bug reports, or security reports, say so clearly, with the `AI-Generated` tag or a plain sentence.
- **You're responsible for what you send**: you must understand and be able to explain every change, respond to review, and follow up with revisions. Bug and security reports need evidence beyond the AI's word. Don't act as a relay between an AI agent and the community, pasting review questions into the AI and its answers back unedited.
- **No fully automated contributions**: contributions that rely entirely on AI, without significant human involvement, judgement, or review, will be rejected.
- **Only you add `Signed-off-by:`**: an AI agent must never add this tag.
- **Confidentiality, copyright, and upstream rules**: never give confidential information (including embargoed vulnerabilities) to AI services run by third parties. Make sure the tool's terms don't restrict using its output under an open source license, and if the output includes existing third-party code, confirm the license and credit it. When patching upstream software, also follow that project's own AI policy.

## Keep Reproducible Notes

When you write up a build or a debugging session, record the release branch, the commit SHA of each layer repository, your `MACHINE`, any `local.conf` changes, log paths, and Patchwork links, so others can reproduce your work. Remove credentials and private paths before publishing.

## References

This guide is modeled on the following official Yocto Project documents:

- [Contributing Changes to a Component](https://docs.yoctoproject.org/contributor-guide/submit-changes.html)
- [Identifying the component](https://docs.yoctoproject.org/contributor-guide/identify-component.html)
- [Recipe Style Guide](https://docs.yoctoproject.org/contributor-guide/recipe-style-guide.html) (including Patch Upstream Status and CVE patches)
- [AI-Assisted Contribution Policy](https://docs.yoctoproject.org/contributor-guide/ai-assisted-contribution-policy.html)
- [Yocto Project Quick Build](https://docs.yoctoproject.org/brief-yoctoprojectqs/index.html)
- [Yocto Project Tests — Types of Testing Overview](https://docs.yoctoproject.org/test-manual/intro.html)
- [Yocto Project Releases](https://wiki.yoctoproject.org/wiki/Releases)
- [OpenEmbedded Layer Index](https://layers.openembedded.org/)
- [Linux kernel documentation: Submitting patches](https://docs.kernel.org/process/submitting-patches.html) (Yocto follows it for splitting patches and using tags)
