# feedback

本目录存放员工的**完成反馈日志**，让项目经理 W0、项目秘书 W9、审核组与合并工程师能快速看到每个窗口当前完成了什么、卡在哪里。

## 规则

1. 每个任务分支必须包含 `feedback/{task_id}.md`，按 [`_TEMPLATE.md`](_TEMPLATE.md) 填写；提交 PR 前更新一次，等待审核/修复期间有新进展时继续更新。
2. 反馈必须真实：测试结果附实际命令与输出，不得伪造；未完成、TODO、stub、偏离必须如实声明。
3. W9 负责把各任务反馈汇总到 [`STATUS.md`](STATUS.md)（任务编号、窗口、状态、PR、审核人、阻塞、下一步），供 W0 与审核组快速查看。
4. 审核组通过 PR Review 给出 PR 级审核结论并记录到任务/波次 `pr_reviews[]`：`PASS` / `RETURN` / `W14_FIX` / `ESCALATE_W15`（分别对应通过 / 退回修改 / 需 W14 修复 / 升级 W15 疑难）；PR 级审核只认固定 commit SHA。全部必审槽位 PASS 后才进入波次审核；波次审核按多审核员 `review_results[]` 以 `BLOCKED > RETURN > CONDITIONAL_PASS > PASS` 最严规则聚合。
5. W13 合并 PR 前必须检查：反馈日志已填写且符合统一回执 schema、D07 正式任务包已登记并经 W0 批准、所有未取消任务的必审 PR 级审核对当前固定 SHA 全部 PASS（`pr_reviews[]` 齐全）、波次审核 `aggregate_conclusion=PASS`（或条件已关闭并复审 PASS）、CI 全绿、无未申报偏离；方案 A 逐合并后后续任务基于最新 main 集成验证/必要 rebase，新 SHA 重跑门禁并独立复审。
6. **调度台回执（统一 schema）：** 如使用 `docs/23` 的开发调度台，员工必须在本文件末尾附第 8 节“调度台回执摘要”JSON，固定包含 `task_id`、`handoff_id`、`prompt_version`、`base_commit`、`task_type`、`no_code`、`no_code_reason`、`status`、`branch`、`commit`、`pr`、`changed_files[]`、`tests[]`（每项 `{command,result,summary}`，**不使用 `commands[]`**）、`test_exemption_reason`、`acceptance_evidence[]`、`deviations[]`、`unfinished[]`、`risks[]`、`next_steps`。**代码任务**必须有效固定 40 位 commit SHA + `branch` 或 `pr` + 非空 `tests[]` + 验收证据，缺任一即 `receipt_incomplete`（不能用“至少一项有效”绕过）；**纯文档任务**必须 `task_type=docs` + `no_code=true`，`tests: []` 时 `test_exemption_reason` 必须非空，并提供改动文档路径与验收证据。调度台只保存运行态回执与原始文本，正式记录仍是本目录的 `feedback/{task_id}.md` 与 PR；旧版本/旧 SHA/不完整回执不计入波次进度，需按“补交回执提示词”补交。
7. **窗口上下文隔离：** 同一窗口复用执行新任务时，任务交接单开头必须声明新任务 ID、与上一个任务的关系，并要求只以当前任务卡和指定文档为准；历史反馈不跨任务沿用。
