---
title: "Open-Source Lecture for HUST and WHU: From Contest Drivers to Upstream Maintainership"
summary: "From electronics contest drivers, QEMU mailing lists, and K230 modeling to Zephyr maintainership, examining trust shifts in the AI agent era, personal strategies, balancing localization with upstream engineering, and live Q&A on Humanize and QEMU AI policies."
date: "2026-12-08"
published_at: "2026-12-08"
author: "Zevorn"
tags: ["Open Source", "QEMU", "Zephyr", "MissionHub", "MFCP"]
cover: "assets/open-source-contributor-journey-hust/slide-01.webp"
cover_alt: "Cover slide for the HUST open-source lecture"
slides_path: "slides/open-source-contributor-journey-hust-2026-12-08.pdf"
---

> This post is adapted from my December 8, 2026 open-source lecture for Huazhong University of Science and Technology (HUST) and Wuhan University (WHU), hosted on-site at HUST School of Cyber Science and Engineering and co-organized online with [WHULUG](https://whulug.github.io/whulug-website/).

I am Zevorn (`@zevorn`). Speaking with faculty and students from Huazhong University of Science and Technology (HUST) and Wuhan University (WHU)—hosted on-site at HUST School of Cyber Science and Engineering and co-organized online with [WHULUG](https://whulug.github.io/whulug-website/)—I did not want to read through slides page by page. Instead, I walked candidly through how I went from an open-source beginner to a maintainer across several international projects, and how the arrival of AI agents is changing the rules of the game.

![Cover slide for the HUST open-source lecture](assets/open-source-contributor-journey-hust/slide-01.webp)

My work spans several projects: I started with the **QEMU** system emulator—which many people first meet when running PC games on phones, while systems engineers use it to boot operating systems without physical hardware. Today I spend much of my time in **Zephyr RTOS**, a modern real-time OS targeting both MCUs and SoCs. I also help with infrastructure and community operations in **RustSBI** (incubated in the HUST OpenAtom Open-Source Club), participate in **[Humanize](../humanize-runtime-and-flow-science/)** (`humanfia/humanize`, an Agent Flow runtime maintained by Humanfia and evolved alongside NVIDIA teams), co-organized the **QEMU Open-Source Camp**, and initiated **MissionHub**, an open-source community for mission-critical operating systems.

What sets MissionHub apart from many local communities is our focus on **upstream** development—Linux, QEMU, Zephyr, and Yocto. Chinese developers are hardworking and capable, yet representation in global technical steering committees such as Zephyr's TSC remains sparse. We want to help more developers contribute directly upstream and earn global voices.

![Overview of the speaker's open-source journey](assets/open-source-contributor-journey-hust/slide-02.webp)

Personally, the most rewarding part of open source has been breaking through platform and information barriers. I graduated in Electronic Information Engineering from an ordinary university in Jiangxi. Open source connected me to HUST's club, peers at Tsinghua and Peking University, and projects like Humanize started by a UC Berkeley PhD—opening up frontiers that rarely appear in standard coursework.

## From Soldering Perfboards to Sending My First QEMU Patch

There are many ways to enter open source, and you do not have to start with the deepest kernel code. What matters is taking the first step.

In my junior year, we spent our days soldering perfboards and writing MCU drivers for electronics design contests. One day I felt our lab's existing driver package was clumsy, rewrote a version for my own convenience, and shared it publicly. I barely thought of it as "open source" at the time—I just wanted everyone to stop reinventing the wheel. Gradually, students and industry engineers started using it, forming a small community, and I began posting technical videos on Bilibili.

My first real upstream contribution was to **QEMU**, which relies on traditional mailing lists rather than GitHub pull requests. Dense plain-text threads with strict formatting and patch conventions created an intimidating barrier; I spent one to two weeks just learning how to format and send my first patch properly.

I still remember sending that first email around two or three in the morning, full of excitement—only to wait anxiously for a day or two because the mailing list holds a newcomer's first message for moderation against spam. When a maintainer finally replied and the thread appeared publicly, talking directly with an upstream maintainer felt unforgettable.

At the time I was nervous: students are conditioned to aim for a 100-point exam answer, whereas my patch felt like a 60-point small fix. All I added was an unimplemented-device stub for an unmodeled peripheral on a Xilinx ARM board in QEMU so users would get clearer diagnostics. I even emailed to nudge the reviewer because I was impatient. Yet the maintainer responded with remarkable patience, walking me through commit subject lines, descriptions, tags, design consistency, and test coverage.

Looking back, long-term maintainability matters even more to an open-source project than any single clever design. Healthy communities welcome sincere beginners because patient mentoring turns first-time patch authors into long-term stewards.

## Shifting Perspective, Unwritten Norms, and Human Connection

Once your first patch lands, the real growth comes from **switching perspectives**. Instead of only asking how to make your code run, you start writing patches from the reviewer's chair: how do I keep the design consistent, supply thorough test cases, and structure the commits so a reviewer can understand and merge them quickly?

That habit gradually expands your mindset from fixing one module to maintaining an entire subsystem. Much of this craft lives in unwritten community norms that an AI agent cannot simply hand you—you absorb it through real back-and-forth reviews.

One memorable snag happened right in our club: when we used Feishu Mail to submit QEMU Rust patch series, the mail server stripped the `Thread-ID`, scattering a single patch series into disconnected emails on the mailing list. We resent revisions repeatedly with different prefixes until an upstream core Linux kernel maintainer subscribed to the Linux kernel development mailing list walked through our Git commands with us and helped isolate the mail client as the culprit. Working through issues like that builds real human bonds, not just technical knowledge.

QEMU maintainer Bin Meng once shared a classic old-school story along similar lines: veteran maintainers used to insist on meeting in person to sign GPG keys before trusting someone's maintainer identity and patches.

## How AI Agents Are Splitting Open-Source Communities

![Polarization and adaptation in open source during the AI era](assets/open-source-contributor-journey-hust/slide-10.webp)

In the AI agent era, open-source communities have split sharply between two camps: one sees agents lowering barriers and making open source more accessible, while the other worries agents are pushing communities to become more closed.

The root cause is subtle. Historically, clean patch formatting, proper tags, and careful commit messages served as reliable signals of a contributor's patience and professionalism. Today an agent can produce a syntactically spotless patch from a single sentence, dissolving those trust signals. Maintainers open a polished patch, spend real time reviewing it, and discover it is broken or pointless. Across the Linux kernel, some maintainers have burned out from agent-generated spam and stepped down from subsystems altogether.

At the opposite end, agent-native projects like Humanize or OpenClaw receive thousands or even tens of thousands of PRs in a single day—numbers that used to measure lines of code rather than pull requests.

Yet for foundational systems software, agents can boost productivity without replacing human judgment. Linux kernel `mm` maintainer Kairui Song shared a telling observation: frontier models like Gemini, GPT, and Opus offered limited help when optimizing core kernel subsystems where changing a few lines carries deep architectural consequences, yet those same models proved remarkably effective in adjacent domains outside his core specialty.

### Live Question: If We Codify Our Expertise Into Skills, Do We Replace Ourselves?

Professor Dongliang Mu asked a sharp question here: if we keep distilling our own domain knowledge into agent skills and tools, won't we eventually automate ourselves out of our own specialties?

Using my QEMU peripheral modeling work as an example, reading hundreds of pages of datasheets and modeling register bitfields is largely mechanical labor—once encoded as a skill, models are undeniably faster than humans. However, software maintenance is about architectural trade-offs over time. A model optimizes for the current prompt and context; it will happily break earlier design invariants to satisfy a local goal, and much of a project's historical rationale never fits cleanly into a single conversation.

The right approach is to **treat agents as sharper tools while keeping humans firmly in charge**—whether you direct one agent or many, high-level judgment still rests on deep domain grounding.

### Do Not Just Play "Conductor": Keep Your Engineering Muscles Trained

For code review and learning alike, the simplest rule works best: **never hand the entire contribution workflow off to an agent**. Agents sound extraordinarily confident even when wrong, which breeds complacency. Only by compiling, inspecting, and testing changes yourself do you discover the pitfalls that matter.

At a recent talk at Fudan University, a professor noted that some major companies now prefer hiring seasoned engineers trained before the AI boom because they wield AI tools far more effectively. When students asked whether learning to code still matters, I compared it to going to the gym: most people no longer do heavy physical labor, yet we still exercise to stay healthy. Mental exercise is no different—even as agents take over routine coding, hands-on practice keeps your thinking sharp, which is why practicing algorithms remains popular.

My personal test is simple: **close the agent session, shut your laptop, step up to a whiteboard, and explain the core mechanism clearly from scratch**—or record a video without a script. Only what you can articulate clearly is truly yours.

## From Contributor to Maintainer, Advocacy, and the Cyber Resume

![Progression from contributor to reviewer and maintainer](assets/open-source-contributor-journey-hust/slide-07.webp)

After weathering many review cycles and building a substantial track record in a subsystem, you can aim for **Reviewer** or **Maintainer** status. While many core maintainers are backed by employers—something communities value for continuity—individual enthusiasts still have clear paths. You can earn trust through consistent code reviews, or start a new platform from scratch: our QEMU Open-Source Camp built up **K230** RISC-V hardware modeling and pushed it upstream, earning official maintainership without being vendor employees.

Agents also help reinforce a T-shaped profile: go deep in one specialty where AI multiplies your output, while lowering the barrier to explore adjacent domains. My own Bilibili channel started solely with QEMU tutorials and has since expanded into LLVM, LLMs, and agents.

Open source also needs **advocates**, not just kernel hackers. Zephyr, for instance, has Global Ambassadors—two in China, including HUST alumnus Dr. Wei Ren. Organizing meetups, writing articles, or publishing technical videos lets people contribute beyond code while amplifying the impact of their engineering work.

![Public open-source records and real career outcomes](assets/open-source-contributor-journey-hust/slide-09.webp)

During the session, Professor Mu shared a real story from HUST: **Jin Nan**, who served as a primary maintainer of the HUST open-source mirror and campus Git platform, was contacted directly via email by DeepSeek and recently joined their team in Hangzhou.

Similar stories happen all around us. A student from Hangzhou Dianzi University recorded a short Rust tutorial series for our camp, caught the eye of a ByteDance team, and landed an internship and strong offer. Contributors using personal emails on upstream patches routinely receive direct outreach from recruiters at companies like Huawei and NIO. Personally, I have never had to cold-submit a resume—opportunities have consistently come through public records.

Because every commit, review, and discussion is permanently visible online, your GitHub profile becomes a **cyber resume** far more credible than bullet points on paper.

## Human Presence in the Agent Era and MissionHub's Upstream Focus

Agents amplify everything, including impatience—turning genuine enthusiasm into spam and degrading "maintainer talking to contributor" into "maintainer talking to your agent."

As automated noise grows, more projects are closing casual entry points. Often the first step is no longer grabbing a `good first issue`, but **proving to a subsystem maintainer that you are an accountable human**. After we added QEMU and Zephyr support to [Sashiko](https://github.com/sashiko-dev/sashiko) (`sashiko-dev/sashiko`), an AI review tool for the Linux kernel, I reached out to the author on LinkedIn to discuss his roadmap directly. Building real human connections through chat, community calls, and meetups has become essential.

![MissionHub community and MFCP contributor program](assets/open-source-contributor-journey-hust/slide-12.webp)

For students and engineers who have never contributed upstream, **MissionHub** and **MFCP** offer a direct bridge. Our core team consists of longtime upstream veterans, and even as a local community we stay focused purely on upstream engineering.

We care far less about running a thousand events or boasting huge chat numbers than about cultivating real upstream maintainers. In **Zephyr v4.5.0** alone (over 1,200 contributors), community members grew into ARM subsystem collaborators, interrupt subsystem collaborators, and board maintainers. Having Chinese engineers in those upstream roles lowers friction for domestic silicon and software vendors trying to land support upstream.

Around the OS core, we connect downward to silicon and hardware solution partners (including Renesas, Radxa, and ReedPilot) and upward to middleware and AI tooling, while collaborating with initiatives like RISC-V Prosperity 2036 (Jiachen)—not to build silos, but to give newcomers a real arena where they can practice and safely learn from mistakes.

## Balancing Local Needs and Global Upstream Standards

Professor Mu raised a timely question: with growing calls in China to focus on domestic open-source communities—while international communities hold deeper maturity and some domestic efforts face criticism—how should developers strike a balance?

![Upstream engineering practice across QEMU, Zephyr, and RustSBI](assets/open-source-contributor-journey-hust/slide-05.webp)

Open-source communities reflect their local environments, so differences in style and standards are natural. From an engineering standpoint, however, forking an upstream project for short-term localization carries a brutal long-term tax. Apple's early fork of Clang from LLVM for Swift is a textbook case: as upstream raced ahead, internal divergence created massive merge conflicts whenever they needed upstream features back.

Just the evening before the lecture, I spoke with Zephyr Global Ambassador Dr. Wei Ren about why domestic features like ShangMi (Guomi) or LoongArch face friction upstream: overseas maintainers simply lack the physical hardware to verify them.

Guest speaker Kai Liu added helpful historical context: convergence on x86 and ARM is only a decade-old phenomenon. Earlier eras saw dozens of vendor ISAs in Linux and compilers—Japan's SuperH and Fujitsu's SPARC both thrived commercially in open source. Upstream projects rarely reject an architecture out of prejudice; the real test is whether you are willing to wire hardware into **upstream automated testing** so the whole community can continuously verify it.

I saw this firsthand in a **Zephyr Architecture Meeting** (held at midnight to 1 a.m. Beijing time). Both Renesas and an Indian company submitted competing PRs to add **RH850** MCU support. When Zephyr's TSC arbitrated, politics never entered the room—they neither automatically favored Renesas as the ISA creator nor dismissed the third party. Instead, they weighed engineering fundamentals: adherence to Zephyr conventions, toolchain and C library plans, QEMU emulation support, and credible long-term maintenance commitments.

Upstreaming complex features takes patience and sustained English technical negotiation across subsystems, which clashes with fast-paced domestic delivery cycles. Training engineers to navigate that process with confidence is exactly why we built MissionHub and MFCP.

## Live Q&A

### Humanize Architecture and Workflow Orchestration

**Question (Dongliang Mu)**: What exactly is `Humanize`—is it an AI agent itself?

**Zevorn**: It is a workflow orchestrator. Its core thesis is not to rebuild harnesses, since model vendors co-train their own harnesses for best performance. Instead, Humanize invokes headless CLI harnesses (such as Claude Code or Codex) via APIs or Bash and orchestrates multiple models together in Python.

**Question**: So it sits closer to the application and business layer?

**Zevorn**: Yes, it targets large-scale business and engineering workflows—running thousands of agents across hundreds of servers. Humanize 1 was originally created by Sihao Liu (a UC Berkeley PhD, now a Research Scientist at NVIDIA) and documented in [Humanize: Judgement Engineering for Agentic Coding](https://arxiv.org/abs/2610.08900). Humanize 2 is being evolved by Humanfia and NVIDIA teams into a unified Agent Flow runtime powering workloads such as operator optimization (see [Humanize: Toward an Efficient, Scalable Agent Flow Runtime and Flow Science](../humanize-runtime-and-flow-science/) for the full technical deep dive).

**Follow-up discussion**: You write deterministic control flow (`if / else / loop`) in Python and plug existing agents into structured steps—such as **RLCR (Ralph Loop with Codex Review)** (enforcing Codex review gates) or **Flame-Chase** (inspired by the *Flame-Chase Journey* in *Honkai: Star Rail*, alternating models across iterations). Compared with letting an agent interpret natural-language skills directly, code-driven workflows prevent prompt drift over long-horizon tasks while providing built-in Git worktrees, sandboxing, dollar budget caps (automatically halting at e.g. $100), and execution profiling—making it well suited for operator optimization and structured security workflows.

### Upstream AI Code Policies and Closed-Door Meetings

**Question (Dongliang Mu)**: How accepting are communities like QEMU of AI-generated code today?

**Zevorn**: QEMU has only two to three hundred active upstream maintainers despite massive downstream adoption. Initially they were cautious over copyright risks; when they loosened restrictions slightly, spam patches quickly overwhelmed reviewers. Today the opening is very narrow—limited to documentation and tests, with the policy proposal still being finalized.

**Question**: Since it is hard to tell from code alone whether AI wrote it, how do maintainers evaluate submissions?

**Zevorn**: They look at a contributor's track record over time and the open-source reputation of the organization behind them (much like having a `kernel.org` or `linux.dev` identity). For newcomers, the best path is to build trust first with active local upstream maintainers and work alongside them.

**Question**: Many communities hold closed-door meetings (like Linux's LSFMM). With AI spam rising, will communities become even more closed?

**Zevorn**: To some degree, yes—though every community still needs fresh blood, so the formats will evolve. You have to participate to stay close to firsthand decisions. In QEMU RISC-V, for instance, ad-hoc calls regularly invite key figures—such as RISC-V International representatives and core upstream maintainers or collaborators—into direct discussion. People like that are rarely reachable through ordinary channels, yet these quiet closed-door calls or in-person discussions often shape where critical open-source projects and subsystems head next.

![Closing slide and MissionHub community links](assets/open-source-contributor-journey-hust/slide-16.webp)

## Resources

- Original slides: [The Growth Path of an Open-Source Contributor (PDF)](https://github.com/missionhub-oss/mfcp/blob/main/slides/open-source-contributor-journey-hust-2026-12-08.pdf)
- Related deep dive: [Humanize: Toward an Efficient, Scalable Agent Flow Runtime and Flow Science](../humanize-runtime-and-flow-science/)
- Related paper: [Humanize: Judgement Engineering for Agentic Coding](https://arxiv.org/abs/2610.08900)
- Related repositories: [humanfia/humanize](https://github.com/humanfia/humanize) · [sashiko-dev/sashiko](https://github.com/sashiko-dev/sashiko)
- Online co-organizer: Wuhan University [WHULUG](https://whulug.github.io/whulug-website/)
- MissionHub Open-Source Community: [https://missionhub-oss.github.io/website/](https://missionhub-oss.github.io/website/)
- MFCP Contributor Program: [https://missionhub-oss.github.io/mfcp/](https://missionhub-oss.github.io/mfcp/)
- MissionHub Community Meetings: [https://missionhub-oss.github.io/website/meetings/](https://missionhub-oss.github.io/website/meetings/)
