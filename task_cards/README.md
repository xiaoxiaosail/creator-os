# task_cards

本目录存放 **W9 项目秘书**按 W0 阶段任务书生成、经 W0 审批后派发的 **任务包**，每个任务一个文件，命名 `W{n}-{nn}-{slug}.md`，格式见 [`_TEMPLATE.md`](_TEMPLATE.md)。

## 规则

- 任务包是员工窗口的**唯一任务输入**；员工只读“固定提示词 + 当前任务包 + 任务包点名文件”，不需要通读 `docs/`。
- 任务包只摘录本任务直接相关的规范条款原文、冻结契约字段、白名单、非目标、验收、测试要求、审核路由与**派发提示词**；目标 ≤ 10,000 字，硬上限 15,000 字。
- 任务包必须写清来源文档与章节号，便于追溯；不粘贴整章、不粘贴整篇文档。
- 生成顺序：W0 写 `phases/{Mx}.md` 阶段任务书（按波次推进时含 `phases/{wave_id}.md` 波次决策）→ W9 拆任务包 → W0 审批边界/契约/验收 → W9 派发并登记 `feedback/STATUS.md`。
- 如使用开发调度台（`docs/23`）：任务包需填写波次/任务键、`task_type`（`code`/`docs`）、`handoff_id`、`required_reviewers[]`、输入基线（`base_commit`、文档版本/提交 SHA、契约版本、任务卡版本）、`repo_task_ref`、W0 批准证据（`approved_by`/`approved_at`/`approval_ref`）、停止条件与质量门禁命令。**D07 默认强制：** 正式任务包必须写入本目录 `task_cards/{repo_task_id}.md` 并经 W0 批准；调度台任务卡必须保存 `repo_task_id`、`repo_task_ref`、`task_card_version`、批准证据，否则只能作草稿，不能进入待分发/标记“已发出·等待回执”。任务提示词只是本次执行指令，不替代任务包；提示词只能引用具体 commit SHA/链接/摘录，禁止“看最新文档”。
- 回执按 `feedback/_TEMPLATE.md` 第 8 节统一 schema（`tests[]`，不用 `commands[]`）；代码任务缺固定 commit/测试/验收证据即回执不完整；文档任务须 `task_type=docs`、`no_code=true`，`tests: []` 时 `test_exemption_reason` 必填。PR 级审核按 `required_reviewers[]` 先行，全部必审 PASS 记入 `pr_reviews[]` 后才进入波次审核；方案 A 合并阶段生成的新 SHA 须重跑质量门禁并独立复审（至少 delta）。
- 员工遇到任务包未覆盖的规则或契约缺口，停止并向 W9 申请补充（由 W9 报 W0），不得自行猜测或通读整套规范。
- W9 生成前自检是否覆盖全部验收所需的规范条款与契约；W0 审批时抽查，缺什么由 W9 补进摘录。
