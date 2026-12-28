---
# SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
# SPDX-License-Identifier: MIT
name: mfcp-register
description: 帮助贡献者向 missionhub-oss/mfcp 提交参与者注册 PR 或更名 PR，核对 GitHub 数字 ID、真实姓名 DCO 与 Fork 提交流程。用户要注册加入 MFCP、解决未注册无法提交或评论 Issue，或更名更新身份文件时使用。
---

# MFCP 参与者注册

目标仓库为 `missionhub-oss/mfcp`（仓库 ID `1428030862`）。未注册账号创建或重新打开的 Issue 会由 MFCP Bot 回复注册指引并自动关闭，注册 PR 合入后即获得 Issue 参与权限并自动完成 L0 → L1 晋级。详细规则以 [参与者注册说明](../../../participants/README.md) 和 [贡献指南](../../../CONTRIBUTING.md) 为准。

## 流程

1. **核对当前 GitHub 账号**：
   - 运行 `gh api user --jq '{github_id: .id, github_login: .login, type: .type}'` 获取真实数字 ID 和用户名，确认账号类型为人类 `User`。
   - 检查 `missionhub-oss/mfcp` 默认分支 `participants/<小写用户名>.json` 是否已存在：
     - 已存在且 `github_id` 一致：告知用户已完成注册，无需重复提交。
     - 当前文件名不存在，但存在另一份 `github_id` 相同的身份文件：按**账号更名**流程处理，仅重命名文件并更新 `github_login`，完整保留原有贡献与晋级历史。
     - 均不存在：按**首次注册**流程处理。
2. **确认 DCO 真实姓名与邮箱**：
   - 核对 `git var GIT_AUTHOR_IDENT`（或 `git config user.name` / `git config user.email`）。
   - MFCP 要求提交作者与 `Signed-off-by` 均使用本人真实姓名的英文全称（中文姓名使用完整拼音，如 `Chao Liu` 或 `Chao LIU`，禁止 GitHub 用户名、昵称或 GitHub `noreply` 邮箱）。若当前配置不符合要求，先向用户确认本人真实姓名拼音与有效邮箱并更新当前仓库 Git 配置。
3. **准备个人 Fork 与分支**：
   - 注册 PR 必须从本人个人 Fork 提向 `missionhub-oss/mfcp` 的 `main` 分支（校验器拒绝非 Fork 分支）。
   - 若尚未 Fork，可执行 `gh repo fork missionhub-oss/mfcp --clone=false`，同步 `main` 后创建功能分支（例如 `participants/register-<login>`）。
4. **写入身份文件**：
   - **首次注册**：仅新增 `participants/<github_login小写>.json`，内容仅包含 `github_id`（正整数）与 `github_login`（与 GitHub 一致的用户名）两个字段，不夹带任何其他文件改动：
     ```json
     {
       "github_id": 12345678,
       "github_login": "YourLogin"
     }
     ```
   - **账号更名**：使用 `git mv participants/<旧小写用户名>.json participants/<新小写用户名>.json`，仅修改文件内的 `github_login`，保持 `github_id`、等级、经验与全部历史记录不变。
5. **按规范提交并创建 PR**：
   - 提交标题与 PR 标题遵循 `module: subject`：
     - 首次注册：`participants: register <github_login>`
     - 账号更名：`participants: rename <old_login> to <new_login>`
   - 正文简洁说明加入 MFCP 或更新用户名；标题、正文与署名每行不超过 72 个 Unicode 字符，禁止制表符与行尾空白。
   - 仅使用 `git commit -s` 添加本人 `Signed-off-by`，禁止添加 `Co-Authored-By` 或任何 AI 署名。
   - 推送至个人 Fork 并向 `missionhub-oss/mfcp` `main` 创建 PR。
6. **核对检查状态**：
   - 返回 PR 链接，确认 `JSON format and fields`、`validate` 与 `Progression integrity` 三项必过检查状态；如有失败按检查详情修正原提交并强推更新（`git push --force-with-lease`）。
   - PR 讨论区对未注册账号保持开放；待维护者审核合并后，用户即可正常在 MFCP 创建、重新打开或评论 Issue，Bot 会自动记录 L0 → L1 晋级。
