# 完成反馈 {task_id}

> **窗口：** W{n} {角色}　　**波次 / 任务键：** {P0-S1 / A}　　**提示词版本：** {v1}
> **分支 / Commit / PR：** {branch} / {commit} / {pr_url}　　**更新时间：** {YYYY-MM-DD HH:mm}
> **状态：** 进行中 / 已提交 PR / 待审核 / 修改中 / 已通过 / 阻塞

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

> 本块为运行态回执的结构化摘要，正式完成结果仍以本文件、PR 与仓库 `main` 为准；字段含义见 `docs/23-开发调度台规范-DISPATCH_CONSOLE-V1.0.md` 第 5.4 节。

```json
{
  "task_id": "{task_id}",
  "wave_id": "{P0-S1}",
  "prompt_version": 1,
  "window_label": "W{n}",
  "status": "completed | partial | blocked",
  "branch": "{branch}",
  "commit": "{commit}",
  "pr": "{pr_url}",
  "summary": "{一句话完成情况}",
  "tests": [{"command": "{command}", "result": "pass | fail", "summary": "{关键输出摘要}"}],
  "deviations": [],
  "todos": [],
  "blockers": []
}
```
