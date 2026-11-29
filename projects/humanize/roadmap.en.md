---
id: "humanize"
title: "Humanize Learning and Contribution Roadmap"
subtitle: "From installing and running your first flow to contributing to the runtime and Flowverse"
summary: "A practical guide to Humanize 2 covering dual-track settlement, ralph_loop and polish setup, local checks and credential isolation, Conventional Commits, Flowverse manifests, and PR follow-up."
updated_at: "2026-11-29"
upstream_repos:
  - label: "humanfia/humanize"
    url: "https://github.com/humanfia/humanize"
  - label: "humanfia/flowverse"
    url: "https://github.com/humanfia/flowverse"
quick_links:
  - label: "Official Docs"
    url: "https://humanfia.ai/humanize/"
  - label: "Practice Courses"
    url: "https://github.com/missionhub-oss/mfcp/blob/main/projects/humanize/learning-courses.md"
  - label: "Flow Catalog"
    url: "https://humanfia.ai/flows/"
  - label: "Upstream CONTRIBUTING"
    url: "https://github.com/humanfia/humanize/blob/main/CONTRIBUTING.md"
  - label: "Flowverse"
    url: "https://github.com/humanfia/flowverse"
task_tags:
  - label: "L1 starter tasks"
    query: "project=humanize&status=available&level=1"
  - label: "L2 independent tasks"
    query: "project=humanize&status=available&level=2"
  - label: "L3 core modules"
    query: "project=humanize&status=available&level=3"
  - label: "AI Flow track"
    query: "project=humanize&tag=ai-flow"
  - label: "Web and remote"
    query: "project=humanize&tag=web-remote"
related_blogs:
  - "humanize-runtime-and-flow-science"
---

## What We Focus On Here

On Humanize, our main focus is **user experience, interactive workflows, and lowering the barrier to entry**:

- Making installation, first runs, and daily troubleshooting straightforward—clearer CLI help and error diagnostics, smoother terminal and Web interactions, and practical docs and examples.
- Polishing day-to-day runtime, sandbox, and daemon behavior with solid test coverage so any developer can start writing flows easily, alongside real-world workload flows published to Flowverse.

You are not limited to UX work. I highlight these areas first because we have active maintainers and reviewers here who can review and move your changes quickly—and if you have ideas around remote connectivity, security, architecture, or new flow patterns, you are very welcome to open a new direction in MFCP yourself.

## Two Settlement Tracks Up Front

Humanize 2 orchestrates coding-agent CLIs like Claude Code and Codex as nodes inside async Python workflows, reusing the CLI logins already on your machine without storing API keys (for the design background, see [Humanize Runtime and Flow Science](../../blogs/humanize-runtime-and-flow-science.en.md)). MFCP 2026 gives you two upstream tracks to choose from:

| Track | Repository | What you deliver | Settlement input |
| --- | --- | --- | --- |
| Runtime and tooling | `humanfia/humanize` | CLI, runtime, Web, docs, and test PRs | PR merged into default branch |
| Workload flows | `humanfia/flowverse` | `flows/<owner>/<flow>/<version>/flow.yaml` manifest PR | Merged manifest PR pinning a commit in your public reproducible flow repo |

## Run Your First Flow in a Throwaway Repo

1. **Start with the short lessons and docs**: watch the [3-part practice course](learning-courses.md) (under 13 minutes total) alongside the official [installation guide](https://humanfia.ai/humanize/user/install) and [first terminal task](https://humanfia.ai/humanize/tutorials/first-task-terminal).
2. **Run `ralph_loop` in a throwaway repo**: set up Python 3.12+, [`uv`](https://docs.astral.sh/uv/), a Rust toolchain (for building `coganchor` later), and at least one logged-in agent CLI.

> [!WARNING]
> One quick warning before you run anything: agents bypass approvals by default and edit files directly. Always run experiments in a throwaway repo or isolated worktree, never in a repository you care about.

`hmz exec` never installs flows automatically, so install `ralph_loop` inside the interactive UI first, then run unattended if you like:

```sh
uv tool install hmz
mkdir hmz-playground && cd hmz-playground
git init && git commit --allow-empty -m "init"
hmz                         # type /flow → Browse Flowverses → official → ralph_loop and install

hmz flows show ralph_loop   # inspect actual role names and exec template
hmz exec -f ralph_loop \
  -a <role>=claude/claude-opus-5:high \
  -p budget.duration=20m,budget.cost=1 \
  "Add a hello-world script and a test for it"
```

Press `ctrl+c` twice to stop, inspect changes with `git diff`, or revert in the Snapshots panel (`refs/hmz/snapshots/<name>`). Next, follow the [first flow tutorial](https://humanfia.ai/humanize/tutorials/first-flow) to write `polish`, using an `AGAIN` loop so the same agent reviews its own edits twice.
3. **Explore the codebase and claim a task**: after cloning `humanfia/humanize`, read `README`, `ARCHITECTURE.md`, and `CONTRIBUTING.md`; inspect `flame_chase` via `hmz flows fork flame_chase` (into `.hmz/flows/`) or `tests/integration/flows/flame_chase/`. Pick an open issue in the [Task Plaza](../../tasks/?project=humanize&status=available), reply in 3–5 sentences, and wait for a maintainer to assign you as the sole Assignee before starting (see [claiming tasks](../../CONTRIBUTING.md#申领任务)). Start with CLI diagnostics, docs, unit tests, or small Web fixes; for large features, new backends, Flow API updates, or any `protocol/` contract change, **open an Issue and agree on the design with maintainers before coding**, or a large PR may be closed outright.

## Local Checks, PRs, and Flowverse Rules

I summarized the key rules from upstream [CONTRIBUTING.md](https://github.com/humanfia/humanize/blob/main/CONTRIBUTING.md) below; always defer to the latest upstream copy if anything changes.

### Setup and Mandatory Local Checks

```sh
uv sync --all-extras
cargo build --manifest-path crates/coganchor/Cargo.toml
uv run pre-commit install
uv run pre-commit run --all-files
uv run pytest
```

- Always use `uv sync --all-extras` (plain `uv sync` skips optional dependencies).
- In a git worktree, build `crates/coganchor` there too or set `HUMANIZE_COGANCHOR` to an already built binary.
- Tests span `tests/unit/`, `tests/integration/`, and `tests/system/`; run area-specific checks when editing `crates/coganchor/`, `desktop/`, `src/hmz/web/`, or `docs/`.

> [!CAUTION]
> **Do not cross this security line**: tests use isolated `XDG_*` and `HOME`. Never copy your local `~/.codex/auth.json` or `~/.claude/.credentials.json` into a test directory or container—token refresh invalidates your local login and the test suite rejects it.

### PR and Flowverse Conventions

- **Branches and Conventional Commits**: name branches `<type>/<short-slug>` and write PR titles and commits as `type(scope): imperative summary` (e.g. `fix(cli): explain missing agent login`); CI gates on `ci-ok` and `title`. After maintainer approval, PRs enter the merge queue and squash-merge, with the title going straight into the changelog.
- **Append new commits for review fixes**: unlike Zephyr, append new commits instead of force-pushing rewritten history so reviewers can see incremental updates cleanly.
- **MFCP DCO**: upstream doesn't require DCO, while MFCP automatic settlement reads **every commit in your PR** and checks each real-name author `Signed-off-by:`. Squash merging doesn't break settlement, and you don't need an extra sign-off line in the PR body.
- **Flowverse manifests**: keep flow code in your own public repo (with reproducible tests and sample outputs) and open only a manifest PR for `flows/<owner>/<flow>/<version>/flow.yaml` in `humanfia/flowverse`. **Published versions are immutable**—ship updates under a new SemVer version.

## AI Ground Rules and Stalled PRs

Even in an agent-workflow project, keep four rules: understand every line yourself, verify real local test runs, never embed prompts trying to steer agents or reviewers, and sign the DCO yourself—don't hand review comments to an agent for boilerplate replies.

Upstream aims for a first reply within a week (PRs waiting on the author for over a month may be closed and reopened anytime). If more than a week passes without a reply, verify `ci-ok`, `title`, and a clean retest on main, then comment on the PR:

```text
Hi @<maintainer>, a gentle ping on this PR. I rebased onto latest main and
re-ran `uv run pre-commit run --all-files` and `uv run pytest`; `ci-ok` and
`title` are green. Could you confirm whether this check belongs in the CLI
layer or the runtime? Thanks!
```

> [!WARNING]
> Never DM maintainers to push for a merge—keep all technical discussion in public PRs and Issues.

## Keep Ablation and Troubleshooting Notes

Because Flow outcomes shift quickly with model pairings and budgets, I recommend jotting down the flow version, each role's harness/model/reasoning setting, task and baseline, budget vs. actual cost, the single changed variable, and the Exomyth trace or commit SHA—and scrubbing credentials and private paths before publishing.
