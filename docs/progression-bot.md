<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission -->
<!-- SPDX-License-Identifier: MIT -->

# Contributor progression bot

`mfcp-bot` verifies GitHub evidence and records contributor progress.
The repository ID is `1428030862`. Repository variables `MFCP_APP_ID` and
`MFCP_APP_SLUG` identify the App; `MFCP_BOT_ID` identifies its numeric bot user
ID. `MFCP_APP_PRIVATE_KEY` is an Actions secret.
The App needs Contents, Issues and Pull requests write permissions and Checks
read permission, plus organization Members read permission. Install it on this
repository and approve the organization's permission update.

## Mentor authorization

L3 and L4 contributors can assign tasks. On tasks they created, they can
appoint themselves or an active member of
[missionhub-oss/mentors](https://github.com/orgs/missionhub-oss/teams/mentors).
Self-appointed creators can mentor their own tasks without a governance
signature entry. For Team permissions the bot verifies organization ID
`345787850`, Team ID `20231868`, GitHub user ID and active membership.

Team membership authorizes task mentor configuration. Only the task's
configured mentors can settle it. Assignment and independent review rules still
apply; annual maintainer, interviewer and reviewer roles remain additional
requirements for their respective operations. L0 → L1 uses merged registration
evidence and does not require Team membership.

The `mentors` entries in annual `governance.json` record GitHub identities and
authorized DCO signature strings using each mentor's real full name in English
and personally confirmed sign-off email for the mentor section and optional
patch signatures. For a Chinese
name, use the full Pinyin spelling of the mentor's real name. Normally capitalize
the first letter of each name part; an uppercase family name is also acceptable.
They do not grant
Mentor eligibility. Team mentors need registered DCO metadata.
A Team member can validate their assigned task and endorse
another contributor under the task and annual authorization rules.

## Registration

A merged registration PR from the contributor's fork triggers L0 → L1.
No mentor is required. The bot checks the PR author, original identity file,
fork origin and merge, then records the evidence in the contributor JSON.
The notification workflow congratulates and mentions that author in the
registration PR after the updated record is published.
A merged PR that only renames the contributor's own identity file, such as
after a username change, keeps the existing record and needs no progression
update.

Existing two-field registrations remain valid. Scheduled reconciliation checks
previously merged registration PRs. A contributor whose file was added directly
can submit a registration PR from their fork that expands their own record to
the complete, empty L0 schema. Historical achievements must be supported by
actual merged PRs.

## Task review reminders

On a registered participant's new comment, the bot checks the open Task's
mentor configuration and mentions all verified mentors in one reply.
Further comments update that reply with the latest link. A regular reply,
a mentor action command (such as `assigne` or `settle`), an assignee or
label update by any assigned mentor (except adding `status/needs-review`
itself), or closing the issue resolves the reminder and removes
`status/needs-review`. Bot comments, `configure mentor` commands,
participant commands, and title/body edits are ignored.
Review reminders do not award XP or change assignees.

## Task commands

Use GitHub Assignees to assign a task to one or more registered contributors.
Set the native GitHub Issue Type to `Task`, apply one difficulty label from
`difficulty/level0` through `difficulty/level4`, and one four-digit year label,
such as `2026`. The year must have published rules.
These native fields determine the participants, difficulty and annual rules.
For new tasks the selected year must be the current Beijing calendar year or
a future year at the command timestamp. Published rules and labels must exist.
The preparation tool only offers current or future years and checks the current
date again when preparing a draft. Recorded tasks retain their original year
across calendar boundaries; replay uses each command's original timestamp.

A Mentor Team member without repository assignment permission can post
`@mfcp-bot configure assignee @username`. To add several people, list
their usernames on the same line or post a separate command for each. The bot verifies registration
and participation as the issue author or a commenter, adds the native Assignee,
then confirms the identity returned by GitHub. This operation does not require
the annual maintainer role. It applies to open task issues, preserves existing
owners and recorded contributions, and uses assignment events to avoid
replaying an old command after a later assignment change for the same person.

Post a new plain-text comment starting with a command on its first line.
For example, `@mfcp-bot mentor @zevorn` adds that mentor.
You can also use a numeric GitHub ID with `@mfcp-bot mentor 62325246`.
Mentor configuration requires a task issue and a registered active Mentor Team
member with one mentor entry in the command year's
`programs/<year>/governance.json`. The bot matches `mentors[].github_id` to the
verified GitHub ID and reads `signoffs` from the current default-branch commit.
Each entry contains `Mentor Real Full Name <email>`, confirmed by that mentor;
the bot displays every registered entry
with a `Signed-off-by:` prefix in a copyable code block. Missing or duplicate
mentor entries, empty signature lists and multiline signatures stop configuration
with an explanatory error.
Assignee, difficulty and year may be set later. The bot updates the existing
`### 导师` (or legacy `### Mentor` and `### Mentor / 导师`) issue field with the mentor account and DCO, preserving
guidance and the rest of the body. The configuration command link is stored in a hidden HTML comment
for authorization checks. It replaces the `待定` or `TBD` placeholder. 👍 confirms the update. Keep the
immutable command as authorization evidence. Multiple mentors can be added
through separate commands. Numeric GitHub IDs identify unique mentors, so
repeated commands preserve the original evidence and other mentors while
refreshing registered details. An identical body skips the issue update.
A stored command link keeps the repository name it was written under. After a
repository rename, `npm run relink:mentors -- --write` rewrites those hidden
links to the current repository; a run without `--write` reports the affected
issues without changing them.
Settlement verifies every displayed mentor against their command. Mentors and the
person issuing the settlement command must be independent of all assignees.

Reprocessing the original configuration command, including scheduled
reconciliation, fills in or refreshes its DCO from the registered metadata.
Existing account-only mentor sections remain valid authorization evidence.
Sections that display DCO must match the registered signatures during
settlement. Publishing uses the same verified signatures as the proposal
and preserves edits to other issue fields made while validation runs.

| Command after `@mfcp-bot` | Authorization |
| --- | --- |
| `assigne @username ...` (also `assign`, `assignee`, `configure assignee`) | L3/L4 contributor or active Mentor Team member. Each assignee must be registered and participating in this issue |
| `mentor @username` | Active Mentor Team member or L3/L4 task creator appointing themselves or an active mentor |
| `settle [upstream-pr-url ...]` | Previously configured mentor for this task, independent of all assignees |
| `endorse @candidate L3` or `endorse @candidate L4` | Independent Mentor Team member |
| `interview @candidate L3 evidence-url` | Independent annual interviewer and Mentor Team member |
| `recommend @candidate L4 evidence-url ...` | Independent L3/L4 contributor and Mentor Team member |
| `promote @candidate L3 mentor comment-url interview comment-url` | Independent annual maintainer and Mentor Team member |
| `promote @candidate L4 mentor comment-url recommend comment-url comment-url ...` | Independent annual maintainer and Mentor Team member |

The endorsement, interview, recommendation and promotion commands require a
public explanation of at least ten characters below the command line. They
record a passing assessment; use ordinary comments to discuss incomplete
assessments. Promotion links identify the corresponding immutable comments in
this repository. Edited command comments are rejected. Quoted or fenced
examples do not execute. Links use HTTPS and may include comment anchors.

See [完整命令示例](bot-command-examples.md) for copyable comment templates,
native task assignment, settlement and L3/L4 review examples.

The bot adds 👀 to the original command while processing or awaiting conditions.
Completed operations replace it with 👍. Failures remove the processing reaction
and receive a reply mentioning the command author and linking the original
comment. Pending conditions and review PRs also receive explanatory replies.
Only the bot's own reactions are changed. Assessment
commands validate the candidate, author and annual role before acknowledging
the evidence. Each command has at most one App-authored reply; retries update that
reply, and recorded success is retained. Reply delivery failures are retried
during reconciliation without awarding duplicate experience. Task-completion
and promotion congratulations remain separate notifications to the contributor.

Moderation identifies trusted feedback by App ID, or by the configured numeric
bot user ID when GitHub omits App metadata. An explicitly different App ID is
rejected. Other bots remain subject to registration checks.

The task mentor posts `@mfcp-bot settle` to award experience directly.
Without URLs the bot skips upstream PR and DCO checks. When given URLs,
it verifies each PR against the project rules. After publication, the
bot closes the issue as Completed. A task already closed as Completed can
use the same command. A close event can retry an existing authorized settlement
command; PR evidence must be supplied through `settle`.
By default each supplied PR and patch commit must be authored by an assignee
and each commit must include its author's DCO sign-off.
Mentor patch sign-offs are optional for settlement. All signers use their own real full
names in English. For a Chinese name, use the full Pinyin spelling of the real
name. Normally capitalize the first letter of each name part; an uppercase
family name is also acceptable. The author's sign-off name and email
must match the commit author.
Settlement requires a configured, independent, active mentor whose authorization
predates the settlement command. The bot records the mentor who issued it.
Each assignee receives the full task XP and one completed task. The bot publishes
all records in one commit. Only the PR author gains a PR in their personal count.
A PR can support one active task settlement. The active 2026.v8 rules accept GitHub PRs from the repositories listed in the
[annual project rules](../programs/2026/progression.md#实践项目与上游仓库), including
`humanfia/humanize`, `humanfia/flowverse`, `openRuyi-Project/openRuyi`, `openRuyi-Project/homepage`,
`sashiko-dev/sashiko` and `processmission/qemu`. Humanize tasks use `project/humanize`;
openRuyi and Sashiko tasks use `project/linux`; QEMU tasks use `project/qemu`.
QEMU PRs target the downstream repository's default branch, currently `devel`.
Upstream QEMU patch reviews use `qemu-devel@nongnu.org`; public mailing-list
threads and merged commits serve as task evidence. Automatic settlement accepts
GitHub PR URLs from the annual repository list. Task
settlement verifies the repository against the immutable rule version recorded
in the task contract, along with author DCO evidence and mentor authorization.

First settlement records the native assignees, mentor command proofs,
difficulty and the rule version effective at the command timestamp. The
`mentors` array stores each unique mentor ID and authorization proof. Existing
records without that array use their original `mentor_id` and `configuration`.
Existing contracts retain their original policy, authorizations and stage history.
Settlement revalidates all recorded authorizations and current Team membership.
Settlement requires these issue fields to remain consistent with
the recorded task. Label or Assignee edits do not rewrite contribution history.
Correct accidental changes before continuing; use a separate issue for a new
independent assignment or delivery scope.

Reopening a credited task creates one reversal PR covering all credited participants. Experience is deducted only
when the PR merges. A new settlement command after the reversal merge is
required before another settlement. Commands older than a reopen event cannot
settle or automatically close the reopened task. Pending reversals block settlement.
If automatic closure fails after publication, reconciliation retries closure
against the recorded settlement without awarding points again.
L3/L4 promotions and all changes for
contributors already at L3/L4 use reviewed PRs. Reviews must approve the
current PR revision, come from authorized people, and be independent of the
participant. The bot enables auto-merge after these conditions pass.

Maintainers may record a recognition without a command: a maintainer-authored
participant PR appends `recognitions` and promotions, and every new proof points
at a public maintainer comment stating the recognition decision. The integrity
check verifies the comment author, timestamp and digest, and rejects any change
to settlements, adjustments or the last event. Recognised points count towards
experience, and later settlements preserve the recognition records.

## Stale tasks

A task that has had no Assignee for more than thirty days after it was
created is closed as not planned, with one comment naming its creation date
and age. The check runs once a day. A task with an Assignee stays open, and a
closed task can be reopened by commenting on it.

## Workflow and branch controls

- `Refresh open PR checks`: serializes validation of open pull requests
  targeting `main` (`JSON format and fields`, `validate`,
  `Progression integrity` and `check`) using trusted default-branch code on
  human PR comments, after pushes to `main`, on manual dispatch, and on a
  five-minute schedule, exiting early without installing dependencies when no
  PR is open. It avoids `pull_request` trigger workflows on fork PRs so
  unapproved or cancelled `check_suite` entries do not block merge gates.
- `Automatic progression checks`: validates each candidate once before main
  can advance. The three required check names report the result of that shared
  verification under GitHub Actions, including its failure or cancellation.
  A candidate whose base advanced while its checks were running is rebuilt on
  the new main; unrelated check failures still stop the run.
- `Contributor progression`: serializes writes on task comments, task closure
  or reopening, human pushes to `participants/*.json` or `programs/*/rules/*.json`,
  and an hourly reconciliation sweep. When a new rule version makes existing L1
  contributors eligible without a pending reversal, the bot publishes automatic
  `policy` progression records and cleans up their temporary branches after merge.
- `Membership`: replies with registration instructions before closing
  unregistered issues, removes unregistered comments, skips trusted application
  bot comments, and fast-checks registered human accounts against
  `participants/*.json` before installing dependencies.
- `Inspect task progress`: checks the cached patrol receipt daily and inspects
  Task issues every seven days. Claimed tasks receive a weekly progress/blocker
  check-in. Missing more than two consecutive weekly check-ins without a
  responsible contributor's issue comment or verifiable activity on their linked
  upstream PR (or thirty days of inactivity) releases that contributor's
  assignment. Unclaimed tasks close as Not planned after thirty days from
  creation, the latest release, or reopening.
  A release starts a fresh thirty-day claiming period. Bot comments and issue
  body edits do not count as contributor progress. PR commits, the author's
  PR comments and human reviews count; inaccessible evidence prevents release.
  Bot-confirmed pending settlements defer assignment release. Mutations
  recheck the task state and assignment. Manual workflow dispatch
  forces an inspection. `MFCP_TASK_PATROL_STATE` stores the validated receipt;
  successful write runs advance it, while dry runs and failed inspections do
  not. Comment markers prevent duplicate reminders after a cache miss.
- `Contributor notifications`: serializes congratulations after record updates
  and completed Task issue closure, and retries every six hours. Participant records come from the
  checked-out default-branch commit, read through Git without per-file API
  requests. The run reports that commit; later changes are processed by a
  subsequent run. Task completion is announced before a
  related L2 promotion, with separate notification keys preventing duplicates.
  Rule-reevaluation L1 → L2 promotions post to the contributor's latest
  completed task issue (or registration PR when no settled task exists).
- `MFCP website`: validates records, tests, builds and deploys the bilingual
  GitHub Pages website after every push to `main`, including published level
  and contribution updates, and refreshes every six hours or on Task issue
  changes without re-running unit tests. See [website behavior](website.md).

PR checks run through `Refresh open PR checks` on default-branch events instead
of `pull_request_target`, including for first-time contributors. Validation code
and npm dependencies come from the default branch.
The repository check reads selected regular files from the proposed merge
through the GitHub API, validates contributor
JSON and rules, checks JavaScript syntax without running submitted scripts,
and builds the directory with trusted code. Mentor-dependent validators receive
a separate read-only membership token minted by a trusted composite action.
The App private key is passed only to that action; it is never passed to PR
files or validation scripts. Runtime changes execute after reviewed merge to main.
The public-repository approval setting still applies to any future workflow
that uses `pull_request` to execute contributor-supplied code.

On human PR comments, after main changes, on manual dispatch, and on a
five-minute schedule, `Refresh open PR checks` reads
open PR update times and their current checks (exiting early when no PR targets
`main`). It reuses confirmed successful
checks when the update time, head, base, title, author and trusted validator
revision match. Missing, failed, replaced or pending checks remain eligible for
validation. Maintainer permissions and applicable review approvals are checked
again before reuse; bot-authored progression proposals receive full evidence
verification. Required results are published on the actual head commit. This trusted
workflow has Checks write permission to report results; it executes no PR code
and receives no App private key. Existing PRs also receive current validation
without contributors reopening or updating them. Review approvals are read by
these default-branch scheduled workflows. GitHub may delay scheduled runs.

## Incremental processing

The notification, PR refresh and progression workflows each restore a separate
processing state through GitHub Actions Cache. Serialized runs save confirmed
progress even when a later operation fails. A cache miss reads the authoritative
GitHub records to establish the state again.

Notification receipts use the existing stable achievement key and the confirmed
bot comment URL. Already delivered achievements skip comment queries, and a run
with no pending notices exits before creating an App token. Unsent notices remain
eligible on the next run. Task completion still precedes its related promotion.

Progression reconciliation queries repository issues and PRs updated since its
saved start time, with a one-minute overlap. Completed registration PRs come from
the committed contributor records. Immutable command comments with a confirmed
bot success reaction establish receipts on the first scan. Sources waiting on
review, checks or API limits are stored separately and retried even when their
update time falls outside the window. A command validation failure is recorded
as final after the bot explains it; the author posts a new command after
correcting the issue. Other failed sources remain retryable. Changes to trusted
scripts or program rules reset the scan and command receipts. `--full-scan`
requests a complete scan. Every new write still validates the current source
evidence and authorization.

GitHub data addressed by a complete commit SHA is reused within a process.
Mutable issue state, references, permissions and membership lookups remain live.
When GitHub reports an API rate limit, processing stops and retains unfinished
sources for a subsequent run.

Run summaries include `api.total` and HTTP method counts for REST calls made by
the repository client. PR refresh totals also include the proposed-input child
process under `api.child_requests`. App token creation, Git transport and Actions
cache storage requests are outside these application REST counters.

Main requires `JSON format and fields`, `validate` and `Progression integrity`
from GitHub Actions. PR authors do not need to update their branch after every
main change; trusted repository checks read the current proposed merge.
Automatic progression candidates still verify their parent against current
main immediately before publishing. A separate PR ruleset lets only
the progression App bypass the PR requirement. The App cannot bypass required
checks, force-push protection or deletion protection. App permissions are at
repository scope; trusted candidate validation restricts automatic changes to
the verified set of contributor records and positive L0–L2 updates. If any
assignee requires review, the entire settlement goes through one review PR.

Enable repository auto-merge for reviewed proposals and GitHub Pages with
GitHub Actions as its build source. Keep the `github-pages` environment limited
to the protected default branch. Populate annual maintainer, interviewer and
reviewer roles with real authorized people for their respective operations.
Record mentor DCO signature metadata before settlement. Mentor eligibility
comes from the Team; registration promotion uses merged PR evidence.

For read-only reconciliation, run `node scripts/progression.mjs --reconcile`
with `GITHUB_TOKEN` and `MFCP_APP_SLUG`. To process queued events, manually run
`Contributor progression` in Actions. To retry notifications, run
`Contributor notifications`. Published JSON is the source of truth; failed
notifications never roll back earned experience or create another promotion.

## Temporary branches

After a successful progression run, the bot deletes its completed temporary
branches. Automatic branches must have their head commit contained in main.
Reviewed branches may also be deleted after the matching PR has merged with
the same head commit, including squash merges. Cleanup requires bot authorship
and committer identity, a recognized `progress/auto/` or `progress/review/`
name, no open PR using the branch, and an unchanged head before deletion.
Protected branches and unfinished work are retained. Scheduled reconciliation
retries cleanup after interruptions. `node scripts/progression.mjs --cleanup`
previews eligible branches without deleting them.
