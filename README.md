<div align="center">

<p><sub>PROCESS MISSION · OPEN SOURCE</sub></p>
<h1>Mission Forge Contributor Program（MFCP）</h1>
<p>
  <strong>Learn · Build · Contribute · Grow</strong><br>
  Develop engineering skills through real open-source contributions.
</p>

<p>
  <a href="projects/zephyr/README.md"><img src="https://img.shields.io/badge/Zephyr-7A51C2?style=flat-square" alt="Explore Zephyr"></a>
  <a href="projects/linux/README.md"><img src="https://img.shields.io/badge/Linux-315879?style=flat-square&amp;logo=linux&amp;logoColor=white" alt="Explore Linux"></a>
  <a href="projects/yocto/README.md"><img src="https://img.shields.io/badge/Yocto-168681?style=flat-square" alt="Explore Yocto"></a>
  <a href="projects/humanize/README.md"><img src="https://img.shields.io/badge/Humanize-4D7C0F?style=flat-square" alt="Explore Humanize"></a>
  <a href="projects/qemu/README.md"><img src="https://img.shields.io/badge/QEMU-FF6600?style=flat-square" alt="Explore QEMU"></a>
  <a href="programs/2026/README.md"><img src="https://img.shields.io/badge/Program-2026-d29922?style=flat-square" alt="Program 2026"></a>
</p>

<p><strong>English</strong> · <a href="README.zh-CN.md">简体中文</a></p>
<p>
  <a href="https://missionhub-oss.github.io/mfcp/">Website</a> ·
  <a href="docs/program.md">Get started</a> ·
  <a href="projects/README.md">Explore projects</a> ·
  <a href="programs/2026/README.md">Program 2026</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

</div>

---

MFCP is a contributor development program initiated by the **MissionHub community**.
It brings together open-source learning, mentorship, practical project work,
and contribution assessments to help participants build engineering experience.

This repository hosts participation guidelines, project resources, program
records, and contribution tracking. Code contributions go to the corresponding
upstream projects. Supporting guides are currently available in Chinese.

## Getting started: your first PR

> [!IMPORTANT]
> **Every commit must include your DCO sign-off**, confirming your right to
> contribute the work. Use your real full name in English; for a Chinese
> name, use the full Pinyin spelling of your real name.

Fork this repository, follow the [registration guide](participants/README.md)
to add your identity file, and open a PR against `main`.

## Explore the projects

Choose a project and build experience through practical contributions.

<table width="100%">
  <tr>
    <td width="50%" valign="middle">
      <h3><a href="projects/zephyr/README.md">Zephyr</a></h3>
      <p><strong>Build for the real-time world.</strong></p>
      <p>Explore board support, drivers, and samples. Validate behavior on embedded platforms and improve tests and documentation.</p>
      <p><a href="projects/zephyr/README.md">Explore Zephyr →</a></p>
    </td>
    <td width="50%" align="center" valign="middle">
      <a href="projects/zephyr/README.md"><img src="images/zephyr.png" width="100%" alt="Zephyr: a development board inspired by the community's nRF52840 DK photograph"></a>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="middle">
      <a href="projects/linux/README.md"><img src="images/linux.png" width="100%" alt="Illustration of a penguin beside a processor and circuit traces"></a>
    </td>
    <td width="50%" valign="middle">
      <h3><a href="projects/linux/README.md">Linux</a></h3>
      <p><strong>Build experience with kernels and distributions.</strong></p>
      <p>Investigate kernel issues, work on drivers, and contribute tests and documentation. Maintain openRuyi packages and validate RISC-V systems within the Linux track.</p>
      <p><a href="projects/linux/README.md">Explore Linux →</a></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="middle">
      <h3><a href="projects/yocto/README.md">Yocto Project</a></h3>
      <p><strong>Build an embedded Linux system.</strong></p>
      <p>Work with recipes and layers, assemble images, and validate builds for a target platform.</p>
      <p><a href="projects/yocto/README.md">Explore Yocto Project →</a></p>
    </td>
    <td width="50%" align="center" valign="middle">
      <a href="projects/yocto/README.md"><img src="images/yocto.png" width="100%" alt="Yocto Project: an embedded computer and mountains inspired by the official website"></a>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="middle">
      <a href="projects/humanize/README.md"><img src="images/humanize.png" width="100%" alt="Humanize: a terminal with coding, review and verification panels"></a>
    </td>
    <td width="50%" valign="middle">
      <h3><a href="projects/humanize/README.md">Humanize</a></h3>
      <p><strong>Build reliable coding-agent workflows.</strong></p>
      <p>Contribute to agent workflows, CLI and desktop tools. Improve agent integrations, tests and documentation, and validate changes through upstream review.</p>
      <p><a href="projects/humanize/README.md">Explore Humanize →</a></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="middle">
      <h3><a href="projects/qemu/README.md">QEMU</a></h3>
      <p><strong>Develop and validate virtual hardware.</strong></p>
      <p>Work on board and SoC models, peripherals, boot flows and qtest. Contribute to processmission/qemu and participate in upstream patch review through qemu-devel.</p>
      <p><a href="projects/qemu/README.md">Explore QEMU →</a></p>
    </td>
    <td width="50%" align="center" valign="middle">
      <a href="projects/qemu/README.md"><img src="images/qemu.png" width="100%" alt="QEMU: an illustrated computer displaying a virtual development board with processor and peripheral components"></a>
    </td>
  </tr>
</table>

## Start contributing

1. **Register through a PR.** Fork this repository, add your GitHub identity
   file under [`participants/`](participants/README.md), and submit a registration
   PR. Participation starts after maintainer review and merge.
2. **Choose a project.** Read the [participation guidelines](docs/program.md),
   explore the project guides and review the
   [Program 2026](programs/2026/README.md).
3. **Claim a task.** Find an open Issue with native type `Task`, then filter
   by project and difficulty.
   Comment with your experience, availability and development environment.
   After mentor confirmation, a maintainer assigns the Issue to you and records
   the agreed scope and goals. See the [claiming guide](CONTRIBUTING.md#申领任务).
4. **Build and share evidence.** Complete the work, record actual validation
   results, and link upstream submissions for review and assessment.

Unregistered accounts' issues receive a registration reply from MFCP Bot and are
automatically closed, and their issue comments are automatically deleted. PR
discussions remain open. Processing occurs after submission, so content may
briefly be visible. Registration is a participation prerequisite; contributor
levels are assessed through task outcomes.

**2026 status:** Recruitment has yet to be announced. Dates, mentors, available
tasks, and incentives will be published in the [annual program](programs/2026/README.md).

## Grow through practice

| Area | What you will find |
| --- | --- |
| [Contributor levels](docs/levels.md) | L0–L4 capability descriptions and evidence for progression |
| [Assessments](docs/assessment.md) | Criteria for engineering quality, validation, collaboration, and impact |
| [Mentorship](docs/mentorship.md) | Mentor and participant responsibilities, communication, and coordination |
| [Stipends and rewards](docs/stipends.md) | Requirements for announcing incentives and payment conditions |

## Find your way around

| Directory | Contents |
| --- | --- |
| [`docs/`](docs/program.md) | Participation, levels, assessments, incentives, and mentorship |
| [`projects/`](projects/README.md) | Long-term learning resources and practical guidance for each project |
| [`programs/`](programs/README.md) | Annual program announcements, assessments, and contribution records |

The repository organization draws on [CNCF Mentoring](https://github.com/cncf/mentoring),
keeping program guidance and historical records together in one repository.

## Join the community groups

<div align="center">

<p>Scan with Feishu or click a link below to join the community groups, ask questions, and share your progress.</p>

<table>
  <tr>
    <td align="center" width="50%">
      <a href="https://applink.feishu.cn/client/chat/chatter/add_by_link?link_token=d5cqd95c-407b-4c87-8bb0-fd7293fa0193">
        <img src="images/missionhub-feishu-group.png" width="220" alt="QR code for joining the MissionHub Community Feishu Main Group">
      </a><br>
      <strong><a href="https://applink.feishu.cn/client/chat/chatter/add_by_link?link_token=d5cqd95c-407b-4c87-8bb0-fd7293fa0193">MissionHub Community Feishu Group ↗</a></strong><br>
      <sub>MissionHub open-source community discussions</sub>
    </td>
    <td align="center" width="50%">
      <a href="https://applink.feishu.cn/client/chat/chatter/add_by_link?link_token=527me045-a711-4288-adf2-c3d677f04e4f">
        <img src="images/mfcp-feishu-group.png" width="220" alt="QR code for joining the MFCP Feishu Main Group">
      </a><br>
      <strong><a href="https://applink.feishu.cn/client/chat/chatter/add_by_link?link_token=527me045-a711-4288-adf2-c3d677f04e4f">MFCP Feishu Main Group ↗</a></strong><br>
      <sub>MFCP tasks, mentorship, and contributor Q&amp;A</sub>
    </td>
  </tr>
</table>

<p>
  <strong>Regional QQ Groups</strong><br>
  <a href="https://qm.qq.com/cgi-bin/qm/qr?k=DpS5erdc25CDHmeMSxemwEwOamfLgsrz&jump_from=webapi&authKey=arTIey5FWXOjObYDrJ8FkuXv52/ayr9y1vBY9cgYJDSACAUcsMVzrU2rVgBEz0X8">Central China (华中群) ↗</a> ·
  <a href="https://qm.qq.com/cgi-bin/qm/qr?k=p383JbGseaJN-qWQGw4dKzHKdX5qCqI0&jump_from=webapi&authKey=NeNfolNH6fvygzs5mfVKJO/a0HYEXeFpgHVaaf8QXzhfIfEnRNvSEk+EeZdsCcvk">South China (华南群) ↗</a> ·
  <a href="https://qm.qq.com/cgi-bin/qm/qr?k=mg_2JkSrmyY6ln25R0dKMd-_ajJeOsoQ&jump_from=webapi&authKey=wqyDrb7cP/vRTHkRsJuTyilaxbNNqZU6O71IJaFs8H4dpgr6nJj9vsHyTNV6hGmW">North China (华北群) ↗</a>
</p>

<p>
  <strong>Discord Community</strong><br>
  <a href="https://discord.gg/xVs3eKXfKc">Join MissionHub Discord ↗</a>
</p>

<details>
  <summary>Explore resources in the groups</summary>
  <p>
    Past community discussions<br>
    Meeting and event recordings<br>
    Presentation slides and learning materials
  </p>
</details>

</div>
