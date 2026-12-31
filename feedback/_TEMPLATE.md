# 完成反馈 {task_id}

> **窗口：** W{n} {角色}　　**波次 / 任务键：** {P0-S1 / A}　　**任务包：** {repo_task_id}　　**任务类型：** `code` / `docs`
> **handoff_id：** {HD-P0-S1-A-v1}　　**提示词版本：** {v1}　　**base_commit：** {40位commit}　　**W0 批准：** {approved_by / approved_at / approval_ref}
> **分支 / Commit / PR：** {branch} / {commit} / {pr_url}　　**更新时间：** {YYYY-MM-DD HH:mm}
> **状态：** 进行中 / 已提交 PR / 待审核 / 修改中 / 已通过 / 阻塞（回执状态取 completed / partial / blocked）

## 1. 本次完成了什么

- {简述完成的功能/修复/文档，对应任务包验收条目}

## 2. 改动文件（与白名单对照）

```text
{path/to/file1}
{path/to/file2}
```

- 是否全部在白名单内：是 / 否（如否则说明）

## 3. 测试与证据（必须真实可复现）

- 测试命令：`{command}`
- 结果：{通过 / 失败数量，关键输出摘要}
- 截图 / 录屏（界面任务）：{路径或 PR 附件}
- 其他证据：{构建日志 / 覆盖率 / 手工走查}

## 4. 未完成 / TODO / stub

- 无
- 或：{逐条说明，不得把未完成说成完成}

## 5. 偏离申报

- 无
- 或：{任务包或规范要求 → 实际实现 → 原因 → 影响 → 建议处理}

## 6. 阻塞与需要谁支持

- {无 / 阻塞点 + 需要 W9 调度谁 + 具体问题}

## 7. 下一步

- {等待审核 / 需要 W14 修复 / 需要 W15 疑难支持 / 已可合并}

## 8. 调度台回执摘要（供人工粘贴/导入调度台识别）

> 本块为运行态回执的结构化摘要，正式完成结果仍以本文件、PR 与仓库 `main` 为准；字段含义与唯一校验规则见 `docs/23-开发调度台规范-DISPATCH_CONSOLE-V1.2.md` 第 5.4 节。**全系统只使用 `tests[]`（每项 `{command, result, summary}`），不再使用 `commands[]`。**
>
> - **代码任务（`task_type: "code"`, `no_code: false`）：** 必须有效固定 40 位 commit SHA 且 `branch` 或 `pr` 至少一个非空、至少一条 `tests[]`、`changed_files` 非空、`acceptance_evidence` 覆盖验收标准；缺 commit、`branch` 与 `pr` 均缺、测试命令/结果或验收证据之一一律判 `receipt_incomplete`，不计入 `n/N`、不得进入待汇总/待审核，需按“补交回执提示词”补交；不得用“branch/pr 至少一项有效”或 `test_exemption_reason` 绕过 commit 要求。
> - **纯文档/非代码任务（`task_type: "docs"`, `no_code: true`）：** 允许 `branch`/`commit`/`pr` 为空，但必须提供 `changed_files`（文档路径）与 `acceptance_evidence`；`tests: []` 时**必须同时填写非空 `test_exemption_reason`**，否则判 `receipt_incomplete`；不得留空或伪造 `tests`。
> - `status: completed` 但 `tests[]` 含 `result: fail` 时退回更正/判不完整。

```json
{
  "task_id": "{task_id}",
  "handoff_id": "{HD-P0-S1-A-v1}",
  "wave_id": "{P0-S1}",
  "prompt_version": 1,
  "base_commit": "{40位commit}",
  "window_label": "W{n}",
  "task_type": "code | docs",
  "no_code": false,
  "no_code_reason": "",
  "status": "completed | partial | blocked",
  "branch": "{branch}",
  "commit": "{commit_sha_or_none}",
  "pr": "{pr_url_or_none}",
  "changed_files": ["{path}"],
  "tests": [{"command": "{command}", "result": "pass | fail", "summary": "{关键输出摘要}"}],
  "test_exemption_reason": "",
  "acceptance_evidence": [{"criterion": "{验收条目}", "evidence": "{路径/测试输出/截图/未完成说明}"}],
  "deviations": [],
  "unfinished": [],
  "risks": [],
  "next_steps": "{等待审核 / 需要返工 / 需要排障 / 需要调研 / 可合并}",
  "raw_text": "{如果粘贴全文回执，原文另存；此处可留空或一句话摘要}"
}
```
