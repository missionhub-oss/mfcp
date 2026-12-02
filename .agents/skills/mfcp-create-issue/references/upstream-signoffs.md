<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission -->
<!-- SPDX-License-Identifier: MIT -->

# 上游协作者标签与 DCO

创建或更新任务验收条款时，重新阅读实际交付仓库的贡献指南，核对维护者的
具体要求。以下资料在 2026-12-02 核对；发布时以目标仓库当前规则为准。

| 实际交付项目 | 规则与来源 |
| --- | --- |
| Linux 内核 | [submitting-patches](https://docs.kernel.org/process/submitting-patches.html#when-to-use-acked-by-cc-and-co-developed-by) 要求每个 `Co-developed-by` 紧跟同一共同作者的 `Signed-off-by`，本轮提交者的签署放在最后。保留真实的创作和传递顺序，维护者后续按传递路径追加签署。 |
| QEMU | [Code provenance](https://www.qemu.org/docs/master/devel/code-provenance.html#multiple-authorship) 要求实际共同创作者分别签署 DCO，多条签署按创作先后排序，并保留维护者的传递签署。未另定 `Co-developed-by` 格式时，MFCP 使用 Linux 配对约定，同时遵守 QEMU 的签署顺序。一般建议和微小评审片段按上游的 `Suggested-by` 等规则记录。 |
| Zephyr | [DCO Sign-Off](https://docs.zephyrproject.org/latest/contribute/guidelines.html#dco-sign-off) 要求作者法定真实姓名、真实邮箱与 commit Author 匹配，禁止匿名化 noreply 邮箱；修改他人提交时保留原签署。指南未另定共同作者标签时使用 Linux 配对约定。 |
| Sashiko | [CONTRIBUTING](https://github.com/sashiko-dev/sashiko/blob/main/CONTRIBUTING.md#developer-certificate-of-origin-dco--commit-hygiene) 要求每个提交有 DCO，并明确列出人类 `Co-authored-by` 标签；使用该标签记录共同作者，配合其本人确认的 DCO。遵守每行 72 字符、纯文本和允许的 trailer 要求。 |
| Humanize | [CONTRIBUTING](https://github.com/humanfia/humanize/blob/main/CONTRIBUTING.md#title-and-commits) 明确不要求 sign-off 或 CLA。按 Conventional Commits 和 PR 规则交付，不能把 DCO 写成上游强制条件。MFCP 自动结算另按年度规则检查参与者作者 DCO，应单独说明这一平台要求。实际共同创作且上游接受 Linux 标签时使用配对示例，维护者另有格式要求时优先适用。 |
| flowverse | [CONTRIBUTING](https://github.com/humanfia/flowverse/blob/main/CONTRIBUTING.md) 规范清单提交、Conventional Commits、检查及 squash 合并。独立 flow 仓库和 Humanize 文档分别遵守各自仓库规则；不要推断整个 Humanfia 组织统一要求 DCO。 |
| openRuyi | [贡献者职责](https://github.com/openRuyi-Project/openRuyi/blob/main/AGENTS.md#contributor-responsibilities) 要求人类贡献者本人添加 DCO。未另定人类共同作者格式时使用 Linux 配对约定，遵守实际仓库的贡献指南。 |
| ELISA | [Aerospace 贡献指南](https://github.com/elisa-tech/wg-aerospace/blob/main/Contributing.md) 要求每个提交的 DCO 匹配作者姓名与邮箱。[LFSCS 仓库](https://github.com/elisa-tech/wg-lfscs/blob/main/README.md) 未提供专用共同作者格式，采用 Linux 配对约定。工作组或维护者另有具体要求时优先适用，分别核查实际交付仓库。 |
| Yocto / OpenEmbedded | [贡献指南](https://docs.yoctoproject.org/contributor-guide/submit-changes.html) 说明 DCO、提交信息与各组件邮件列表流程；共同作者未另定格式时使用 Linux 配对约定，组件维护者的具体规则优先。 |

导师或其他开发者实际参与补丁创作时，经本人明确同意记录其共同作者身份。
仅提供指导、评审、测试或建议时按实际贡献使用经授权的对应标签。
签署者使用本人确认的真实拉丁字母全名与邮箱，中文姓名使用完整拼音，
并遵守目标项目更具体的身份要求。登记的导师姓名和邮箱不构成共同创作证明。

Linux 默认示例，提交前须替换为真实身份：

```text
Co-developed-by: Mentor Real Name <mentor@example.com>
Signed-off-by: Mentor Real Name <mentor@example.com>
Signed-off-by: Contributor Real Name <contributor@example.com>
```

`git commit -s` 只添加当前提交者的签署。共同作者标签须手动填写并由本人确认。
Linux 文档补丁由人类提交者发送至 `linux-doc@vger.kernel.org`，按 MAINTAINERS
抄送相关维护者，中文文档抄送中文文档维护者。在任务中记录基准 commit、
真实构建与测试输出、上游 PR 或 `lore.kernel.org` 链接，跟进评审直至满足
该任务原有的合入或导师确认条件。QEMU、Zephyr 等项目保留各自的提交渠道。
