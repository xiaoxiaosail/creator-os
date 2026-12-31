# 任务包 {repo_task_id}：{一句话标题}

> **窗口：** W{n} {角色}　　**分支：** `w{n}/{task-id}-{slug}`　　**依赖任务包：** {无 / W?-??}
> **波次 / 任务键：** {P0-S1} / {A}　　**任务类型：** `code` / `docs`　　**仓库任务包 ID：** `{repo_task_id}`（如 W1-01）　　**任务包版本：** `{task_card_version}`（仓库：`task_cards/{repo_task_id}.md @ {commit/PR}`，即 `repo_task_ref`）
> **W0 批准（D07，必须）：** `approved_by: W0`；`approved_at: {YYYY-MM-DDTHH:mm:ss+08:00}`；`approval_ref: {PR/评论链接或 commit SHA}`（未批准时本任务包仅为草稿，不得派发/标记已发出）
> **必审槽位（PR 级，按 docs/22 §12.3）：** `required_reviewers[] = [{W10 / W11 / W12 / W0 ...}]`　　**handoff_id（调度台）：** {HD-P0-S1-A-v1}　　**提示词版本：** {v1}
> **输入基线（不可变）：** `base_commit={40位commit}`；文档版本/提交 SHA：`{docs/xx @ sha}`；契约版本：`{contract_version}`；任务卡版本：`{V1.0 @ commit}`；**窗口复用声明（如复用）：** {新任务与上一个任务的关系，只以本任务包和指定文档为准 / 不适用}
> **上下文预算：** 本任务包目标 ≤ 10,000 字，硬上限 15,000 字；不粘贴整章、不粘贴整篇规范。
> **使用方式：** 员工只读本任务包 + 固定提示词 + 任务包点名的文件；先按 `DEVELOPMENT_PLAN V1.6 §10.11` 回复【开工复述】，W0 / W9 回复“开工”后再写代码。

---

## 1. 本次目标（一句话）

{完成什么用户可感知/可验证的结果}

## 2. 规范依据与原文摘录（只摘本任务必需的条款）

| 编号 | 来源（文档 + 章节/条款） | 原文摘录（保持原文，不转述） |
|-|-|-|
| R1 | `docs/xx-规范-Vx.y.md` §x.x | "……" |
| R2 |  |  |

## 3. 已冻结契约片段（只列本任务用到的）

- **命令 / 事件：** {名称、参数、返回、错误码；无则写“无”}
- **DTO / 字段：** {精确字段名、类型、必填/可空}
- **表 / 字段 / 枚举：** {表名、字段、状态枚举值}
- **路由 / 组件：** {路由路径、组件名、props}
- **其他：** {迁移号段、权限级别、事件名等}
- **共享契约冻结版本与负责人：** {contract_version / 基线·契约·集成负责人（默认 W13）；无则写“无共享契约变更”}

> 未列出的契约不得新增或修改；共享契约只能由契约负责人经 W0 批准后修改；确需变更，按 `DEVELOPMENT_PLAN V1.6 §11.6` 提交申请（由 W9 报 W0 裁决），先冻结新契约版本、W9 更新文档，再重新生成任务提示词/交接单。

## 4. 允许修改的路径（白名单）

```text
{例如 crates/shared/src/error.rs
 crates/infra-sqlite/migrations/0002_*.sql}
```

## 5. 明确非目标 / 禁止修改

- 非目标：{本次明确不做的事}
- 禁止修改：{其他窗口目录 / docs/ / CI / 已合并迁移 / 冻结契约 / 其他}

## 6. 需查看的现有文件（只列路径）

- `{path/to/file}`（只看与任务相关函数/结构，不通读整个仓库）

## 7. 验收标准（逐条，可验证）

1. {验收条目 1}
2. {验收条目 2}
3. {验收条目 3}

## 8. 测试、质量门禁与停止条件

- 单元测试：{必须覆盖的分支/边界}
- 集成 / 契约测试：{临时 SQLite / 临时目录 / mock}
- 手动走查或截图（界面任务）：{页面与状态}
- **质量门禁命令（必须可复现，回执附实际命令与结果；能交 CI 的优先 CI）：** {构建 / 类型检查 / 单测 / Lint 命令}
- **交付物：** {代码/测试/文档/PR/feedback 文件清单}
- **分支与提交：** 从 `main@{base_commit}` 拉 `{branch}`；完成后提交 PR，并在回执提供固定 40 位 `commit SHA`（PR 级审核只审该 SHA；返工/修复/方案 A 集成 rebase 产生新 SHA 后须重跑质量门禁并重新送独立审核，旧 SHA 的 PASS 失效）。
- **两层审核与集成：** PR 提交后由 W9 按 `required_reviewers[]` 路由 PR 级审核（结论 `PASS / RETURN / W14_FIX / ESCALATE_W15`，记入 `pr_reviews[]`；全部必审 PASS 后才进入波次审核）；波次审核为汇总层独立复核。方案 A 合并时，后续任务必须基于最新 `main` 做集成验证和必要 rebase/merge；若生成新 SHA，必须重跑质量门禁并送独立审核（至少复审 delta），旧 SHA 的审核不能直接用于合并。
- **停止条件（满足任一停止并回报，不自行猜测/越界）：** 需改共享契约/白名单外文件/验收标准；基线或文档与任务包不一致；依赖缺失；同一失败重复且无法定位；需要外部调研；出现安全/数据风险。

## 9. 禁止事项

- {任务相关的高发偏移，例如不得改 shared DTO、不得 mock 假数据、不得跳过测试……}

## 10. 偏离申报要求

交付回报必须如实填写：未完成事项、TODO/stub、与任务包或规范不一致之处、需要 W0 决策的问题。主动申报从宽，隐瞒按 L4 处理。

## 11. 待 W0 确认的问题（如有）

- {无 / 逐条列出}

## 12. 派发提示词（W9 写给该员工的直接指令）

```text
你是 Creator OS 项目的 W{n} {角色}。本次只执行任务包 {task_id}。
1. 只读本任务包、你的固定身份提示词与任务包点名的文件；不要通读整套规范。
2. 先按 DEVELOPMENT_PLAN V1.6 §10.11 回复【开工复述】，等 W0/W9 明确回复“开工”后再拉分支。
3. 只改第 4 节白名单内文件；遇到任务包未覆盖的条款、契约缺失或需要越界，立即停止并报告 W9/W0；共享契约只能由契约负责人经 W0 批准后修改，不得擅改接口/字段/类型/路由。
4. 提交 PR 前填写 feedback/{task_id}.md，并按统一回执 schema（tests[]，不用 commands[]；含 task_type、no_code、test_exemption_reason、handoff_id、base_commit、分支、固定 commit SHA、PR、changed_files、tests[]、验收证据、偏离/未完成、风险、下一步建议）提交；代码任务缺固定 commit、`branch` 与 `pr` 均缺、tests 或验收证据即回执不完整；文档任务须 task_type=docs 且 no_code=true，tests: [] 时 test_exemption_reason 必须非空。按附录 C 交付回报并如实申报偏离与 TODO。
5. 同一窗口复用执行新任务时，只以本任务包、当前交接单和指定文档为准，不沿用上一个任务的上下文或未确认假设；任务包/交接单字段不全或提示词版本已失效时停止并报告。
```

## 13. 回执格式（与 `feedback/_TEMPLATE.md` / `docs/23` §5.4 唯一 schema 一致）

- 完成后更新 `feedback/{task_id}.md`，并在末尾附“调度台回执摘要”JSON 块（格式见 `feedback/_TEMPLATE.md` 第 8 节）：必须包含 `task_id`、`handoff_id`、`prompt_version`、`base_commit`、`task_type`、`no_code`、`no_code_reason`、`status`、`branch`、`commit`、`pr`、`changed_files[]`、`tests[]`（每项 `{command, result, summary}`，**不使用 `commands[]`**）、`test_exemption_reason`、`acceptance_evidence[]`、`deviations[]`、`unfinished[]`、`risks[]`、`next_steps`、`raw_text`。
- **代码任务：** `task_type=code` + `no_code=false`；必须有效固定 40 位 commit SHA 且 `branch` 或 `pr` 至少一个非空、至少一条 `tests[]`、验收证据非空；缺 commit、`branch` 与 `pr` 均缺、测试命令/结果或验收证据一律 `receipt_incomplete`，不计入 `n/N`（不得用“branch/pr 至少一项有效”绕过 commit 要求）。
- **纯文档/非代码任务：** 必须 `task_type=docs` + `no_code=true`；允许没有 commit/branch/pr，但必须提供 `changed_files`（文档路径）与 `acceptance_evidence`；`tests: []` 时必须同时填写非空 `test_exemption_reason`，否则判 `receipt_incomplete`；不得伪造 `tests`。
- `status=completed` 时 `tests[]` 不得含 `result: fail`；否则应如实标 `partial/blocked` 或退回更正。缺关键字段的回执不计入调度台 `n/N`、不得进入待汇总/待审核，需按“补交回执提示词”补交。
- 调度台回执只是运行态记录；正式结果以本任务包、PR 与 `feedback/{task_id}.md` 为准。
