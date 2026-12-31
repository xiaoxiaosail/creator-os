# Creator OS 开发调度台规范 DISPATCH_CONSOLE_SPEC V1.2

**文档版本：** V1.2
**对应项目：** Creator OS 开发协作基础设施（不是 Creator OS 产品功能）
**关联文档：** DEVELOPMENT_PLAN V1.6、`phases/_TEMPLATE.md`、`phases/_WAVE_TEMPLATE.md`、`task_cards/_TEMPLATE.md`、`feedback/_TEMPLATE.md`、`prompts/`
**文档定位：** 定义单用户、本地运行、人工复制粘贴驱动的开发调度台（Dispatch Console，界面可称“调度窗口”）的定位边界、角色模型、输入基线冻结、波次与任务状态机、结构化交接单与回执协议、交接包与提示词模板、派工前确认、质量门禁、返工/修复/排障/调研路由、WIP 限制、收口定义、窗口上下文隔离、复盘指标、P0/P1 范围与验收标准
**文档状态：** V1.2 修订稿（待用户确认 D01–D12）
**最近修订：** 2026-12-31（V1.2：口径一致性修订——修正 D 编号与状态名；统一回执 JSON schema（`tests[]`、`task_type`、`no_code`、`test_exemption_reason`）与校验规则；补全多审核员波次结论聚合；明确 PR 级审核先于波次审核及 `pr_reviews[]` 记录；将 D07 正式任务包/W0 批准纳入派工前确认第 5 项；采用方案 A 固定 SHA 逐任务合并与集成复审规则；同步 §4/§5/§8/§9 验收标准与模板、提示词）

---

# 第一章：文档目标与范围

## 1.1 编写目的

Creator OS 的开发由多个互相独立的豆包工作窗口协作完成：窗口之间不能联动、不能互发信号、不能被自动触发；所有跨窗口动作只能由用户手动复制粘贴并在调度台中确认。为了不让“谁该做什么、做到哪一步、下一步复制什么、回执齐不齐、基线有没有变、谁负责合并收口”散落在聊天记录里，需要一个单用户、本地运行的**开发调度台**：按波次组织工作、生成标准交接包、记录人工复制与回执、执行必要的门禁检查，并推动下一步动作。

本文档回答：调度台是什么、不是什么、谁用、管哪些对象、基线怎么冻结、交接单和回执怎么约定、状态怎么走、派工前要确认什么、审核与返工/修复/排障/调研怎么路由、怎么限制 WIP、怎样才算完成、目录怎么放、界面怎么交互、首版做多少、怎么验收。

## 1.2 性质判定：开发协作基础设施，不是 Creator OS 产品功能

**结论：调度台属于“项目开发协作基础设施”，默认不纳入 Creator OS 产品（不进入产品 PRD 功能清单、产品导航、产品数据库、IPC 命令与发布包）。**

理由：

1. **用户不同：** Creator OS 产品面向内容创作者与小型内容团队；调度台只服务于当前 Creator OS 项目的开发过程，使用者只有项目所有者一人。
2. **职责不同：** 产品管理内容项目、选题、素材、文案、分镜、评分、预测、运营与商业；调度台管理“给独立 AI 窗口派什么交接单、收到什么回执、下一步交给谁审核/修复/排障/调研、何时收口”。
3. **生命周期不同：** 内部协作流程会随工作室角色和工具调整而变化；把它写进产品必备功能会把阶段性开发流程固化为产品负担。
4. **事实源不同：** 产品以本地 SQLite 业务数据为运行事实；开发协作以 GitHub `main`/PR 为唯一事实源；调度台只保存运行态、交接记录和提示词版本，所有数据必须可导出为 Markdown 或 JSON。
5. **术语冲突规避：** 产品已有 `WORKFLOW_SPEC`（工作流与后台任务调度）、`background_jobs`、Worker 租约等概念；调度台不使用这些机制，也不复用其数据表、命令与路由。

**因此采用“独立规范 + 现有流程接入”的落点：** 新增/升级 `docs/23` 作为独立规范；不修改产品 PRD（02）、数据库（04）、ARCHITECTURE（06）、WORKFLOW_SPEC（10）、页面路由/线框图/组件/手机端（18–21）中的产品功能定义；只在 `DEVELOPMENT_PLAN`（22）、README、模板与固定提示词中把调度台作为“开发协作基础设施 / 人工协作运行层”接入；不作为 Creator OS 产品功能。

若未来要让 Creator OS 用户管理“多人内容创作协作”，应另立产品需求与数据模型，不能把本文档的波次、员工窗口、人工复制等内部概念直接当作产品默认功能。

## 1.3 适用范围与硬约束

适用于 Creator OS 开发期间的波次调度、提示词/交接单生成、人工交接记录、回执收集、汇总/审核/返工/修复/排障/调研/收口推进。以下约束不可违反：

1. **无窗口联动：** 调度台不能连接、读取、唤起、发送消息给任何豆包员工窗口，不假设能访问其会话或上下文。
2. **无聊天室 / IM / 自动触发：** 不做即时通讯、群聊、在线状态、自动推送、任务领取、心跳/租约、自动审批、自动触发、后台轮询唤醒、直接调用任何 AI 模型；不假装系统能感知窗口内部状态。
3. **唯一消息总线是人工操作者：** 所有“复制给××”“已复制”“标记已发出”“确认已收到回执”“确认进入下一步”都由用户手动点击或填写；界面文案不得暗示系统已自动发送或自动收到。
4. **唯一事实源是仓库：** 正式规范、阶段/波次决策、任务包/任务卡、契约、代码、PR、审核记录与合并结果以 GitHub `main`/PR 为准；调度台只是运行态视图与交接日志；本地文件/本地索引不是项目事实源。**调度台所有业务对象（波次、任务、交接单、回执、报告、状态事件、指标）必须可导出为 Markdown 或 JSON。**
5. **角色是“帽子”不是固定窗口数：** 员工数量、角色名称、角色是否合并全部可配置；文档里的 W0/W9/W13 等只是默认映射示例，不是硬编码人数。
6. **本地单用户：** 默认只监听 `127.0.0.1`，不对外提供局域网或公网服务，不做多用户登录与权限体系；不把密钥、Token、真实个人数据写入调度台目录。
7. **人工确认驱动：** 波次与任务的状态变化、提示词生效/失效、回执计入进度、门禁确认，都必须有人工操作事件；不设自动流转、自动通过、自动合并、自动升级发送。
8. **不替员工工作：** 调度台只渲染模板、校验字段、保存记录、执行本地规则校验、导出文件；不生成业务代码，不代替 W0/W9/W10–W15 做专业判断。

## 1.4 术语

| 术语 | 定义 |
|-|-|
| 调度台（Dispatch Console） | 本文档定义的本地单用户工具；界面可显示为“调度窗口/调度台”，不是 AI 员工窗口，不是 Creator OS 产品模块。 |
| 人工操作者 | 用户本人；唯一消息总线与最终确认人，负责复制粘贴、标记已发出、录入回执、确认状态迁移和门禁检查。 |
| 波次（Wave） | 一个阶段/里程碑内可独立闭环的一批开发工作；默认 ID 规则 `{阶段}-S{序号}`，如 `P0-S1`、`P1-S2`。 |
| 输入基线（Baseline） | 波次/任务卡绑定的不可变输入集合：`base_commit`、文档版本/文档提交 SHA、契约版本、任务卡版本、`handoff_id`、提示词版本。 |
| 任务卡（运行态） | 调度台内保存的波次任务对象；是运行态记录，不是项目事实源；必须绑定仓库任务包 `repo_task_id`/`repo_task_ref`/`task_card_version`，且经 W0 批准（`approved_by`/`approved_at`/`approval_ref`，D07）才算正式任务卡，否则仅为草稿。 |
| 任务键 | 波次内显示别名，默认 `A`、`B`、`C`…；可配置为角色名/短代号；与仓库任务包 ID 映射。 |
| 交接单（Handoff） | 调度台生成给员工的结构化交接包，包含 `handoff_id`、任务 ID、波次、基线、目标、必读链接、可改路径、禁止项、交付物、验收标准、分支/提交要求、回执格式、停止条件、提示词版本等；可由人复制给独立窗口。 |
| 提示词版本 | 针对某个波次/任务/交接包生成的内容版本（`v1`、`v2`…），带内容哈希与状态（生效/已失效/作废）；基线或任务内容变化后旧版本失效。 |
| 回执（Receipt） | 员工对某个交接单/提示词版本的完成反馈：统一 JSON schema（`tests[]`、`task_type`、`no_code`、`test_exemption_reason`、`changed_files[]`、`acceptance_evidence[]` 等）+ 原始文本；通过 §5.4 校验的有效回执才计入 `n/N`。 |
| 派工前确认（Pre-dispatch Check） | 任务拆分后、正式分发前，由项目经理或基线/契约/集成负责人检查 5 项：修改范围重叠、共享契约冻结、依赖顺序、分支/基准/合并顺序/禁止范围、正式任务包登记与 W0 批准（D07）；全部确认前不得进入 `待分发`。 |
| 按需专家 | 调研员、排障员、修复员、验收测试员；只在明确条件下启用，不占每个波次固定流程。 |
| 复盘指标 | 波次收口后记录的轻量数据：一次审核通过率、平均返工次数、缺证据退回次数、合并冲突次数、各角色等待时间、调研/排障占比。 |

## 1.5 与现有文档的关系

| 文档/文件 | 关系 |
|-|-|
| `docs/22-开发实施计划-V1.6.md` | 项目开发总规则：工作室 16 角色、W0–W15 职责、任务包制、审核路由、偏移防控；调度台是其上层的**人工交接运行工具**，不替代 22 的规则。 |
| 本文档 | 调度台的工具/流程规格：对象、状态、交接单与回执、模板、界面、目录、P0/P1 验收。 |
| `phases/_TEMPLATE.md` | 阶段任务书模板（W0 下发）；波次是其下的执行批次。 |
| `phases/_WAVE_TEMPLATE.md` | 波次决策模板（W0 下发，可提交为 `phases/{wave_id}.md`）；含输入基线字段。 |
| `task_cards/_TEMPLATE.md` | 正式任务包模板；调度台导出的任务包草稿必须按它生成，最终由 W9/W0 写入仓库。 |
| `feedback/_TEMPLATE.md` | 员工完成反馈与回执模板；调度台接受其中的结构化摘要与原始文本。 |
| `prompts/` | 各窗口固定身份提示词；调度台生成的任务提示词/交接单是“本次任务交接指令”，不替代固定提示词。 |

**优先级：** 项目协作规则（谁可以审、谁可以合、什么算完成）以 DEVELOPMENT_PLAN 为准；调度台实现与交互以本文档为准；冲突先修订文档再实现。规范/契约变更的决定权在 W0（项目经理），由 W9 更新文档；基线/契约/集成负责人负责契约冻结、派工前确认、合并顺序与收口执行，不自行改变产品范围。

## 1.6 本次文档落点与理由

| 文件/目录 | 变更 | 理由 |
|-|-|-|
| `docs/23-开发调度台规范-DISPATCH_CONSOLE-V1.2.md`（由 V1.1 原位升版） | 调度台完整独立规范 V1.2 | 在 V1.1 基础上做口径一致性修订：修正 D 引用与状态名；统一回执 schema（`tests[]`）与校验；补多审核员聚合；明确 PR 级先于波次级审核并记 `pr_reviews[]`；D07 正式任务包/W0 批准纳入派工前确认第 5 项；方案 A 逐合并集成/新 SHA 复审 |
| `docs/22-开发实施计划-V1.6.md`（由 V1.5 原位升版） | 12.2–12.9 与 W0/W9/W10–W15/W8 提示词同步 V1.2 口径；引用 V1.2 | 22 是工作室协作总规则，调度台规则必须回写到总规则，避免另起体系；同步六项口径修订 |
| `phases/_WAVE_TEMPLATE.md`、`phases/_TEMPLATE.md` | 波次决策增加 `task_type`/`required_reviewers[]`/正式任务包登记、派工前确认 **5 项**（含 D07 W0 批准）、方案 A 集成/新 SHA 复审与 PR 级审核要求；阶段任务书同步 | 让 W0 在源头冻结输入基线并满足 D07/PR 审核/集成门禁，避免“看最新文档” |
| `task_cards/_TEMPLATE.md`、`task_cards/README.md` | 增加 `task_type`、`repo_task_ref`、`task_card_version`、W0 批准证据（`approved_by`/`approved_at`/`approval_ref`）、`required_reviewers[]`、PR 级审核/方案 A 说明；回执改为统一 `tests[]` schema（代码/文档任务规则） | 正式任务包可被调度台结构化绑定，与交接单字段一致并满足 D07 |
| `feedback/_TEMPLATE.md`、`feedback/README.md`、`feedback/STATUS.md` | 统一回执 JSON：`task_type`、`no_code`、`no_code_reason`、`tests[]`（替代 `commands[]`）、`test_exemption_reason`、`changed_files[]`、`acceptance_evidence[]` 等；说明代码/文档任务校验规则；状态看板增 PR 级/波次审核列并移除“待修复”状态 | 员工“完成了什么”的正式反馈与调度台唯一回执 schema 一致 |
| `prompts/W0、W9、W10–W15、W8` | 同步基线冻结、D07 任务包/W0 批准、统一回执、PR 级审核路由与 `pr_reviews[]`、多审核员聚合、方案 A 集成/新 SHA 复审与收口规则；全部引用 V1.6 / V1.2 | 固定提示词与 22 第十章保持一致，避免窗口仍按旧规则执行 |
| `prompts/README.md`、`prompts/新窗口启动指南.md`、`README.md`、`docs/01` | 版本引用升级；说明调度台不是窗口、不是事实源；开窗/使用步骤更新 | 用户开窗和后续维护入口保持一致 |

---

# 第二章：定位、边界与运行模型

## 2.1 单用户人工驱动模型

```text
[W0 项目经理窗口] --(你复制波次决策 phases/{wave_id}.md，含输入基线)--> [调度台] --(生成任务细化包)--> [你复制] --> [W9 任务细化/派工窗口]
        ^                                                                                 |
        |                                                                          (你粘贴回传：拆分 + 每任务提示词 + 回执模板 + 依赖 + 合并顺序)
        |                                                                                 v
        +------------------- [调度台] <---- 生成任务卡草稿 A/B/C、交接单、回执模板、依赖、验收、合并顺序
                                      |
                 [W9 按模板写入仓库 task_cards/{repo_task_id}.md；W0 批准并记录 approved_by / approved_at / approval_ref]
                                      |
                   [调度台记录 repo_task_id、repo_task_ref、task_card_version、W0 批准证据]
                                      |
                         [人工确认：派工前确认 5 项（范围/契约/依赖/分支/正式任务包与 W0 批准）]
                                      |
                         (你逐个复制且仅复制当前有效交接单到独立员工窗口，标记“已发出·等待回执”)
                                      v
                 [执行员工窗口 A/B/C] --(提交分支 + PR + 固定 commit SHA 回执：证据)--> [你粘贴/导入] --> [调度台回执校验 n/N]
                                      |
                         人工确认员工已开工后，波次进入“执行中”（不自动感知）
                                      |
                    同时：W9 按 22 §12.3 把 PR 路由给必审槽位（W10/W11/W12/W0 等），
                    每个必审槽位在 PR 当前固定 commit SHA 上给出结论，写入任务 pr_reviews[]
                                      |
        全部有效回执齐备（缺字段不得进入待汇总）-> [汇总提示词（附 required_reviewers[]/pr_reviews[] 与缺口）] -> [你复制] -> [汇总员工]
                                      |
        你粘贴汇总报告 -> [状态门禁（pending_summary → pending_review）：校验所有未取消任务必审 PR 级审核均对当前固定 SHA 记录 PASS] -> [波次审核提示词（多审核员/主审汇总）+ 固定 commit SHA]
                                      |
        各必审审核槽位完成并记录 review_results[] -> 调度台/主审按最严规则聚合 aggregate_conclusion
                                      |
        聚合 PASS（所有必审槽位 PASS）-> [收口/合并包] -> [W13 基线/契约/集成负责人]
                                      |
        W13 按合并顺序合并（方案 A）：合并第 1 个 -> 后续任务基于最新 main 集成验证/必要 rebase
        -> 新 SHA 重跑质量门禁 + 独立复审（至少 delta）-> 合并 -> main 重跑 + 回写 + 归档 + 复盘 -> 已完成
                                      |
        审核：RETURN/CONDITIONAL_PASS -> 原员工返工（默认上限 2 轮）；BLOCKED -> 排障/调研；修复/验收按需
```

调度台不维护任何消息通道；它只在你点击“复制给××”时把对应交接包写入剪贴板，并记录“已复制”；你实际粘贴到哪个窗口、何时发出、对方是否已开工、回了什么，均由你手动标记和粘贴。

## 2.2 唯一事实源与运行态分层

| 数据类别 | 事实源 | 调度台中的表现 | 冲突处理 |
|-|-|-|-|
| 规范、阶段/波次决策、契约、验收标准 | GitHub `main` 文档与 `phases/`、`task_cards/` | 引用路径 + commit/PR 链接；输入基线快照 | 仓库更新后，调度台显示“基线变更”，生成变更通知并让旧提示词失效；不以本地快照覆盖仓库 |
| 正式任务卡/任务包 | `task_cards/{repo_task_id}.md` | 运行态任务卡保存 `repo_task_id`、`repo_task_ref`（路径 + commit/URL）与字段摘要 | 冲突时以仓库任务包为准；任务卡标记 `需重新同步`，阻止标记“已发出”直到人工确认 |
| 代码、分支、PR、审核、合并结果 | GitHub 分支/PR/`main` | 只保存引用（分支名、commit SHA、PR 链接、粘贴的审核报告） | 以 GitHub 实际状态为准；调度台不执行合并、不推送 |
| 任务交接单与提示词 | 调度台运行态（模板渲染） | 本地 `prompts/v{n}-handoff.md` + `handoff_id` + 哈希 + 版本状态 | 基线/任务内容变化 → 旧版本失效，生成新版本；正式任务包以仓库为准 |
| 回执、汇总报告、审核报告、调研/排障/修复报告 | 调度台运行态保存原始文本 + 结构化字段；仓库 `feedback/`、PR、报告文件为正式记录 | `receipt-raw`、`receipt.json`、报告 Markdown/JSON | 二者不一致时以仓库/PR 为准，并在调度台备注；不得以调度台记录伪造完成 |
| 状态与复制/回执/门禁事件 | 调度台本地运行态（`wave.json`、`events.jsonl`） | 状态机、进度 `n/N`、每任务时间线、派工前确认与收口检查 | 仅作为协作运行记录，不是项目验收依据 |
| 复盘指标 | 调度台本地 `retrospective.json/md`，导出归档 | 每波次收口后由人工确认 | 用于优化拆分/模板，不作为考核或事实裁决依据 |

**硬规则：**

1. 调度台**不得**成为任务卡、验收标准、代码结果或决策的唯一存放处；没有写入仓库/PR 的“完成”，不能算项目完成。
2. 调度台只保存自己生成的交接单/提示词与版本，不把产品业务数据、模型凭据、员工聊天全文大量归档进项目仓库；如包含敏感信息，只留必要引用。
3. 调度台对仓库默认**只读引用**：可以显示路径/URL、可导出任务包草稿供 W9 提交；MVP 不自动 `git commit/push`，不自动改仓库。
4. **所有对象可导出：** 波次、基线清单、派工前确认、任务卡、交接单、回执、汇总/审核/调研/排障/修复报告、收口记录、事件、复盘指标必须可导出为 Markdown 或 JSON；至少支持整波次导出 `wave-{wave_id}.md` 与 `wave-{wave_id}.json`。

## 2.3 推荐实现边界（最小可用默认，待确认）

- **形态：** 独立本地工具；**推荐首版为单机 Web 应用**（本地进程仅监听 `127.0.0.1`，浏览器打开，支持一键启动；后续如需独立图标/离线安装，再封装为 Tauri 2 桌面壳）。不使用 Creator OS 产品的 AppShell、14 个一级导航、产品数据库或 IPC。
- **代码位置：** 默认独立于 Creator OS 产品 monorepo 的 `apps/`、`crates/`（建议独立仓库或独立目录，待 D05 确认）；调度台形态见 D04；不随 Creator OS 安装包发布，不写入产品路线图。
- **存储：** P0 以文件目录为主（`wave.json`、`baseline.json`、`events.jsonl` + Markdown/JSON）；不要求数据库；若 P1 引入 SQLite，只能作为可重建的索引/缓存，不是事实源。
- **外部依赖：** 不调用 LLM API，不抓取网页，不读聊天记录；只使用本机剪贴板、文件系统、人工输入与可选的手动触发只读仓库检查（P1）；不后台轮询。
- **模板来源：** 交接包与提示词模板以本文档第五章为准；`task_cards/_TEMPLATE.md`、`feedback/_TEMPLATE.md` 升级时同步更新模板版本号，不静默改变提示词结构。

## 2.4 输入基线冻结（V1.1 新增，V1.2 强化旧 SHA 审核失效与 D07/PR 审核绑定）

1. **每个波次创建时必须登记输入基线清单：**
   - `wave_id`
   - `base_commit`（波次起点的 `main` commit SHA，必须为完整 40 位或可解析短 SHA + 完整 SHA 记录）
   - `doc_versions[]`：本波次引用的文档路径、文档版本号、文档提交 SHA（例如 `docs/22-开发实施计划-V1.6.md @ sha`）
   - `contract_version`：共享契约版本/契约文件提交 SHA（或“无共享契约变更”声明）
   - `task_card_versions[]`：各任务包的 `repo_task_id`、任务包版本、任务包提交 SHA/PR 引用
   - `handoff_id` / `prompt_version`：每个任务当前交接单 ID 与版本
2. **每个任务卡绑定不可变输入：** `base_commit`、`doc_versions`、`contract_version`、`task_card_version`、`handoff_id`、`prompt_version`；任务提示词/交接单必须引用具体提交 SHA、固定链接或稳定版本，**禁止写“看最新文档”“以当前仓库为准”等会漂移的表述**。
3. **基线变更流程：**
   - 波次执行中，若文档、契约、任务包或 `main` 基线发生变化，项目经理/契约负责人或 W9 通知人工操作者，在调度台点击“登记基线变更”，填写变更来源、旧/新 commit/版本、影响任务；
   - 调度台对比 `baseline.json`，对受影响任务生成**变更通知 + 新版提示词/交接单**，旧提示词标记 `superseded` 或 `invalid`；
   - 已发出旧版提示词的任务进入 `待重新分发`，旧版本回执标记 `is_current=false`，不计入 `n/N`；不得让员工继续按旧基线执行；
   - 若变更涉及范围、共享契约、验收或任务拆分，必须先由 W0 批准（W9 更新文档），并由 W0 或基线/契约/集成负责人重新完成派工前确认，才能重新分发；
   - 若只是拼写/无影响变更，也必须在调度台记录“基线变更已评估，不影响本波次任务”，不得静默忽略。
4. **共享契约只能由契约负责人（默认基线/契约/集成负责人）在 W0 批准后冻结/更新；** 需要改接口/字段/类型/路由时，先冻结新契约版本、更新文档与任务包，再重新生成任务提示词；员工不得自行改共享契约。

---

# 第三章：角色模型（可配置，“帽子”而非固定窗口数）

## 3.1 基本原则

1. **角色是帽子：** 一个窗口可以按配置戴一顶或多顶帽子；员工数量、角色名称、窗口映射、是否合并全部在 `config/roles.json` 中配置，代码不得写死 A/B/C 数量或 W0/W9/W13 名称。
2. **常设核心角色保持精简：** 项目经理/波次负责人、任务细化/派工、执行员工、汇报/汇总、独立审核、基线/契约/集成负责人（推荐常设核心）。
3. **按需专家不占固定流程：** 调研员、排障员、修复员、验收测试员只在明确条件下启用，按波次/任务由人工确认激活，不计入每个波次固定角色。
4. **人工操作者永远独立：** 唯一消息总线与最终确认人，不可由 AI 替代。

## 3.2 常设核心角色

| 角色槽位 | 职责 | 默认对应工作室窗口（示例，可配置） | 独立性 / 合并规则 |
|-|-|-|-|
| 人工操作者 | 唯一消息总线、复制粘贴、标记已发出、粘贴/导入回执、确认门禁与所有状态迁移、最终取舍 | 用户本人 | **必须独立且唯一**，不可由 AI 替代；不可合并 |
| 项目经理 / 波次负责人 | 读文档、确定下一波次与优先级、写波次决策（`phases/{wave_id}.md`，含输入基线）、批准任务拆分与契约变更、与契约负责人完成派工前确认、处理升级与最终验收；不写业务代码、不审 PR、不合并 | W0 | 必须独立于执行员工与审核员工；默认独立于合并/收口执行者 |
| 任务细化 / 派工 | 接收波次决策，拆任务并产出任务键、交接单、每员工任务提示词、回执模板、依赖与合并顺序、验收标准、派工前确认材料 | W9 | 默认与“汇报/汇总”合并；必须独立于执行员工、审核员工、基线/契约/集成负责人（不能既派工又给自己合并） |
| 执行员工（A/B/C…，数量可变） | 按交接单执行开发/测试/文档，提交分支/PR/固定 commit SHA，返回结构化回执 + 原始回执 | W1–W8 等按任务配置（数量可配） | **不得审核自己的任务**；同一任务执行与审核不得同窗口；不得自行合并 |
| 汇报 / 汇总员工 | 核对各任务回执与证据，合并为可汇报文档；不得把“任务卡要求”写成“已完成”，不得编造测试结果 | 默认 W9（与任务细化合并；大波次可拆独立窗口） | 必须独立于被汇总任务的执行员工、审核与收口方；可由 W9 兼任 |
| 独立审核员工 | 对固定 `commit SHA` 上的任务/分支/汇总做只读审核，输出结论、退回原因编码、分级问题、返工项、复审范围、合并建议；不改代码、不合并 | W10 后端 / W11 前端 / W12 UI 按领域路由；可配置为一个或多个审核槽位 | **必须独立**：不得由该波次执行员工、汇总员工、修复员、基线/契约/集成负责人兼任；不得改代码或合并 |
| 基线/契约/集成负责人（推荐常设核心） | 维护输入基线清单与共享契约冻结；参与派工前确认；负责合并顺序、合并执行、main 重跑验证、收口与复盘数据；共享契约修改须经 W0 批准、W9 更新文档；不改业务语义、不写新功能 | 默认 W13（现有集成合并工程师窗口） | **必须独立于执行该任务的员工与审核该任务的员工**；不得合并自己写或自己审的代码；默认独立于项目经理 |

> **PR 级审核与波次级审核的槽位关系：** 同一审核槽位（如 W10 后端审核）可以同时承担某任务的 PR 级审核与波次审核，但两次结论必须分别记录：PR 级记入任务 `pr_reviews[]`（结论 `PASS / RETURN / W14_FIX / ESCALATE_W15`），波次级记入 ReviewReport `review_results[]`（结论 `PASS / CONDITIONAL_PASS / RETURN / BLOCKED`）。PR 级审核不能替代波次审核，波次审核也不能替代 PR 级审核。

## 3.3 按需专家角色（只在明确条件下启用）

| 角色槽位 | 触发条件（满足任一，人工确认启用） | 职责与产出 | 停止条件 / 禁止事项 | 默认映射（可配置） |
|-|-|-|-|-|
| 调研员 | 需求/技术路线缺少依据；规范歧义或互相矛盾；审核结论/退回原因编码为 `R-RESEARCH`；需要外部资料/技术选型比较后才能决策 | 按“具体决策问题”输出调研包：问题、已查资料、候选方案、权衡、推荐、影响、待确认项；结论经 W0 或契约负责人确认后写入文档/任务包 | **不直接改产品代码**；不绕过决策写业务实现；不扩大调研问题范围；输出必须带来源与不确定性 | 按需窗口/角色（可配置；不得是本任务执行/审核/汇总方） |
| 排障员 | 同一任务返工超过上限（默认 2 轮，可配置）；环境/构建/数据库/集成异常；反复失败；根因不明；审核结论 `BLOCKED` 且编码为 `R-ENV`/`R-ROOTCAUSE` | 先复现与定位，输出根因、证据、已排除方案、最小修复方案或重排建议；不修改验收标准 | 只定位根因和给最小修复方案；不直接合并、不修改验收/契约；如需改代码，走修复员或返工流程并重新审核 | 默认 W15（疑难问题专家，按需激活） |
| 修复员 | 原执行窗口不可用；跨任务回归；合并后修复；缺陷修复单；小范围紧急修复 | 在 `fix/*` 分支做最小修复，补回归测试，提交新的 commit SHA 供复审；不能审核自己的修复 | 不改验收标准、不扩大范围、不绕过审核与 W13 合并；同一缺陷最多两次尝试，失败转排障员/PM | 默认 W14（缺陷修复工程师，按需激活） |
| 验收测试员 | 波次/里程碑验收门禁；测试证据有争议；高风险 UI/安全/数据/性能；用户明确要求独立验收 | 按验收标准从固定 commit SHA / CI 独立复现构建、类型检查、单测、E2E/走查，输出 PASS/FAIL、用例、环境、证据、缺陷单 | 不替员工补业务实现、不改代码、不代替审核签字；不通过不得进入收口 | 默认 W8（测试与质量工程师，按需激活） |

> 说明：按需专家可以按配置由未参与该任务的资深窗口临时戴帽子，但必须记录回避关系；不得由本任务执行者、审核者、汇总者、收口者兼任有利益冲突的专家角色。

## 3.4 哪些可以合并、哪些必须独立

**可以合并（配置允许，但要在 `roles.json` 与波次快照中写明）：**

1. **任务细化/派工 + 汇报/汇总（默认合并）：** 两者都是中性文档与调度工作，不写业务代码、不给审核签字；默认由 W9 一个槽位承担。大波次（任务 > 5 或汇总量大）可拆两个独立窗口。
2. **基线/契约/集成负责人 = 合并成一个常设帽子：** 默认挂 W13；负责基线清单、契约冻结协调、合并顺序、收口。不得再同时担任本波次执行或审核。
3. **小型波次可选合并（默认关闭，需人工确认并记录）：** 项目经理 + 任务细化（≤2 个任务）或项目经理 + 基线/契约/集成负责人；合并后仍不得执行/审核/合并自己写的代码，审核与合并门禁不能省。
4. **按需专家可由未参与该任务的资深窗口兼任：** 须在波次配置中记录回避关系与激活条件；调研员不得直接写业务代码，修复员不得审核自己的修复。

**必须独立（不可合并）：**

1. **人工操作者：** 唯一总线与确认人，永远不交给 AI 代替。
2. **审核员工：** 必须独立于该波次执行员工、汇总员工、修复员、基线/契约/集成负责人；只读，不改代码、不合并。
3. **基线/契约/集成负责人：** 不能合并执行该任务的人，也不能合并审核该任务的人；不能“自己写、自己审、自己合”。
4. **同一任务的执行与审核：** 任何情况下不得由同一窗口完成。
5. **修复员与自己的修复审核：** 修复员提交的修复必须由独立审核员工复审新 `commit SHA`。
6. **验收测试员：** 独立于被验收任务的执行与审核方；不得对自己参与实现的任务做验收放行。

## 3.5 默认最小角色集（不写死人数）

**默认最小配置 = 4 个常设 AI 角色 + N 个执行员工 + 1 个人工操作者（+ 按需专家，按条件激活）：**

| 槽位 | 默认窗口（示例） | 说明 |
|-|-|-|
| 项目经理/波次负责人 | W0 | 波次决策、输入基线、派工前确认、升级裁决 |
| 调度与汇总（任务细化/派工 + 汇报/汇总） | W9 | 默认合并；大波次可拆两窗口 |
| 执行员工 × N（N ≥ 1，可配置） | 按任务绑定 W1–W8 等 | 数量、名称、窗口标识全部可配置；同一时间建议每人只持 1 个主任务 |
| 独立审核员工（可 1 个或多个，按领域配置） | W10 / W11 / W12 或合并审核槽位 | 只读；按任务类型路由 |
| 基线/契约/集成负责人 | W13 | 合并顺序、收口、基线/契约冻结协调 |
| 按需专家：调研员/排障员/修复员/验收测试员 | 按需映射（W15 / W14 / W8 / 可配置） | 不占固定流程；按触发条件人工激活 |

> 该最小集是**调度台角色槽位配置**的最小值，不强制替换 DEVELOPMENT_PLAN 的完整工作室 16 窗口编制；你可以在 `roles.json` 中配置任意数量执行员工、多个审核槽位与按需专家映射。

## 3.6 角色与策略配置

`config/roles.json`（示意）：

```json
{
  "schema_version": "1.2",
  "human_operator": { "display_name": "我" },
  "standing_roles": [
    { "role_id": "pm", "display_name": "项目经理/波次负责人", "window_label": "W0", "prompt_ref": "prompts/W0-项目经理.md", "active": true },
    { "role_id": "dispatch_summary", "display_name": "调度与汇总", "window_label": "W9", "prompt_ref": "prompts/W9-项目秘书-任务调度与提示词工程师.md", "active": true },
    { "role_id": "review_backend", "display_name": "独立审核·后端", "window_label": "W10", "prompt_ref": "prompts/W10-后端审核工程师.md", "active": true },
    { "role_id": "review_frontend", "display_name": "独立审核·前端", "window_label": "W11", "prompt_ref": "prompts/W11-前端审核工程师.md", "active": true },
    { "role_id": "review_ui", "display_name": "独立审核·UI", "window_label": "W12", "prompt_ref": "prompts/W12-UI审核工程师.md", "active": true },
    { "role_id": "baseline_contract_integration", "display_name": "基线/契约/集成负责人", "window_label": "W13", "prompt_ref": "prompts/W13-集成合并工程师.md", "active": true }
  ],
  "executors": [
    { "executor_id": "A", "display_name": "员工 A", "window_label": "W1", "prompt_ref": "prompts/W1-平台底座工程师.md", "active": true }
  ],
  "on_demand_experts": [
    { "expert_id": "researcher", "display_name": "调研员", "window_label": "按需", "prompt_ref": null, "enabled": true },
    { "expert_id": "troubleshooter", "display_name": "排障员", "window_label": "W15", "prompt_ref": "prompts/W15-疑难问题专家.md", "enabled": true },
    { "expert_id": "fixer", "display_name": "修复员", "window_label": "W14", "prompt_ref": "prompts/W14-缺陷修复工程师.md", "enabled": true },
    { "expert_id": "acceptance_tester", "display_name": "验收测试员", "window_label": "W8", "prompt_ref": "prompts/W8-测试与质量工程师.md", "enabled": true }
  ],
  "policy": {
    "max_active_waves": 1,
    "max_preparing_waves": 1,
    "max_parallel_tasks": 3,
    "max_rework_rounds": 2,
    "enforce_task_card_registration": true,
    "require_all_pr_reviews_before_wave_review": true,
    "review_aggregation": "strictest",
    "integration_strategy": "scheme_a_rebase_recheck"
  }
}
```

> 所有字段可由用户修改；`window_label` 只是显示/使用习惯，不限制实际窗口数量。`policy` 可放在 `config/settings.json` 并允许按波次覆盖（见 4.2 WIP 规则）。

---

# 第四章：数据对象与状态机

## 4.1 核心对象

| 对象 | 所在位置 | 关键字段 | 说明 |
|-|-|-|-|
| 波次 Wave | `wave.json` | `wave_id`、`title`、`phase`、`milestone`、`state`、`baseline_ref`、`pm_decision_ref`、`tasks[]`、`pre_dispatch_check`、`summary`、`pr_reviews[]`（按任务聚合的 PR 级审核记录：reviewer、task_key、pr、commit、conclusion、reason_codes[]、issues[]、reviewed_at）、`review`（含 `reviewers[]`/`review_results[]`/`aggregate_conclusion`）、`research[]`、`troubleshoot[]`、`fix[]`、`merge`（MergeRecord）、`closeout`、`retrospective`、`created_at`、`updated_at` | 一次调度运行的主对象；含状态、PR 级审核聚合视图（全部必审 PASS 是 `pending_summary → pending_review` 门禁）、波次审核与收口记录 |
| 输入基线 BaselineManifest | `baseline.json` | `wave_id`、`base_commit`、`doc_versions[]`、`contract_version`、`task_card_versions[]`、`handoff_versions[]`、`updated_at`、`change_log[]` | 不可变输入与变更记录；所有提示词引用其具体 SHA/版本 |
| 任务卡 TaskCard（运行态） | `task.json` | `task_id`、`wave_id`、`task_key`、`repo_task_id`、`repo_task_ref`、`task_type`（`code`/`docs`）、`task_card_version`、`approved_by`、`approved_at`、`approval_ref`、`title`、`goal`、`role_id`、`window_label`、`required_links[]`、`editable_scope[]`、`forbidden[]`、`deliverables[]`、`acceptance[]`、`tests[]`、`stop_conditions[]`、`branch_policy`、`base_commit`、`doc_versions[]`、`contract_version`、`handoff_id`、`prompt_version`、`prompt_status`、`status`、`rework_round`、`fixed_commit_sha`、`required_reviewers[]`、`pr_reviews[]`、`receipts[]`、`dependencies[]` | 必须绑定仓库任务包与输入基线；缺 `repo_task_id`/`repo_task_ref`/`task_card_version` 或 W0 未批准（`approved_by`/`approved_at` 缺失）时仅为草稿，不能进入待分发/标记已发出（D07 默认强制）。`pr_reviews[]` 每项含 `reviewer`、`pr`、`commit`、`conclusion`、`reason_codes[]`、`issues[]`、`reviewed_at` |
| 交接单 Handoff | `03-tasks/{task_key}/prompts/v{n}-handoff.md` | `handoff_id`、`task_id`、`wave_id`、`prompt_version`、`prompt_status`、`content_sha256`、`base_commit`、`doc_versions[]`、`contract_version`、`task_card_version`、`created_at`、`copied_at`、`sent_at` | `status`：`active` / `superseded` / `invalid`；只有 `active` 可复制 |
| 派工前确认 PreDispatchCheck | `02b-pre-dispatch-check.json` | `wave_id`、`check_version`、`checks`（5 项：范围重叠 / 共享契约冻结 / 依赖与串并行 / 分支基准合并顺序禁止范围 / 正式任务包登记与 W0 批准）、`confirmed_by`、`confirmed_at`、`result`、`notes` | 5 项全部通过并人工确认后，波次才可进入 `待分发`；第 5 项核对 `repo_task_id`、`repo_task_ref`、`task_card_version`、`approved_by`、`approved_at`/`approval_ref` |
| 回执 Receipt | `03-tasks/{task_key}/receipts/v{n}-receipt-raw.md` + `.json` | `receipt_id`、`task_id`、`handoff_id`、`wave_id`、`prompt_version`、`base_commit`、`window_label`、`task_type`（`code`/`docs`）、`no_code`（bool）、`no_code_reason`、`status`（`completed`/`partial`/`blocked`）、`branch`、`commit`、`pr`、`changed_files[]`、`tests[]`（每项 `{command, result, summary}`）、`test_exemption_reason`、`acceptance_evidence[]`、`deviations[]`、`unfinished[]`、`risks[]`、`next_steps`、`raw_text`、`validation` | **唯一 schema**：不再使用 `commands[]`；代码任务缺固定 `commit`、`branch` 与 `pr` 均缺、`tests` 或 `acceptance_evidence` → `receipt_incomplete`；文档任务 `task_type=docs`+`no_code=true` 可无 commit，`tests: []` 必须填 `test_exemption_reason`；详见 5.4 |
| 汇总报告 SummaryReport | `04-summary/report-v{n}.md/.json` | `version`、`based_on_receipts[]`、`task_status[]`、`evidence_checks[]`、`open_items[]`、`recommendation` | 由汇总员工产出，人工确认后进入待审核 |
| 审核报告 ReviewReport | `05-review/report-v{n}.md/.json` | `version`、`review_stage`（`wave`）、`reviewers[]`（`{reviewer, required, submitted, scope_tasks, conclusion}`）、`review_results[]`（`{reviewer, task_key, pr, reviewed_commit_shas, conclusion, reason_codes[], issues[], re_review_scope, re_review_only, merge_recommendation, reviewed_at}`）、`conclusion`（单槽位/主审原始结论）、`aggregate_conclusion`（聚合结论）、`aggregated_by`、`aggregated_at`、`aggregation_rule`、`aggregate_reason_codes[]`、`aggregate_issues[]`、`rework_items[]`、`re_review_scope`、`re_review_only`、`merge_recommendation`、`reviewed_commit_shas[]` | **波次审核为多审核员审核**：必须等所有必审槽位提交并记录 `review_results[]`；聚合规则 `BLOCKED > RETURN > CONDITIONAL_PASS > PASS`；任一必审槽位未 PASS，不得 `aggregate_conclusion=PASS`、不得进入收口。审核固定 commit SHA，不审移动分支头 |
| 合并记录 MergeRecord | `10-closure/merge-record.json/.md` | `wave_id`、`merge_order[]`、`entries[]`（`task_key`、`pr`、`original_fixed_sha`、`pr_reviews[]`、`wave_review_ref`、`integrated_base_sha`、`integration_method`、`integrated_commit_sha`、`integration_gates[]`、`integration_review`、`merged_commit_sha`、`main_verification`、`rolled_back`、`notes`）、`merge_conflicts`、`updated_at` | 方案 A：按合并顺序逐个合并；第 1 个合并后的后续任务必须基于最新 `main` 做集成验证/必要 rebase；生成新 SHA 时重跑质量门禁并送独立复审（至少 delta），旧 SHA 审核不能直接用于合并；记录写入 merge-record 与收口记录 |
| 处置包 ActionPacket | `06-rework/`、`07-troubleshoot/`、`08-research/`、`09-fix/`、`10-closure/` | `packet_id`、`kind`（rework/troubleshoot/research/fix/closure/change_notice/receipt_request）、`version`、`target_role`、`source_ref`、`status`、`copied_at`、`sent_at`、内容 | 每类交接包的固定模板见第五章 |
| 状态事件 StatusEvent | `events.jsonl` | `event_id`、`at`、`actor`（固定 `human`）、`object_type`、`object_id`、`action`、`from_state`、`to_state`、`note` | 追加式，不覆盖历史 |
| 复盘指标 Retrospective | `10-closure/retrospective.json/.md` | `wave_id`、`first_pass_review_rate`、`avg_rework_rounds`、`missing_evidence_returns`、`merge_conflicts`、`role_wait_times`、`research_ratio`、`troubleshoot_ratio`、`notes` | 收口时人工确认记录，不做复杂 BI |

## 4.2 波次状态机

| 状态 | 显示名 | 含义 | 允许进入（人工确认动作） |
|-|-|-|-|
| `pending_refine` | 待细化 | 波次已创建，已登记输入基线，等待任务细化员工拆分 | 初始；→ `pending_confirm`（收到 W9 拆分、生成任务卡/交接单、字段校验通过）；→ `cancelled` |
| `pending_confirm` | 待确认（派工前确认） | 任务拆分已完成、任务包已写入仓库并等待 W0 批准证据与派工前确认（草稿状态） | → `pending_dispatch`（5 项确认全部通过并人工确认，含 `repo_task_id`/`repo_task_ref`/`task_card_version` 与 W0 批准证据）；→ `pending_refine`（退回修改拆分）；→ `needs_research`（缺外部依据/契约未决）；→ `cancelled` |
| `pending_dispatch` | 待分发 | 派工前确认已完成，等待你复制交接单并标记“已发出” | → `awaiting_receipt`（任一任务标记已发出）；→ `pending_confirm`（基线/范围/契约变更）；→ `cancelled` |
| `awaiting_receipt` | 已发出·等待回执 | 已复制并标记发出，但未确认员工已开工；**不自动写“执行中”** | → `in_execution`（人工确认员工已开工）；→ `pending_summary`（全部回执齐备且人工确认，可附注跳过执行中）；→ `blocked`；→ `needs_research`；→ `cancelled` |
| `in_execution` | 执行中 | 人工确认至少有任务已开工/波次正在执行 | → `pending_summary`（所有任务当前有效回执齐备 `n/N` 且无回执不完整）；→ `blocked`；→ `needs_research`；→ `cancelled` |
| `pending_summary` | 待汇总 | 有效回执齐备，等待汇总员工报告；可复制汇总提示词 | → `pending_review`（汇总报告已收到并确认，**且所有未取消任务的必审 PR 级审核均已对当前固定 commit SHA 记录 PASS**）；→ `blocked`；→ `cancelled` |
| `pending_review` | 待审核（波次级） | 汇总报告已确认且 PR 级必审全部 PASS，等待多审核员波次审核及聚合；可复制波次审核提示词（固定 commit SHA） | → `approved`（`aggregate_conclusion=PASS`，即所有必审槽位均为 PASS）；→ `needs_rework`（聚合 CONDITIONAL_PASS/RETURN，且未超返工上限）；→ `needs_research`（聚合 BLOCKED + `R-RESEARCH`）；→ `blocked`（聚合 BLOCKED 其他原因/必审槽位缺失待补审）；→ `pending_summary`（人工退回汇总修正）；→ `cancelled` |
| `needs_rework` | 需返工 | 审核退回或附条件返工，等待返工任务回执（新固定 SHA） | → `pending_summary`（返工回执齐备，默认重新汇总）；→ `pending_review`（仅当审核报告 `re_review_only=true`、不涉及汇总修改，且返工任务新 SHA 的必审 PR 级审核均已 PASS）；→ `blocked`/`needs_research`（路由升级）；→ `cancelled` |
| `needs_research` | 待调研 | 存在缺少依据/规范冲突/技术路线未决的问题，等待调研报告 | → `pending_confirm`（调研结论导致范围/契约/任务变化，需重新派工前确认）；→ `pending_dispatch`（无范围/契约变化，仅更新提示词版本）；→ `needs_rework`（结论为按现有契约返工）；→ `blocked`；→ `cancelled` |
| `blocked` | 阻塞 | 存在阻塞任务或审核结论 BLOCKED，等待排障/PM 裁决 | → `needs_rework`（排障建议返工）；→ `pending_dispatch`（重新定义任务/新提示词）；→ `pending_summary`（排障直接产出可计入回执，人工确认）；→ `pending_review`（仅审核侧澄清）；→ `needs_research`；→ `cancelled` |
| `approved` | 审核通过 | 波次审核聚合结论 PASS（所有必审槽位 PASS，或条件已关闭并复审 PASS），等待生成收口/合并包与合并 | → `merged_pending_closeout`（W13 已按方案 A 合并顺序合并到 main，并记录 merge-record）；→ `needs_rework`（收口前发现未关闭问题/集成复审退回，需人工备注）；→ `blocked`；→ `cancelled` |
| `merged_pending_closeout` | 已合并待收口 | 已按方案 A 合并顺序合并到 main（后续任务已基于最新 main 集成验证/必要 rebase，新 SHA 已重跑门禁并独立复审），但尚未完成 main 重跑、回写、归档与复盘 | → `completed`（满足 8.9 全部完成条件并人工确认）；→ `needs_rework`（main/集成验证失败、回写不完整或合并被回退，人工确认）；→ `blocked`（环境/根因不明需排障）；→ `cancelled` |
| `completed` | 已完成 | 收口完成：合并、main 验证、回写、归档、复盘全部完成 | 终态；记录错误仅“修正状态/备注”，不静默回退 |
| `cancelled` | 已取消 | 人工决定停止该波次 | 终态 |

**波次状态规则：**

1. **不自动写“执行中”：** 人工点击“已复制，标记已发出”后波次进入 `awaiting_receipt`（显示“已发出·等待回执”），任务显示“已发出/等待回执”；只有你手动点击“确认员工已开工/确认波次执行中”后，才进入 `in_execution`。未点击确认前，调度台不得把“已发出”显示为“执行中”。
2. `n/N 已回执`：N = 当前波次所有未取消任务数；n = `status == 已回执` 且回执 `prompt_version`/`handoff_id` 匹配当前有效交接单且校验通过（含所有必填字段）的任务数。旧版本回执、校验不完整回执、仅“已复制/已发出/执行中”的任务都不计入 n。
3. **缺关键字段不得进入待汇总：** 只要有任务的最新回执校验为“不完整”，调度台禁止将波次切到 `pending_summary`；必须生成“补交回执提示词”退回原员工（见 5.5），或由人工标记该任务阻塞/取消后再处理。
4. **WIP 限制：** 常设默认最多 1 个活跃波次（active：`awaiting_receipt`、`in_execution`、`pending_summary`、`pending_review`、`needs_rework`、`needs_research`、`blocked`、`approved`、`merged_pending_closeout`）+ 最多 1 个准备波次（preparing：`pending_refine`、`pending_confirm`、`pending_dispatch`）。存在活跃波次时，准备波次不得把任务标记“已发出”进入 `awaiting_receipt`（即未完成当前波次收口前，不默认启动下一波次）。`max_parallel_tasks` 可配置（默认建议 3）；同一波次同时处于已发出/执行中/返工中的任务数不得超过配置值（调度台预警并在超限时要求人工确认）。
5. **返工上限：** 任务 `rework_round` 达到 `max_rework_rounds`（默认 2，可配置）后，再次收到退回时调度台不得生成普通返工包；只能生成排障包、调研包或转项目经理裁决（人工选择），由人工复制发出。
6. 从 `pending_review` 退回 `pending_summary` 或 `needs_rework` 直接去 `pending_review` 仅当审核报告明确 `re_review_only=true` 且汇总报告无需更新时使用，并记录理由。
7. “审核通过”不能直接到“已完成”：必须经过 `merged_pending_closeout` 并满足 8.9 完成定义。
8. 人工误操作可用“修正状态”回到上一个合法状态，必须填写原因并追加事件，不得删除历史事件。
9. **PR 级审核门禁：** 波次从 `pending_summary` 进入 `pending_review` 前（即生成波次审核提示词前），调度台强制校验所有未取消任务的必审 PR 级审核均已在当前固定 `commit SHA` 上记录 `PASS`；缺审、非 PASS 或审核针对旧 SHA 时不得生成波次审核提示词、不得进入 `pending_review`，波次保持 `pending_summary`（显示“待补 PR 级审核”），由 W9 按 `docs/22` §12.3 补审后重新校验。PR 级审核不替代波次审核，波次审核也不重复逐行审代码。
10. **多审核员波次审核聚合：** 波次进入 `pending_review` 后，所有必审波次审核槽位完成并记录 `review_results[]` 才能聚合；任一必审槽位未提交或未 PASS，不得给出 `aggregate_conclusion=PASS`，不得进入收口。聚合按 `BLOCKED > RETURN > CONDITIONAL_PASS > PASS` 取最严；同一审核槽位兼任 PR 审与波次审时两个结论分别记录。
11. **合并与集成（方案 A）：** `approved` 后的合并按合并顺序执行；第一个任务合并后，后续任务必须基于最新 `main` 做集成验证和必要 rebase；若产生新的 commit SHA，必须对新 SHA 重跑质量门禁并送独立审核（至少复审 delta），旧 SHA 的审核不能直接用于合并；新 SHA、集成验证与复审记录写入 `merge-record` 与收口记录。集成/复审失败按 8.9 回退到 `needs_rework`/`blocked`，已合并任务默认保留（main 红灯按 10.16 回退的除外），由 W13 负责重新合并。

## 4.3 任务状态机

| 状态 | 显示名 | 含义 | 允许进入（人工动作） |
|-|-|-|-|
| `pending_confirm` | 待确认（派工前确认） | 任务卡/交接单草稿已生成，等待正式任务包 W0 批准证据与波次派工前确认 5 项通过 | 初始（波次 `待确认`）；→ `pending_dispatch`（5 项确认通过并人工确认）；→ `cancelled` |
| `pending_dispatch` | 待分发 | 派工前确认已通过，交接单 `active` 且字段完整，等待复制/发出 | 来自 `pending_confirm`/`pending_redispatch`；→ `sent`（复制并标记已发出）；→ `pending_redispatch`（基线/任务内容修改）；→ `cancelled` |
| `sent` | 已发出·等待回执 | 已向员工窗口发出当前有效交接单，尚未确认员工开工 | → `in_execution`（人工确认员工已开工）；→ `receipt_received`（直接收到有效回执）；→ `receipt_incomplete`；→ `blocked`；→ `pending_redispatch`；→ `cancelled` |
| `in_execution` | 执行中 | 人工确认该任务已开工 | → `receipt_received`；→ `receipt_incomplete`；→ `blocked`；→ `pending_redispatch`；→ `cancelled` |
| `receipt_received` | 已回执 | 收到当前交接单版本的有效回执，校验通过，计入 n/N；同时等待/已记录 PR 级审核 `pr_reviews[]` | → `needs_rework`（PR 级审核 `RETURN` 或波次级审核退回/条件返工）；→ `blocked`（PR 级 `W14_FIX`/`ESCALATE_W15` 需修复/排障）；→ `researching`（需调研）；→ `completed`（波次收口完成）；→ `pending_redispatch`；→ `cancelled` |
| `receipt_incomplete` | 回执不完整 | 收到回执但缺关键字段/证据/版本不匹配，不计入 n/N | → `receipt_received`（补交回执校验通过）；→ `pending_redispatch`；→ `blocked`；→ `cancelled` |
| `pending_redispatch` | 待重新分发 | 基线/契约/任务内容变化，旧交接单失效；旧回执不计当前进度 | → `sent`（新版本交接单已复制并标记发出）；→ `blocked`；→ `cancelled` |
| `needs_rework` | 需返工 | 审核报告（PR 级或波次级）列出该任务返工项且未超次数上限；可复制返工包 | → `reworking`（返工包已发出）；→ `blocked`；→ `researching`；→ `cancelled` |
| `reworking` | 返工中 | 返工包已发出，等待返工回执（新固定 SHA） | → `receipt_received`（新 SHA 回执校验通过，旧 PR 审核记录标为历史，需重新 PR 级审核）；→ `receipt_incomplete`；→ `blocked`；→ `pending_redispatch`；→ `cancelled` |
| `blocked` | 阻塞 | 任务无法继续/失败/需要排障/超返工上限/PR 级审核升级 W15/集成验证失败；可复制排障包或升级 PM | → `troubleshooting`（排障包已发出）；→ `researching`（调研包已发出）；→ `needs_rework`；→ `pending_redispatch`（重定义任务/新交接单）；→ `cancelled` |
| `troubleshooting` | 排障中 | 排障包已发给排障员，等待诊断/最小修复方案 | → `needs_rework`；→ `pending_redispatch`（重定义任务）；→ `receipt_received`（排障直接产出可验收结果，经人工确认并重新 PR 级审核）；→ `blocked`（再次阻塞，需新版本）；→ `cancelled` |
| `researching` | 调研中 | 调研包已发给调研员，等待调研结论 | → `pending_redispatch`（结论确认后更新提示词）；→ `needs_rework`；→ `blocked`；→ `cancelled` |
| `completed` | 已完成 | 波次收口完成，任务结果已回写 | 终态 |
| `cancelled` | 已取消 | 人工取消该任务 | 终态 |

**任务规则：**

- `已复制` 不单独做任务状态：每条交接单记录 `copied_at`，任务列表显示 `已复制·待发出` 徽标；只有人工点击“已复制，标记已发出”才把状态改为 `sent`，波次进入 `awaiting_receipt`。
- 任务卡/交接单生成后任务先处 `pending_confirm`；只有派工前确认 5 项全部通过、D07 正式任务包已登记并经 W0 批准（`approved_by`/`approved_at`/`approval_ref`）并人工确认进入波次“待分发”后，任务才转 `pending_dispatch`，此时复制按钮才可用。
- 复制按钮只在交接单 `active` 且必填字段齐全、输入基线有效时可用；字段缺失时按钮禁用并列出缺失项（见第五章）。
- 基线变更或任何任务字段（目标、必读链接、可改范围、禁止项、交付物、验收标准、测试、停止条件、分支要求、回执格式、负责人窗口）修改都会使当前交接单 `superseded`，`prompt_version + 1`、生成新 `handoff_id`；若任务此前已 `sent`/`in_execution`/`receipt_received`/`reworking`，自动进入 `pending_redispatch`（人工确认后），旧回执标记 `is_current=false` 并保留为历史。
- 审核只认固定 `commit SHA`：任务回执必须记录实际 `commit`；审核提示词引用该 SHA；修复/返工后必须提交新的 SHA 再复审，不能审核会移动的分支头。
- 返工/修复轮次：`rework_round` 在每次审核退回并生成返工包时递增；达到上限后再次退回不得生成普通返工包，必须进入 `blocked`（排障）、`researching`（调研）或 `转项目经理裁决`（人工确认）。
- **D07 正式任务包门禁（默认强制）：** 任务卡必须保存 `repo_task_id`、`repo_task_ref`（`task_cards/{repo_task_id}.md @ commit/PR`）、`task_card_version`、`approved_by`（必须为 W0）、`approved_at`（可附 `approval_ref`）。缺任一字段或 W0 未批准时任务只能处于草稿/`pending_confirm`，不得进入 `pending_dispatch`、不得复制交接单或标记“已发出”；配置 `policy.enforce_task_card_registration=false` 仅在用户明确否决 D07 后启用，并须在波次记录中注明。
- **PR 级审核记录：** 任务提交 PR 后由 W9 按 `docs/22` §12.3 路由到 `required_reviewers[]`；每个必审槽位对**当前固定 commit SHA** 的 PR 给出结论并记入 `pr_reviews[]`（`reviewer`、`pr`、`commit`、`conclusion`、`reason_codes`、`issues`、`reviewed_at`）。PR 级结论为 `PASS / RETURN / W14_FIX / ESCALATE_W15`；`PASS` 仅对记录的 commit 有效，新 commit 推送后旧 PASS 失效，必须重新审核。任一必审 PR 未 PASS，任务不得进入汇总层波次审核，不得进入收口。
- **集成阶段的新 SHA：** 方案 A 下，后续任务基于最新 `main` 集成/ rebase 后生成的新 commit SHA 必须重跑质量门禁并送独立审核（至少复审 delta）；新 SHA 的 PR 级/集成复审记录写入 `pr_reviews[]`/`merge-record`，旧 SHA 的 PASS 不可用于合并。

## 4.4 提示词版本与失效

| 状态 | 含义 | 是否可复制 |
|-|-|-|
| `active` | 当前生效版本，字段完整且输入基线有效 | 可复制 |
| `superseded` | 因基线/任务/内容修改产生新版本，旧版本只读归档 | 不可复制；历史记录保留 |
| `invalid` | 人工作废、波次取消、模板错误或基线变更影响 | 不可复制；保留原因 |

- 每个交接包（任务细化/派工包、任务交接单、汇总提示词、审核提示词、返工包、排障包、调研包、修复包、收口包、变更通知、补交回执提示词）都带 `version` 与 `content_sha256`；`wave.json`/`task.json`/`baseline.json` 记录当前版本号与 `handoff_id`。
- 版本变化必须生成新文件，不覆盖旧文件；UI 只允许复制 `active`；历史版本可查看但显示“已失效，不可复制”。
- 提示词内容 hash 变化必须由字段变化、模板版本变化或基线变化触发；界面显示变更摘要（哪些字段/文档/契约/commit 改了）。

## 4.5 审核结论、退回原因编码与路由

### 4.5.1 两层审核：PR 级审核先行，波次审核独立复核

| 层级 | 时机 | 审核对象 | 结论枚举 | 记录位置 |
|-|-|-|-|-|
| PR 级审核 | 员工提交分支/PR/回执后，由 W9 按 `docs/22` §12.3 路由；必须在汇总/波次审核前完成 | 每个 PR/任务当前固定 `commit SHA`；按改动类型路由必审槽位（后端 W10、前端逻辑 W11、界面/交互 W11+W12、跨线 W10+W11(+W12)、文档/契约 W0 等） | `PASS` / `RETURN`（退回修改） / `W14_FIX`（需 W14 修复） / `ESCALATE_W15`（升级 W15 疑难） | 任务 `pr_reviews[]`（`reviewer`、`pr`、`commit`、`conclusion`、`reason_codes[]`、`issues[]`、`reviewed_at`） |
| 波次审核 | 汇总报告确认且 PR 级必审全部 PASS 后（`pending_review` 生成波次审核提示词前强制校验） | 汇总层独立复核：所有 PR 审核记录、固定 SHA、回执与汇总、跨任务与集成风险；不重复逐行审代码 | `PASS` / `CONDITIONAL_PASS` / `RETURN` / `BLOCKED` | 波次 `ReviewReport`：`reviewers[]`、`review_results[]`、`aggregate_conclusion`、`aggregated_by` |

**先后与互斥规则（写死）：**

1. 员工提交分支、PR、回执后，W9 按 `docs/22` §12.3 路由 PR 级审核；所需领域审核全部 `PASS` 并把审核记录写入任务 `pr_reviews[]` 与波次汇总视图。
2. 波次审核是汇总层独立复核，核对所有 PR 审核记录、固定 SHA、回执与汇总、跨任务和集成风险，不重复逐行审代码；**PR 审核不能替代波次审核，波次审核也不能替代 PR 审核**。
3. 任一必需 PR 审核未 `PASS`（含缺失、`RETURN`、`W14_FIX`、`ESCALATE_W15`、针对旧 SHA），**不得生成或确认波次 `PASS`，不得进入收口**；波次不得进入 `pending_review` 生成波次审核提示词，保持 `pending_summary` 并显示待补 PR 级审核。
4. 新 commit 推送、返工、修复、或方案 A 集成/rebase 生成新 SHA 后，针对旧 SHA 的 PR 级 `PASS` 失效，必须对新 SHA 重新执行质量门禁与 PR/集成审核。
5. 同一审核槽位兼任 PR 审与波次审时，两个结论**分别记录**：PR 级记入 `pr_reviews[]`，波次级记入 `review_results[]`；不得用一个结论代替另一个。
6. 文档/契约类 PR 的 PR 级审核按 `docs/22` §12.3 由 W0 批准（若附代码，还需相关领域审核），其批准记录同样写入 `pr_reviews[]`（`reviewer: W0`, `conclusion: PASS`）。

### 4.5.2 多审核员波次结论聚合规则

1. **必审槽位清单：** 由任务 `required_reviewers[]` 与波次审核配置生成 `reviewers[]`（`{reviewer, required, submitted, scope_tasks, conclusion}`）。每个必审槽位都必须完成并提交 `review_results[]`；任何必审槽位缺失时，`aggregate_conclusion` 不得为 `PASS`，按 `BLOCKED` 记录并注明“缺少必审槽位，需补审”，由 W9 补审，不计入返工轮次。
2. **多审核员结论冲突：** 按 **`BLOCKED > RETURN > CONDITIONAL_PASS > PASS`** 取最严作为 `aggregate_conclusion`；`aggregate_reason_codes[]`/`aggregate_issues[]` 合并所有非 PASS 结论的原因编码与问题。聚合结论由调度台按规则校验/计算，由主审或 W0 人工确认并写入 `aggregated_by`、`aggregated_at`、`aggregation_rule: "strictest"`。
3. **W0 裁决：** 若 W0 对冲突结论做裁决，必须记录 `adjudicated_by`、`adjudication_reason`；**不得在任一必审槽位未 PASS 时将 `aggregate_conclusion` 改为 PASS**，只能决定按哪类路由处理（返工/排障/调研/退回补审）。
4. **任一必审槽位未 PASS：** 不得给出波次 `PASS`，不得生成或确认收口/合并包，不得进入 `approved`。
5. **聚合输出字段：** `reviewers[]`、`review_results[]`、`aggregate_conclusion`、`aggregated_by`、`aggregated_at`、`aggregation_rule`、`aggregate_reason_codes[]`、`aggregate_issues[]`、`rework_items[]`、`re_review_scope`、`re_review_only`、`merge_recommendation`、`reviewed_commit_shas[]`。

```jsonc
// ReviewReport 结构示意（多审核员聚合）
{
  "version": "v1",
  "review_stage": "wave",
  "reviewers": [
    {"reviewer": "W10", "required": true, "submitted": true, "scope_tasks": ["A", "B"], "conclusion": "PASS"},
    {"reviewer": "W11", "required": true, "submitted": true, "scope_tasks": ["C"], "conclusion": "CONDITIONAL_PASS"}
  ],
  "review_results": [
    {"reviewer": "W10", "task_key": "A", "pr": "PR链接", "reviewed_commit_shas": {"A": "sha-A"}, "conclusion": "PASS", "reason_codes": [], "issues": [], "re_review_scope": "full", "re_review_only": false, "merge_recommendation": "mergeable", "reviewed_at": "2026-12-31T10:00:00+08:00"},
    {"reviewer": "W11", "task_key": "C", "pr": "PR链接", "reviewed_commit_shas": {"C": "sha-C"}, "conclusion": "CONDITIONAL_PASS", "reason_codes": ["R-EVIDENCE"], "issues": [{"severity": "S3", "task_key": "C", "evidence": "缺少截图", "required_fix": "补充截图"}], "re_review_scope": "conditions", "re_review_only": true, "merge_recommendation": "merge_after_fix", "reviewed_at": "2026-12-31T10:05:00+08:00"}
  ],
  "aggregate_conclusion": "CONDITIONAL_PASS",
  "aggregated_by": "主审 W10 / W0",
  "aggregated_at": "2026-12-31T10:10:00+08:00",
  "aggregation_rule": "strictest: BLOCKED > RETURN > CONDITIONAL_PASS > PASS",
  "aggregate_reason_codes": ["R-EVIDENCE"],
  "aggregate_issues": [],
  "rework_items": [],
  "re_review_scope": "conditions",
  "re_review_only": true,
  "merge_recommendation": "merge_after_fix",
  "reviewed_commit_shas": {"A": "sha-A", "B": "sha-B", "C": "sha-C"}
}
```

**退回原因编码（可多选，至少一个，除 PASS 外）：**

| 编码 | 含义 | 默认路由 |
|-|-|-|
| `R-SCOPE` | 范围不符 / 白名单外改动 / 非目标 | 原执行员工返工（若原窗口不可用 → 修复员）；超上限 → 排障/PM |
| `R-EVIDENCE` | 验收证据不足 / 缺测试命令或截图 / 自检不完整 | 原执行员工补交/返工；缺回执字段同时走“补交回执” |
| `R-TEST` | 构建/类型检查/单测/Lint 失败 | 原执行员工返工；反复失败 → 排障员 |
| `R-CONTRACT` | 契约冲突 / 共享字段/接口/类型/路由未冻结或被擅改 | 基线/契约/集成负责人 + W0 裁决；需改契约 → 先冻结新契约再重新生成提示词；缺依据 → 调研员 |
| `R-ENV` | 环境 / 构建 / 数据库 / 集成异常 | 排障员 |
| `R-ROOTCAUSE` | 根因不明 / 反复失败 / 返工超上限 | 排障员（或 PM 裁决） |
| `R-RESEARCH` | 需求/技术路线缺少依据 / 规范歧义 / 需要外部调研 | 调研员 |

**路由表：**

| 场景 | 路由 | 生成交接包 | 结果位置 |
|-|-|-|-|
| 单任务自身问题（范围、证据、测试、未完成） | 原执行员工 | 返工包 | 任务 `needs_rework` → `reworking` |
| 原窗口不可用 / 跨任务回归 / 合并后修复 / 缺陷修复单 | 修复员 | 修复包（Fix Packet） | 任务 `needs_rework`/`reworking` 或独立修复任务，新 SHA 复审 |
| 反复失败、环境/构建/DB/集成异常、根因不明、返工达上限 | 排障员 | 排障包 | `blocked`/`troubleshooting`；排障只出根因+最小方案 |
| 需求/技术路线缺依据、规范歧义、契约未决需调研 | 调研员 | 调研包 | `needs_research`；结论经 W0/契约负责人确认后落地文档再重生成提示词 |
| 独立验收/证据争议/高风险/阶段门禁 | 验收测试员 | 验收任务（可复用交接单格式） | 输出验收报告/缺陷单，不通过不得收口 |
| PR 级审核 `RETURN` / `W14_FIX` / `ESCALATE_W15` | 原员工返工 / W14 修复 / W15 排障 | 返工包 / 修复包 / 排障包 | 新固定 SHA 后重跑 PR 级审核，旧 PASS 失效 |
| 方案 A 集成/rebase 生成新 SHA | 对应领域审核（或集成复审，至少 delta） | 集成复审/修复包 | `merge-record` 记录新 SHA、门禁与复审；失败回 `needs_rework`/`blocked` |

> 调度台在执行路由时只做规则校验与模板生成：例如 `rework_round >= max_rework_rounds` 时普通返工按钮禁用，必须由人工选择“排障/调研/项目经理裁决”；不自动发送、不自动升级。

---

# 第五章：交接包与提示词规范

## 5.1 通用规则

1. **自包含且可访问：** 每个给员工的交接单必须只靠该交接单 + 所列仓库链接/提交 SHA/关键原文摘录即可工作；不得出现“和上一窗口聊过的”“按你之前看到的”等依赖其他窗口上下文的表述。
2. **禁止只写本地绝对路径：** 目标窗口无法直接读取本地路径时，交接包必须提供可访问的仓库链接、具体 commit SHA、关键原文摘录，或明确的上传/粘贴材料；本地路径只能作为人工操作者参考，不作为员工唯一入口。
3. **引固定版本：** 引用文档必须写“文档路径 + 版本 + commit SHA + 章节 + 原文摘录”；禁止“看最新文档”。输入基线字段必须完整（`base_commit`、`doc_versions`、`contract_version`、`task_card_version`、`handoff_id`、`prompt_version`）。
4. **字段缺失阻止复制：** 任何提示词/交接单生成前必须通过校验；缺必填字段时复制按钮禁用并显示缺失清单（可导出草稿供人工补全，但草稿不可标记已发出）。
5. **有版本：** 每个交接包带版本号、`handoff_id` 与内容哈希；基线/任务内容变化后旧版失效并阻止复制；UI 明确显示“v2 生效 / v1 已失效”。
6. **质量门禁前置：** 交接单必须写明本任务需执行的构建/类型检查/单测/Lint 命令与证据要求；能交 CI 的优先 CI。
7. **停止条件：** 交接单必须有明确停止条件（如出现契约变更、白名单外修改、基线不一致、连续失败超过阈值、依赖缺失时停止并回报）。
8. **窗口复用声明：** 每个独立任务优先使用干净窗口；如复用同一个窗口，交接单开头必须声明新任务 ID、与上一个任务的关系，并要求只以当前任务卡和指定文档为准，避免旧上下文污染。
9. **人工复制文案：** 固定使用“复制给××”“已复制”“已复制，标记已发出”“已收到回执”等表述；不得使用“自动发送”“推送”“对方已读”等误导文案。

## 5.2 任务细化/派工包（给任务细化/派工员工）

**用途：** 波次 `待细化` 时生成；必填：波次 ID、波次决策原文/路径、输入基线、任务数量范围/角色配置、必读文档清单、输出格式（含合并顺序）。

````text
【任务细化/派工包】
你是 {window_label} {role_name}（任务细化/派工员工）。你只负责波次 {wave_id} 的任务拆分与派工交接单，不写业务代码、不审 PR、不合并。

一、波次信息与输入基线
- 波次 ID：{wave_id}；阶段/里程碑：{phase} / {milestone}
- base_commit：{base_commit}
- 文档版本/文档提交 SHA：{doc_versions}
- 契约版本：{contract_version}
- 波次决策：{pm_decision_ref}（全文如下/见仓库 phases/{wave_id}.md）
{pm_decision_text}

二、必读材料（只读以下内容，不要通读整套 docs/）
{required_docs: 文档路径 + 版本 + 章节 + 原文摘录}

三、拆分要求
- 拆成 {min_tasks}–{max_tasks} 个任务（可按依赖调整，必须说明理由），每个任务给波次任务键 A/B/C…（可配置为角色名）。
- 每个任务必须包含：task_id/task_key/repo_task_id/repo_task_ref/task_card_version、handoff_id 建议值、标题、`task_type`（`code`/`docs`）、建议执行窗口/角色、目标、必读链接（仓库链接+commit SHA+章节+摘录，不用本地路径）、允许修改范围（白名单）、禁止修改项、交付物、逐条验收标准、测试/构建/类型检查/Lint 要求、停止条件、分支/提交要求（固定 base_commit、分支命名）、依赖、**必审槽位 `required_reviewers[]`（按 `docs/22` §12.3 路由）**、固定回执格式。
- 每个任务写一段自包含的“任务交接单/提示词”（可直接复制给该执行窗口，不依赖其他窗口上下文；如复用窗口需含复用声明）。
- 同时给出：任务依赖关系与可并行批次、共享契约冻结清单、合并顺序（含 merge order 与理由）、每任务回执模板、仓库任务包编号（如 W1-01）与 `repo_task_ref` 建议、派工前确认要点（**5 项**：范围重叠/共享契约冻结/依赖与串并行/分支基准合并顺序禁止范围/**正式任务包登记与 W0 批准**）。

四、硬约束
- 只依据波次决策与已确认规范；不得扩大范围、不得编造契约或验收、不得要求员工通读全部文档。
- 共享契约（接口/DTO/字段/类型/路由/共享文件）只能在 W0 批准并由契约负责人冻结后写入任务；员工任务不得授权修改未冻结共享契约。
- 任务提示词必须包含 task_id、handoff_id、base_commit、目标、必读链接、可改范围、禁止项、交付物、验收标准、分支/提交要求、回执格式、停止条件、prompt_version；缺项视为不合格，需重做。
- **D07 正式任务包（默认强制）：** 你回传拆分后，必须按 `task_cards/_TEMPLATE.md` 把每个任务写入仓库 `task_cards/{repo_task_id}.md`，取得 W0 批准，并在任务字段/回传 JSON 中提供 `repo_task_id`、`repo_task_ref`（`task_cards/{repo_task_id}.md @ commit/PR`）、`task_card_version`、`approved_by: W0`、`approved_at`、`approval_ref`。缺这些字段或 W0 未批准的任务只是草稿，不能进入 `待分发`，不能标记“已发出”；`policy.enforce_task_card_registration` 默认 `true`，仅在用户明确否决 D07 后才可配置关闭。
- **审核与集成衔接：** 每个任务标明 `required_reviewers[]`（按 `docs/22` §12.3：后端 W10、前端逻辑 W11、界面 W11+W12、跨线 W10+W11(+W12)、文档/契约 W0 批准等）；PR 提交后由你按该清单路由 PR 级审核，审核固定 commit SHA。合并顺序需说明方案 A 集成顺序：按序合并，后续任务基于最新 main 集成验证/必要 rebase，新 SHA 重跑门禁并独立复审（至少 delta）。

五、回传格式（先给下面 JSON 代码块，再给必要说明）
```json
{
  "wave_id": "{wave_id}",
  "baseline": {
    "base_commit": "{base_commit}",
    "doc_versions": ["docs/... @ {sha}"],
    "contract_version": "{contract_version}"
  },
  "summary": "拆分说明",
  "merge_order": ["A", "B", "C"],
  "pre_dispatch_notes": {
    "overlap_check": "...",
    "shared_contracts": ["..."],
    "dependencies": ["..."],
    "forbidden": ["..."],
    "task_card_registration": "repo_task_id + repo_task_ref + task_card_version + W0 approved_by/approved_at/approval_ref"
  },
  "tasks": [
    {
      "task_id": "{wave_id}-A",
      "task_key": "A",
      "repo_task_id": "W1-01",
      "repo_task_ref": "task_cards/W1-01.md @ {commit_or_pr}",
      "task_card_version": "V1.0",
      "approved_by": "W0",
      "approved_at": "YYYY-MM-DDTHH:mm:ss+08:00",
      "approval_ref": "PR/评论链接或 commit SHA",
      "handoff_id": "HD-{wave_id}-A-v1",
      "task_type": "code | docs",
      "title": "...",
      "window_label": "W1",
      "role_slot": "执行员工",
      "goal": "...",
      "required_docs": ["docs/... §... @ {sha}"],
      "editable_scope": ["..."],
      "forbidden": ["..."],
      "deliverables": ["..."],
      "acceptance": ["..."],
      "tests": ["..."],
      "stop_conditions": ["..."],
      "branch_policy": "从 main@{base_commit} 拉 w1/{repo_task_id}-{slug}",
      "dependencies": [],
      "required_reviewers": ["W10"],
      "review_route": ["W10"],
      "prompt": "【任务交接单】...自包含全文...",
      "receipt_template": "【员工回执】..."
    }
  ]
}
```
````

## 5.3 任务交接单 / 任务提示词（给执行员工）

**必填字段（全部满足才允许复制）：** `handoff_id`、task_id、波次、任务键、负责窗口/角色、`task_type`（`code`/`docs`）、`required_reviewers[]`、`prompt_version`、`base_commit`、`doc_versions`、`contract_version`、`task_card_version`、`repo_task_ref`（正式任务包路径@commit/PR）、目标、必读链接（含 commit SHA/摘录或任务包路径）、允许修改范围、禁止修改项、交付物、验收标准、质量门禁命令、分支/提交要求、固定回执格式、停止条件、窗口复用声明（如复用窗口）。正式任务包未经 W0 批准（缺 `approved_by`/`approved_at`）时不得生成/复制交接单。

````text
【任务交接单 {task_id} · handoff {handoff_id} · v{prompt_version}】
你是 {window_label} {role_name}。本次只执行任务 {task_id}（波次 {wave_id}，任务键 {task_key}，仓库任务包 {repo_task_id}）；不要修改其他窗口或其他任务的代码与文档。
仓库唯一事实源：{repo_url} 的 main@{base_commit}；正式任务包：task_cards/{repo_task_id}.md（{repo_task_ref}）。

【窗口复用声明（如适用）】
本任务与上一个任务 {previous_task_id} 的关系：{new/related/none}。如复用窗口：只以本交接单、当前任务卡和所列文档为准，不沿用上一个任务的上下文、结论或未确认假设。

一、输入基线（不可变，过期/变更需停止并报告）
- base_commit：{base_commit}
- 文档版本/文档提交 SHA：{doc_versions}
- 契约版本：{contract_version}
- 任务卡版本：{task_card_version}；正式任务包：{repo_task_ref}；W0 批准：{approved_by} @ {approved_at}（{approval_ref}）
- 任务类型：{task_type}；必审槽位（按 docs/22 §12.3）：{required_reviewers}
- handoff_id：{handoff_id}；prompt_version：{prompt_version}

二、目标
{goal}

三、必读链接与材料（只读这些，不要通读整套 docs/）
{required_links_with_commit_sha_and_excerpts}
（如目标窗口无法访问某链接，以本交接单摘录/粘贴材料为准；不要猜测缺失内容）

四、允许修改范围（白名单）
{editable_scope}

五、禁止修改
{forbidden}
- 通用红线：不改 docs/、CI、验收标准、冻结契约、已合并迁移；不新增未批准依赖；不伪造测试/截图；不把未完成说成完成。

六、交付物
{deliverables}

七、验收标准（逐条可验证）
{acceptance}

八、质量门禁与测试要求（提交前必须提供可复现结果）
{tests}
- 必跑：构建 / 类型检查 / 单测 / Lint（按本任务适用项）；能交 CI 的优先由 CI 执行，并附实际命令、结果摘要与日志/截图路径。

九、分支、提交与 PR
{branch_policy}
- 从 main@{base_commit} 拉分支；完成后提交 PR，并在回执中提供固定 commit SHA（审核只审该 SHA；修复后提交新 SHA 再复审）。
- PR 提交后由 W9 按 docs/22 §12.3 路由到必审槽位（{required_reviewers}）做 PR 级审核；必审 PR 级审核全部 PASS 且针对当前固定 SHA 后，才可进入汇总层波次审核；波次审核不替代 PR 级审核。
- 若方案 A 合并阶段需要基于最新 main 集成/rebase 并产生新 commit SHA，新 SHA 必须重跑质量门禁并送独立审核（至少 delta），旧 SHA 的审核不能直接用于合并。

十、固定回执格式（完成后严格按此结构回复，并把同样内容保存为 feedback/{repo_task_id}.md 放入 PR）
{receipt_template}

十一、停止条件（满足任一：停止并回报，不要继续猜测或越界）
{stop_conditions}
- 通用：需要改共享契约/白名单外文件/验收标准；基线或文档与交接单不一致；依赖缺失；同一失败重复且无法定位；需要外部调研；出现安全/数据风险。

十二、偏离与阻塞
- 任何偏离、TODO、stub、未完成项、风险、阻塞必须在回执中如实申报；需要越界或契约缺失时停止并说明，不自行猜测。
- 回执必须使用 `docs/23` §5.4 统一 JSON schema：`tests[]`（不是 `commands[]`）、`task_type`、`no_code`、`test_exemption_reason`（文档任务 `tests: []` 时必填）、`changed_files[]`、`acceptance_evidence[]` 等；代码任务缺固定 commit SHA、测试命令/结果或验收证据一律视为回执不完整。
- 不要等待其他窗口消息；完成后只返回本回执，由人工转交。
````

## 5.4 员工回执（结构化 + 原始文本）

调度台同时保留：① 你粘贴/导入的**原始文本全文**；② 从 JSON 块解析或你手工补全的**结构化回执**。**全系统只有这一套回执 schema：使用 `tests[]`，不再使用 `commands[]`；`task_type`、`no_code`、`test_exemption_reason` 为统一字段。** 固定模板如下（与 `feedback/_TEMPLATE.md` 对齐）：

````text
【员工回执 {task_id} · handoff {handoff_id} · v{prompt_version}】
窗口：{window_label} {role_name}
任务类型：code（代码任务） / docs（纯文档或非代码任务）
状态：completed / partial / blocked
分支：{branch_or_none}
Commit SHA：{fixed_commit_sha_or_none}
PR：{pr_url_or_none}
改动文件：{paths；逐项标明是否在白名单内}
执行的测试/构建命令与结果：{实际命令 + 通过/失败 + 关键输出；不得写“应该通过”}；文档任务不适用时写“无测试（原因：{test_exemption_reason}）”
验收证据：{逐条验收标准 → 证据路径/截图/测试输出/未完成}
偏离项：无 / {逐条：要求 → 实际 → 原因 → 影响 → 建议}
未完成项：无 / {逐条}
风险：无 / {逐条}
下一步建议：{等待审核 / 需要返工 / 需要排障 / 需要调研 / 可合并}

```json
{
  "task_id": "{task_id}",
  "handoff_id": "{handoff_id}",
  "wave_id": "{wave_id}",
  "prompt_version": 1,
  "base_commit": "{base_commit}",
  "window_label": "{window_label}",
  "task_type": "code | docs",
  "no_code": false,
  "no_code_reason": "",
  "status": "completed | partial | blocked",
  "branch": "{branch_or_none}",
  "commit": "{fixed_commit_sha_or_none}",
  "pr": "{pr_url_or_none}",
  "changed_files": ["{path}"],
  "tests": [{"command": "...", "result": "pass | fail", "summary": "..."}],
  "test_exemption_reason": "",
  "acceptance_evidence": [{"criterion": "...", "evidence": "..."}],
  "deviations": [],
  "unfinished": [],
  "risks": [],
  "next_steps": "..."
}
```
````

**回执校验规则（唯一判定，§9.1/§9.4 与实现必须与此一致）：**

1. **基础结构：** JSON 可解析；`task_id`、`handoff_id`、`prompt_version`、`base_commit` 与当前任务/当前有效交接单匹配；`status` 为 `completed` / `partial` / `blocked` 之一；`changed_files` 为非空数组（文档任务填改动文档路径）；`acceptance_evidence` 覆盖任务验收标准且每条 `evidence` 非空。
2. **任务类型：** `task_type` 必须为 `code` 或 `docs`，且与任务卡 `task_type` 一致；缺 `task_type` 时按任务卡类型补全并记录，无法判定则 `receipt_incomplete`。
3. **代码任务（`task_type == "code"`）：**
   - `no_code` 必须为 `false`；
   - **必须提供有效固定 commit SHA**（完整 40 位 SHA；不接受分支名/“最新”/可移动引用）；
   - **必须提供 `branch` 或 `pr` 至少一个非空**；
   - **必须提供至少一条 `tests[]` 记录**，每条包含非空 `command`、`result`（`pass`/`fail`）与 `summary`；`tests: []` 一律判 `receipt_incomplete`，`test_exemption_reason` 不能给代码任务豁免测试；
   - 缺 `commit`、`branch` 与 `pr`（两者皆空）、`tests[]`/测试命令与结果、验收证据之一 → 判 `receipt_incomplete`，**不得用“branch/pr 至少一项有效”或“测试豁免”绕过 commit 要求**。
4. **纯文档/非代码任务（`task_type == "docs"`）：**
   - **必须同时显式声明 `task_type: "docs"` 与 `no_code: true`**（建议填写 `no_code_reason` 说明非代码原因）；允许 `branch`、`commit`、`pr` 为空，但必须提供改动文件/文档路径（`changed_files`）和 `acceptance_evidence`；
   - `tests` 可为 `[]`，但**必须同时填写非空 `test_exemption_reason`**（例如“纯规范文档，无代码与构建/测试步骤”）；`tests: []` 且 `test_exemption_reason` 为空 → 判 `receipt_incomplete`；
   - 若提供了 `tests[]`，每条仍须含 `command`/`result`/`summary`；不得把“无测试”留空或伪造 `pass` 记录。
5. **完成状态与失败证据：** `status == "completed"` 时 `tests[]` 不得含 `result: "fail"`（应如实标 `partial`/`blocked` 并说明）；否则退回更正或按 `receipt_incomplete` 处理。
6. **版本与 SHA：** 旧 `handoff_id`/旧 `prompt_version`/旧 `base_commit` 的回执、针对旧 SHA 的审核记录均不计入当前进度；返工/修复/集成产生新 SHA 后，回执与 `pr_reviews[]` 必须对应新 SHA。
7. **结果：** 缺任一关键字段 → 标记 `receipt_incomplete`，不计入 `n/N`；任务状态变 `receipt_incomplete`，波次不得进入 `pending_summary`；调度台生成“补交回执提示词”。保留原始文本不修改。

## 5.5 补交回执提示词（退回原员工）

**触发：** 回执缺关键字段、验收证据为空、测试结果不可复现、`task_type`/`no_code`/`test_exemption_reason` 缺失或不合法、代码任务缺固定 commit SHA、`handoff_id`/`prompt_version`/`base_commit` 不匹配。给原执行员工，不改变任务范围/验收，仅按 §5.4 统一 schema 补齐回执。

```text
【补交回执提示词 {task_id} · handoff {handoff_id} · v{prompt_version}】
你是 {window_label} {role_name}。你提交的回执未通过调度台校验，不能计入完成；请只补交回执/证据，不扩大范围、不改验收标准。
一、缺失/不合格项（逐条）
{missing_fields_or_evidence}
二、原交接单摘要（基线不可变）
- task_id：{task_id}；handoff_id：{handoff_id}；prompt_version：{prompt_version}；base_commit：{base_commit}
- 分支：{branch}；commit SHA：{commit_sha}
三、要求
按原固定回执格式补交：{receipt_template}
- 如实际未完成或阻塞，请在回执中如实标注 partial/blocked 并说明原因，不得编造证据。
- 回执必须使用统一 schema：`tests[]`（不是 `commands[]`）；代码任务必须提供有效固定 commit SHA、`branch` 或 PR、非空 `tests[]` 与验收证据；文档任务必须 `task_type: "docs"` + `no_code: true`，`tests: []` 时必须填写非空 `test_exemption_reason`。
四、回传
仅返回完整回执；由人工粘贴进调度台并确认。补交回执仍绑定 handoff {handoff_id} v{prompt_version}；若基线已变化，按“待重新分发”处理。
```

## 5.6 汇总提示词（给汇报/汇总员工）

**用途：** 当 `n/N` 全部有效回执到齐，调度台生成给汇总员工（默认 W9 或独立汇总窗口）的提示词。必填：波次 ID、输入基线、任务卡列表、各任务当前版本回执、各任务 `required_reviewers[]` 与 `pr_reviews[]`、仓库引用、汇总报告格式。汇总报告只做核对与建议，**不替代 PR 级审核或波次审核**。

````text
【汇总提示词 {wave_id} · v{version}】
你是 {window_label} {role_name}（汇报/汇总员工）。只做核对与汇总，不写业务代码、不审 PR、不合并。
一、波次：{wave_id}；阶段/里程碑：{phase} / {milestone}；输入基线：base_commit={base_commit}；doc_versions={doc_versions}；contract_version={contract_version}
二、任务卡与回执（均已由人工确认收到）
{for each task: task_key / repo_task_id / task_type / handoff_id / prompt_version / 标题 / 验收标准 / 回执结构化字段 / 回执原文 / 分支/commit SHA/PR 引用 / feedback 路径}
三、PR 级审核记录（按 docs/22 §12.3 路由；必须全部覆盖当前固定 commit SHA）
{for each task: required_reviewers[] / pr_reviews[]（reviewer、PR、commit SHA、conclusion、reason_codes、issues、reviewed_at） / 仍缺失或非 PASS 的槽位}
四、仓库正式记录引用
{repo refs: task_cards/{repo_task_id}.md @ commit/PR、feedback/{repo_task_id}.md、PR links@commit SHA}
五、核对规则（必须执行）
1. 逐条对照任务卡验收标准：只有回执中有明确实现与可复现证据的，才能写“已完成”；不得把“任务卡要求”写成“已完成”。
2. 不得编造或转述未出现的测试命令/输出/截图；发现证据缺失、回执与代码/PR 不一致、偏离未申报，列入“未完成/风险/需返工建议”。
3. 区分“已完成 / 部分完成 / 未完成 / 阻塞”；保留原回执中的 TODO、stub、偏离项、风险、未完成项。
4. **PR 级审核门禁核对：** 逐任务检查 `required_reviewers[]` 是否齐全、每个必审槽位是否有针对当前固定 commit SHA 的 `pr_reviews[]` 且 `conclusion=PASS`；任一缺失/非 PASS/针对旧 SHA，必须在报告中列为“PR 级审核未通过/待补审”，不得建议直接进入波次审核。
5. 你只能建议下一步（提交波次审核 / 先补 PR 级审核 / 哪些任务返工 / 是否排障/调研），不得给出最终审核通过结论。
六、输出（Markdown 报告 + 末尾 JSON 摘要）
1. 波次概览（目标、任务数、n/N、输入基线）
2. 任务完成情况表（任务键、仓库任务包、任务类型、窗口、状态、分支/commit SHA/PR、验收对照、证据是否充分）
3. PR 级审核状态表（任务键、required_reviewers、各槽位结论、是否全部 PASS、缺口）
4. 证据核对结果（逐任务：通过/不足/冲突 + 具体证据）
5. 未完成、TODO、偏离与风险
6. 需人工/项目经理裁决事项
7. 下一步建议（提交波次审核 / 先补 PR 级审核 / 哪些任务返工 / 是否排障/调研）
```json
{ "wave_id": "{wave_id}", "baseline": {"base_commit": "{base_commit}"}, "task_results": [...], "pr_review_gaps": [...], "evidence_gaps": [...], "recommendation": "submit_review | hold_pr_review | rework | troubleshoot | research" }
```
````

## 5.7 审核提示词（支持单审 / 多审 / 主审汇总）

**用途：** 对**固定提交 SHA** 上的任务/PR/波次产物做独立审核。调度台生成时支持两种写法：
- **多审核员（默认，推荐）：** 调度台按 `reviewers[]` 为每个必审槽位生成独立审核提示词（可分别发给 W10 / W11 / W12 / W0 等独立窗口），各自提交 `review_results[]`，再由主审或 W0 聚合为 `aggregate_conclusion`。
- **主审收集分审结果：** 调度台生成一份“主审汇总提示词”给主审（默认 W10 或 W0），主审收集各分审槽位的 `review_results[]` 后汇总；主审不得代填未收到的分审结论。

**PR 级与波次级：** 波次审核提示词仅在 `pending_summary → pending_review` 且所有必审 PR 级审核对当前固定 SHA 全部 PASS 后生成。同一审核槽位若兼任 PR 级与波次级审核，必须分别提交两个结论：PR 级记入任务 `pr_reviews[]`（`PASS / RETURN / W14_FIX / ESCALATE_W15`），波次级记入 `ReviewReport.review_results[]`（`PASS / CONDITIONAL_PASS / RETURN / BLOCKED`）。

**必填字段：** `review_id`、`wave_id`、`review_stage`（`pr` / `wave`）、`task_key` / `wave_id`、`reviewer`、`required`、`reviewed_commit_shas`（task_key → 40 位固定 SHA）、`merge_base`、设计/契约版本、子分类及架构风险摘要、已审版本/证据（report/feedback 路径 + commit SHA）、汇总报告、PR 级审核记录 `pr_reviews[]`、交接单、任务卡、覆盖的验收标准范围、只读约束。

````text
【审核提示词 · {review_stage} · {wave_id} · reviewer {reviewer} · v{prompt_version}】
你是 {reviewer}，独立审核员工（{review_stage} 级审核）。你是只读审核者：只审固定 commit SHA 上的结果，不修改任何文件/代码，不合并分支，不改变验收标准，不运行会改动仓库状态的命令，不接收“口头完成”作为通过依据。
你只审核以下固定提交，不接受移动的分支头：
{task_key: repo_task_id, pr, reviewed_commit_sha (40 位), 分支名（仅参考）}
（主审汇总模式：以下是各分审已提交的 review_results[]；未收到的必须标注缺失，不得代填。）

一、输入基线（只读）
- wave_id：{wave_id}；review_stage：{review_stage}；base_commit：{merge_base}；契约/设计/文档版本：{versions}
- 任务卡与正式任务包：{task_card_links_with_commit_sha}
- 交接单（含 prompt_version、handoff_id）：{handoff_links}
- 回执与 feedback：{receipt_links_with_commit_sha}
- 汇总报告（波次级）：{summary_report}
- PR 级审核记录（波次级必须核对）：{pr_reviews[]}
- 仓库/PR 链接：{repo_and_pr_links}

二、审核范围（必审槽位：{reviewer}；如为主审，列出所有分审槽位与已提交状态）
{scope: full | delta | conditions；任务键；覆盖的验收标准/设计条款/契约条款}
{如为方案 A 集成/rebase 后的复审：写明 delta 范围、integration_commit_sha、集成验证记录、旧 SHA 审核记录（仅历史，不可直接沿用）}

三、只读审核清单（逐项核验，不重复逐行审代码时说明依据）
1. 范围：是否在允许修改白名单内；有无未申报越界、未批准依赖、擅改 docs/CI/契约/验收标准；文件数是否与允许范围一致。
2. 质量门禁：构建、类型检查、单测、Lint（按适用项）是否在**该固定 SHA** 上有可复现命令与结果；是否优先经 CI；失败是否如实报告。
3. 验收证据：逐条对照任务卡验收标准；证据是否能对应到固定 SHA 的实现/测试/截图/日志；是否存在 TODO/stub 被写成完成。
4. 契约与集成：共享字段/接口/类型/路由/契约是否冻结且未被擅改；跨任务依赖、合并顺序、集成风险（波次级）。
5. 流程与记录：handoff_id/prompt_version/base_commit/回执字段是否与当前有效版本一致；PR 级审核记录是否覆盖全部必审 `required_reviewers[]`、是否针对当前固定 SHA、是否存在非 PASS；D07 正式任务包是否登记且经 W0 批准。
6. PR 级审核：审固定 commit SHA 上的 PR；给结论 `PASS` / `RETURN` / `W14_FIX` / `ESCALATE_W15`。
7. 波次级审核：核对所有 PR 审核记录、固定 SHA、回执与汇总、跨任务和集成风险；不重复逐行审代码；给结论 `PASS` / `CONDITIONAL_PASS` / `RETURN` / `BLOCKED`（不得用 PR 级结论替代波次级结论）。
8. 冲突与缺失：任一必审槽位缺失、未提交、针对旧 SHA 或未 PASS，不得给出 PASS；按最严规则聚合。

四、输出 JSON（同时给 Markdown 摘要）
```json
{
  "review_stage": "pr | wave",
  "reviewer": "{reviewer}",
  "task_key": "{task_key_or_wave}",
  "pr": "{pr_url_or_none}",
  "reviewed_commit_shas": {"{task_key}": "{40位固定SHA}"},
  "merge_base": "{base_commit}",
  "conclusion": "PASS | CONDITIONAL_PASS | RETURN | BLOCKED | W14_FIX | ESCALATE_W15",
  "reason_codes": ["R-SCOPE | R-EVIDENCE | R-TEST | R-CONTRACT | R-ENV | R-ROOTCAUSE | R-RESEARCH"],
  "issues": [{"severity": "S1|S2|S3|S4", "task_key": "...", "file": "...", "commit": "{sha}", "evidence": "...", "required_fix": "..."}],
  "reviewed_at": "YYYY-MM-DDTHH:mm:ss+08:00",
  "re_review_scope": "full | delta | conditions",
  "re_review_only": false,
  "merge_recommendation": "mergeable | merge_after_fix | do_not_merge",
  "conditions": []
}
```
（PR 级只允许 `PASS / RETURN / W14_FIX / ESCALATE_W15`，波次级只允许 `PASS / CONDITIONAL_PASS / RETURN / BLOCKED`。）

五、聚合（仅波次级；多审核员或主审汇总时填写）
- reviewers[]：每个必审槽位的 reviewer、required、submitted、scope_tasks、conclusion；缺失槽位必须标 submitted=false。
- 聚合规则：`aggregate_conclusion` 按 `BLOCKED > RETURN > CONDITIONAL_PASS > PASS` 取最严；`aggregate_reason_codes[]`/`aggregate_issues[]` 合并所有非 PASS 结果。
- 任一必审槽位未提交/未 PASS：`aggregate_conclusion` 不得为 PASS；缺审按 BLOCKED 记录并注明“缺少必审槽位 X，需补审”，不计入返工轮次。
- `aggregated_by`：主审或 W0；`aggregated_at`；`aggregation_rule: "strictest"`。W0 裁决只决定路由，不得把未全 PASS 的聚合改为 PASS（记录 `adjudicated_by`、`adjudication_reason`）。
- 同一槽位兼任 PR 审与波次审：分别保留两个结论，不合并为一个。

六、规则
- 你是只读的；**不改代码、不合并分支**；不因汇总报告写“完成”而默认通过。
- 审的是固定 SHA，不是会移动的分支头；新 commit 推送后旧 SHA 的 PASS 失效。
- 结论与证据不充分时选更保守的结论；不要猜测缺失文件或链接。
- 只返回审核报告；由人工粘贴进调度台并确认。
````

## 5.8 返工包（按任务）

**触发：** PR 级审核 `RETURN` 或波次级审核 `RETURN` / `CONDITIONAL_PASS` 的返工项（含方案 A 集成/rebase 新 SHA 复审退回），且该任务 `rework_round < max_rework_rounds`；每个任务一个返工包。生成返工包时，原交接单版本标记 `superseded`/历史保留，返工包成为当前交接包，`prompt_version` 递增、生成新 `handoff_id`；回执绑定新版本，且旧 commit SHA 的 `pr_reviews[]` 标记为历史失效，新 SHA 必须重新跑质量门禁并重新 PR 级审核。超上限不得生成普通返工包（见 8.3）。

````text
【返工包 {task_id} · handoff {handoff_id} · v{prompt_version} · 返工第 {rework_round}/{max_rework_rounds} 轮】
你是 {window_label} {role_name}。本次只处理任务 {task_id}（波次 {wave_id}）的返工项，不扩展新范围、不修改审核范围外文件。
一、来源与基线
- 审核来源与层级：{pr | wave}；审核报告：{review_ref}（结论：{conclusion}；原因编码：{reason_codes}）
- 原交接单：{old_handoff_id} / v{old_prompt_version}；仓库任务包：{repo_task_ref}（{repo_task_id} @ {repo_task_ref}，W0 批准 {approved_by} @ {approved_at}）
- base_commit：{base_commit}；contract_version：{contract_version}
二、必须修复的返工项（逐条来自审核报告）
{rework_items: 问题 / 条款或验收条目 / 固定 SHA 证据 / 必须修改 / 复核点}
三、允许修改范围：{editable_scope}
四、禁止事项：{forbidden}；不得顺手重构、不得改验收标准、不得新增未批准范围；需要契约变更先停下报告。
五、分支/提交：{branch_policy}；在原分支追加提交或按仓库规则新建 fix 分支，完成后给出新的固定 commit SHA（复审只认新 SHA）。
六、复审范围：{re_review_scope}；完成后按固定回执格式回复，并更新 feedback/{repo_task_id}.md。
七、固定回执：{receipt_template}
八、停止条件：{stop_conditions}
````

## 5.9 排障包（给排障员）

**触发：** 任务 `blocked`、回执 `blocked`、审核 `BLOCKED` 并编码 `R-ENV`/`R-ROOTCAUSE`、PR 级 `ESCALATE_W15`、返工达到上限、方案 A 集成验证失败且根因不明。给排障员（默认 W15）。要求先诊断，只给根因与最小修复方案；不能修改验收标准，不直接改业务代码或合并；若排障直接产出可验收结果，必须经人工确认并提交新固定 SHA 重新 PR 级审核。

````text
【排障包 {task_id_or_wave} · v{version}】
你是 {window_label} {role_name}（排障员）。只处理下列阻塞/失败问题；先复现与定位，再给出根因、证据与最小修复方案或重排建议。不接常规功能任务、不改验收标准、不直接合并 main。
一、问题对象与基线：波次 {wave_id}；任务 {task_id}；当前状态：{blocked/troubleshooting}；来源：{执行/审核/汇总/返工超限/PR 级 ESCALATE_W15/集成验证失败}；base_commit={base_commit}；相关固定 SHA={commit_shas}
二、现象与证据：{blockers + raw receipt/review issues + 复现步骤 + 日志/测试输出/截图路径 + 已尝试返工轮次}
三、已尝试方案：{attempts + 结果}
四、相关材料：{repo task card, branch/commit/PR, feedback path, 规范条款摘录}
五、期望输出（Markdown + JSON 摘要）
1. 问题复现与根因判断（区分事实/假设/待验证）
2. 已排除方案与证据
3. 最小修复方案（改哪些文件/如何验证）或处置建议：返工重做 / 拆分新任务 / 规范或任务包修订建议（需 W0 批准）
4. 风险与后续验证点
```json
{ "task_id": "{task_id}", "diagnosis": "...", "root_cause": "...", "recommendation": "minimal_fix | rework | split | spec_change", "needs_review": true, "summary": "..." }
```
````

## 5.10 调研包（给调研员）

**触发：** 审核 `BLOCKED` + `R-RESEARCH`，派工前确认发现外部依据/契约未决，或 W0/PM 指定。调研以具体决策问题为单位，不直接改产品代码；结论经 W0 或契约负责人确认后再落地文档/任务包。

````text
【调研包 {question_id} · v{version}】
你是 {window_label} {role_name}（调研员）。只回答下面这个决策问题，为波次 {wave_id} 提供可追溯依据；不写业务代码、不修改产品文件、不绕过决策。
一、决策问题（必须具体、可判定）
{decision_question}
二、背景与约束
- 波次/任务：{wave_id}/{task_id?}；输入基线：base_commit={base_commit}；contract_version={contract_version}
- 已知事实与已读规范摘录：{known_facts / specs_excerpt}
- 约束：{constraints}
三、必须查证的材料（仓库内规范/代码/官方文档/公开资料等）
{research_sources}
四、输出（Markdown 报告 + JSON 摘要）
1. 问题定义与判定标准
2. 已查资料与来源（链接/版本/日期；区分为何可信）
3. 候选方案（至少 2 个）与权衡（成本、风险、兼容性、迁移影响）
4. 推荐结论与理由
5. 对任务拆分/契约/验收/分支/提示词的影响
6. 仍不确定的待确认项（需 W0/契约负责人/用户决策）
```json
{ "question_id": "{question_id}", "recommendation": "...", "confidence": "high|medium|low", "impacts": [...], "open_items": [...] }
```
````

**调研落地规则：** 调研报告只作为决策依据；W0/契约负责人确认后（记录确认人与依据），由 W9 更新相应文档/任务包/契约，再重新生成提示词/交接单并（如范围或契约变化）重新做派工前确认；如更新任务包/契约，须重新登记正式任务包并取得 W0 批准（D07）；调研员不得直接把建议写进产品业务代码，也不得绕过 PR 级/波次级审核。

## 5.11 修复包（给修复员，按需）

**触发：** 原执行窗口不可用、跨任务回归、合并后缺陷、缺陷修复单、PR 级审核 `W14_FIX`、方案 A 集成/rebase 后缺陷。给修复员（默认 W14）。修复员提交新 commit SHA 后必须由独立审核复审（至少复核 delta；若改变功能语义/范围/契约，回 W0/作者并重新走波次审核），旧 SHA 的审核失效；修复员不能审核自己的修复，不能直接合并。

```text
【修复包 {fix_id} · v{version}】
你是 {window_label} {role_name}（修复员）。只修复下列缺陷/回归，不做新功能、不改验收标准、不改共享契约；需要契约/迁移变更时停止并报 W0/契约负责人。
一、来源与基线：波次 {wave_id}；任务 {task_id}；来源 {审核/汇总/合并后/验收}；base_commit={base_commit}；相关固定 SHA={commit_shas}
二、缺陷/回归清单与证据：{bug_items + repro + expected/actual + logs/screenshots}
三、允许修改范围：{editable_scope}
四、禁止事项：{forbidden}；不顺手重构、不扩大范围、不删除/弱化测试。
五、分支/提交：fix/{fix_id}-{slug}；完成后给出新的固定 commit SHA 与回归测试证据；修复记录关联 task_key、handoff_id、原固定 SHA。
六、回执：{receipt_template}（统一 §5.4 schema；代码任务必须有效固定 commit SHA、非空 tests[]、验收证据）
```

## 5.12 变更通知与新版提示词（基线变更）

**触发：** 波次执行中 `main`、文档、契约或任务包发生变化，影响一个或多个任务。由调度台生成给受影响员工/窗口；旧提示词同时标记失效。

```text
【基线变更通知 {wave_id} · v{version}】
本波次输入基线发生变更，你之前的交接单/提示词已失效，不得继续按旧基线执行或提交旧结果。
一、变更内容
- 旧 base_commit：{old_base_commit} → 新 base_commit：{new_base_commit}
- 变更文档/契约：{old_versions → new_versions, commit SHA, 变更摘要}
- 影响任务：{task_keys / old handoff_id / old prompt_version}；旧固定 SHA：{old_commit_shas}（旧 `pr_reviews[]` 标历史失效）
二、处置要求
1. 停止按旧交接单继续工作；如已有改动，回报原分支/commit SHA 与完成度，不要覆盖或强推。
2. 新交接单见下方/附件：{new_handoff_id} / v{new_prompt_version}；只按新交接单与当前任务卡执行。
3. 旧回执仅归档，不计入当前 n/N；旧 SHA 的 PR 级审核 `PASS` 失效，必须对新固定 SHA 重跑质量门禁与 PR 级审核；如已完成部分仍有效，请在新交接单下重新提交回执并证明与旧改动关系。
4. 若变更涉及任务包/契约：先重新登记正式任务包并获 W0 批准（D07），再生成新版交接单；旧提示词一律标记已失效，只能复制当前有效版本。
三、新交接单摘要
{new_handoff_summary}
```

## 5.13 派工前确认清单（`pending_confirm` 门禁）

在任务拆分完成后、进入 `待分发` 前，由项目经理或基线/契约/集成负责人（可共同）检查并人工确认以下 **5 项**，结果写入 `02b-pre-dispatch-check.json`：

| 检查项 | 必须确认的内容 | 不通过处理 |
|-|-|-|
| 1. 修改范围重叠 | 各任务 `editable_scope` 无未授权重叠；共享文件/目录归属明确 | 退回 W9 调整拆分，波次回 `待细化` |
| 2. 共享契约冻结 | 共享文件、DB 字段、接口、类型、路由、DTO、枚举已冻结；契约版本记录在 `baseline.json`；共享契约只由契约负责人（经 W0 批准）修改；接口变更须先冻结新契约并重新生成任务提示词 | 未冻结 → 退回 W0/契约负责人，必要时 `needs_research` |
| 3. 依赖与串并行 | 任务依赖、可并行批次、串行顺序明确；无循环依赖 | 退回 W9 调整依赖 |
| 4. 分支/基准/合并顺序/禁止范围 | 每个任务有 `base_commit`、分支命名、禁止修改范围、合并顺序与回滚考虑；方案 A 集成/rebase 规则（合并后后续任务基于最新 main 验证、新 SHA 重跑门禁并独立复审）已写入合并顺序；每个任务已标明 `required_reviewers[]` 与 PR 级审核路由 | 退回 W9 补充 |
| 5. 正式任务包登记与 W0 批准（D07） | 每个任务已写入仓库 `task_cards/{repo_task_id}.md`（`repo_task_ref` 可解析到 commit/PR）；任务卡保存 `repo_task_id`、`repo_task_ref`、`task_card_version`、`approved_by`（必须为 W0）、`approved_at`（或 `approval_ref`）；任务卡状态非草稿 | 退回 W9 补登记或退 W0 批准；只能保持草稿/`pending_confirm`，不得进入 `待分发` |

**门禁规则：** 5 项全部确认通过并填写 `confirmed_by`/`confirmed_at` 后，调度台才允许点击“确认派工前检查通过，进入待分发”；否则波次保持 `pending_confirm`，任务卡只能作为草稿/预览，不能标记“已发出”。该确认是轻量人工 checklist，不做自动检测（P1 可做只读冲突提示）。

## 5.14 收口/合并包（给基线/契约/集成负责人）

**触发：** 波次审核 `aggregate_conclusion == PASS`（所有必审槽位 PASS），或 `CONDITIONAL_PASS` 条件已关闭并复审 PASS；**同时**所有未取消任务的必审 PR 级审核均针对当前固定 commit SHA 记录 `PASS`。审核未通过、条件未关闭、PR 级审核缺失或非 PASS 时，调度台不得生成收口包。默认由基线/契约/集成负责人（W13）执行；不允许各员工自行合并。

**合并与集成规则（方案 A，默认写死；选择理由：每次合并后立即基于最新 `main` 验证，能尽早暴露旧基线看不到的集成问题；同时坚持“审核只认固定 SHA”，集成/rebase 产生的新 SHA 必须重新过门禁与独立复审，避免旧 SHA 的 PASS 被直接带入新提交）：**

1. W13 按 `merge_order` 逐个合并；每次合并前核对：PR 级 `pr_reviews[]` 全部必审槽位 PASS、`reviewed_commit_shas` 等于当前待合并固定 SHA、波次聚合结论 PASS、CI 绿、feedback 与 diff 一致、无越界/未批准契约变更。
2. **合并第 1 个任务后，后续每个任务必须基于最新 `main` 做集成验证和必要 rebase/merge**（`integration_method` 记录 `rebase`/`merge`/`already_based`）。不得直接把基于旧 `base_commit` 的旧 SHA 合并进已前进的 `main`。
3. **如果集成/rebase 产生新的 commit SHA：** 必须对新 SHA **重新执行质量门禁**（构建/类型检查/单测/Lint，能交 CI 的优先 CI）并**送独立审核**（至少复审变更 delta；若改变功能语义/验收/契约，需重新汇总并重新波次审核）；**旧 SHA 的 PR 级/波次级 PASS 不能直接用于合并新 SHA**。新 SHA 的 `pr_reviews[]`（或集成复审记录）、集成验证结果、`integration_commit_sha`、`merged_commit_sha` 写入 `merge-record.json/.md` 与收口记录。
4. **失败处置：** 合并后 `main` 验证失败或集成验证失败时：
   - 若为单任务自身问题或可在当前分支修复：该任务回 `needs_rework`（返工，新 SHA 重跑门禁+独立审核）；波次回 `needs_rework`（需返工）并记录 `rework_reason`；
   - 若为环境/构建/数据库/集成异常或根因不明：任务/波次回 `blocked`（必要时 `troubleshooting` 排障包）；
   - **已合并任务默认保留**（不因后续任务失败而回滚已合并提交）；仅当 `main` 自身红灯且仓库规则要求回退时，由 W13 回退该合并提交并在 `merge-record.entries[].rolled_back=true` 记录回退 commit/原因，对应任务回 `needs_rework`；
   - **重新合并由 W13 负责**：修复后按原 `merge_order` 继续/重新合并，并重新执行集成验证与复审；复审范围为新 SHA 的必需领域审核 + 集成 delta（如冲突/语义/契约/迁移冲突则停下报 W0/作者，不擅自选边）。
5. 审核只认固定 SHA：任何新 SHA 都必须重新走对应门禁与审核；旧 SHA 的结果只作历史记录。

````text
【收口/合并包 {wave_id} · v{version}】
你是 {window_label} {role_name}（基线/契约/集成负责人）。按本包执行合并或收口；你不写新功能、不改业务语义、不放宽门禁、不跳过独立审核。
一、波次与基线：{wave_id}；base_commit={base_commit}；当前 main={current_main_sha}；波次 ReviewReport aggregate_conclusion={aggregate_conclusion}（reviewers[]/review_results[] 已归档）；PR 级审核记录：{pr_reviews_summary}
二、待合并任务、固定 SHA 与合并顺序
{merge_order: task_key / repo_task_id / branch@commit SHA / PR / PR 级必审槽位结论 / 波次审核结论 / 依赖顺序}
三、合并前检查（缺一不合并）
- 所有未取消任务：必审 PR 级审核在**当前固定 commit SHA** 上全部 PASS（`pr_reviews[]` 齐全，reason_codes 为空）；波次审核 `aggregate_conclusion=PASS`（所有必审槽位已提交且 PASS，或条件已关闭并复审 PASS）；同一槽位 PR 审/波次审两结论均有记录。
- CI 全绿（构建/类型检查/单测/Lint 等，可追溯到固定 SHA）；feedback/{repo_task_id}.md 存在且与 diff 一致；无未申报越界；docs/契约变更已获 W0 批准；D07 正式任务包已登记并获 W0 批准；无冲突。
- 若任一必审 PR 审核缺失/非 PASS/针对旧 SHA：停止，不得合并，回 `pending_summary`/`needs_rework` 或退回补审。
四、执行与记录（方案 A）
- 按合并顺序合并；第一个任务合并后，后续任务基于最新 main 做集成验证与必要 rebase/merge；遇语义/契约/迁移冲突立即停止并报告，不擅自选边。
- 集成/rebase 生成新 commit SHA 时：对新 SHA 重跑质量门禁，并送独立审核（至少复审 delta，记录 `integration_review`/新 `pr_reviews[]`）；旧 SHA 的 PASS 不得用于合并；若新 SHA 改变功能语义/验收/契约，停止并报 W0/作者，重新汇总与波次审核。
- 每次合并后在 main 上重新执行关键构建和测试；记录 `integration_method`、`integrated_base_sha`、`integrated_commit_sha`、`integration_gates[]`、`integration_review`、`merged_commit_sha`、`main_verification`、`rolled_back`。
- 若 main 验证失败/集成失败：按 §5.14 第 4 条回 `needs_rework` 或 `blocked`；已合并任务默认保留（main 红灯按规则回退除外，`rolled_back=true`）；由 W13 负责继续/重新合并。
五、输出收口记录（Markdown + JSON）
- `10-closure/merge-record.md` 与 `merge-record.json`：entries（task_key、pr、original_fixed_sha、pr_reviews[]、wave_review_ref、integrated_base_sha、integration_method、integrated_commit_sha、integration_gates[]、integration_review、merged_commit_sha、main_verification、rolled_back、notes）。
- `10-closure/wave-report.md`：wave_id、merged PRs、merge commits（按顺序）、main 验证结果、返工原因与轮次、未合并/阻塞项、回写清单（任务卡/结果文档/决策记录/遗留问题）、遗留问题、后续事项。
- 若失败：记录失败阶段、错误、回退状态、下一状态（needs_rework/blocked）与责任角色（W13 重新合并、返工员工/修复员/排障员）。
````

## 5.15 提示词校验矩阵

| 交接包 | 必填字段（缺失则阻止复制） | 允许生成的状态 |
|-|-|-|
| 任务细化/派工包 | 波次 ID、波次决策、输入基线、必读文档、任务数量/角色配置、任务类型 `task_type`、`required_reviewers[]`、正式任务包编号与 `repo_task_ref`、派工前确认 5 项要点、输出格式（含 merge order 与方案 A 集成顺序） | 波次 `待细化` |
| 任务交接单 | handoff_id、task_id、波次/任务键、窗口/角色、`task_type`、`required_reviewers[]`、prompt_version、base_commit、doc_versions、contract_version、task_card_version、`repo_task_ref`、W0 批准证据（approved_by/approved_at/approval_ref）、目标、必读链接、可改范围、禁止项、交付物、验收标准、质量门禁命令、分支/提交要求、固定回执格式（统一 schema）、停止条件、窗口复用声明（如复用） | 任务 `待分发`/`待重新分发`，且派工前确认 5 项已通过、D07 已批准 |
| 补交回执提示词 | task_id、handoff_id、prompt_version、缺失项清单（含 task_type/no_code/test_exemption_reason/commit/tests/evidence）、原回执统一 schema | 任务 `回执不完整` |
| 汇总提示词 | 波次 ID、输入基线、任务列表、全部当前有效回执、`required_reviewers[]`、`pr_reviews[]`（标注缺失/非 PASS/旧 SHA）、核对规则、输出格式 | 波次 `待汇总`（且无回执不完整） |
| 审核提示词 | 波次 ID、基线、`review_stage`、任务卡/验收、汇总报告、`pr_reviews[]`（波次级）、每个待审对象的固定 commit SHA、`reviewers[]`（多审或主审汇总）、审核输出格式、聚合规则 | PR 级：任务已回执；波次级：波次 `待审核` 且全部必审 PR 级 PASS、汇总确认 |
| 返工包 | task_id、来源审核报告（PR 级/波次级）、reason_codes、返工项、可改范围、禁止项、复审范围、回执统一 schema、新 SHA 要求及新 SHA 需重新 PR 级审核、返工轮次 ≤ 上限 | 任务 `需返工`（波次 `需返工` 或 PR 级退回） |
| 排障包 | 任务/波次 ID、现象/证据、已尝试方案与轮次、相关材料、输出要求、来源（含 PR 级 ESCALATE_W15/集成失败） | 任务 `阻塞` 或返工超限 |
| 调研包 | question_id、决策问题、背景/约束、资料清单、输出格式 | `待调研`/`阻塞·需调研` |
| 修复包 | fix_id、来源（含 PR 级 W14_FIX/集成失败）、缺陷/回归证据、可改范围、禁止项、新 SHA/回归测试要求、独立复审要求（修复员不能审自己） | 按需 |
| 变更通知 | 旧/新基线、变更文档/契约、影响任务、旧 handoff 失效说明、新交接单摘要 | 基线变更登记后 |
| 收口/合并包 | 波次 ID、波次审核聚合 PASS 证明（`reviewers[]`/`review_results[]`/`aggregate_conclusion`）、全部必审 PR 级审核 PASS 记录（按当前固定 SHA）、合并顺序与固定 SHA 清单、方案 A 集成/rebase 与重新复审规则、合并前检查、merge-record/收口记录格式 | 波次 `审核通过`（aggregate_conclusion=PASS，或 CONDITIONAL_PASS 条件已关闭并复审 PASS）且全部必审 PR 级 PASS |

---

# 第六章：界面与交互

## 6.1 信息架构

- **首页 / 波次列表：** 新建波次（登记输入基线、粘贴/导入 W0 波次决策）、波次卡片/表格（波次 ID、标题、阶段、状态、`已回执 n/N`、WIP 类型：活跃/准备、下一步动作、更新时间）、筛选（状态/阶段）。列表顶部显示 WIP 占用：活跃 1/1、准备 1/1（可配置）。
- **波次详情：** 头部（波次 ID、状态步骤条、进度 `n/N`、下一步动作、输入基线摘要）+ 页签/分区：`派工前确认`、`任务卡与交接单`、`交接与回执`、`汇总`、`审核`、`返工/排障/调研/修复`、`收口`、`时间线`。首屏应看到：任务卡列表、每个任务当前有效交接单与复制按钮、回执进度、汇总/审核入口、下一步动作。
- **任务详情抽屉/页：** 字段编辑（带必填校验）、交接单版本列表（active/失效）、复制按钮与复制状态、回执导入/补交回执入口、固定 commit SHA、返工轮次、每任务交接时间线。
- **不采用聊天流：** 不做全局聊天框或消息气泡；可做“每个任务一个交接时间线”（仅记录复制、标记发出、确认开工、收到回执、状态变化、关联报告/版本等人工事件）。

## 6.2 波次详情线框（示意）

```text
┌ 开发调度台 ────────────────────────────────────────────────────────────────┐
│ 波次列表                   │ P0-S1 波次详情                 [待分发]        │
│ + 新建波次                 │ WIP：活跃 1/1 · 准备 0/1                     │
│ ─────────────              │ 输入基线：main@abc1234 · 22号V1.6 · 23号V1.2 · 契约V1   │
│ P0-S1  待分发  1/3         │ 下一步：[复制给 W1（任务 A · v2 生效）]       │
│ P1-S1  待细化  0/2（准备） │ [派工前确认 ✓] [任务卡] [交接与回执] [汇总/审核] │
│                            │ ┌───────────────────────────────────────────┐ │
│                            │ │ [A] W1-01 脚手架   已发出·等待回执 v2 [复制]│ │
│                            │ │ [B] W4-01 AppShell 执行中 v1         [复制]│ │
│                            │ │ [C] W8-01 测试基线 回执不完整 v1 [补交回执]│ │
│                            │ └───────────────────────────────────────────┘ │
│                            │ [汇总] 不可进入：任务 C 回执不完整            │
│                            │ [审核] 未开始（审核对象必须为固定 SHA）       │
│                            │ [交接时间线] 10:02 复制给 W1 → 10:10 标记已发出 → 10:20 收到回执(缺证据) │
└────────────────────────────────────────────────────────────────────────────┘
```

## 6.3 关键交互

| 场景 | 界面元素与文案 | 行为规则 |
|-|-|-|
| 新建波次 | 表单：波次 ID、标题、阶段/里程碑、`base_commit`、文档版本/提交 SHA、契约版本、粘贴 W0 波次决策 | 校验波次 ID 唯一、基线字段必填；初始状态 `待细化`；若已有活跃波次，新波次只能作为准备波次且不得标记发出 |
| 生成任务细化包 | “生成任务细化包”；抽屉展示提示词预览 | 校验波次决策/输入基线；生成 `v1`；按钮“复制给 W9（任务细化）” |
| 粘贴任务细化回执 | “粘贴任务细化/派工回执” + “解析为任务卡” | 解析 JSON；失败可人工修正；保存原文；生成任务卡 A/B/C…（草稿）、交接单、回执模板、合并顺序；校验 W9 回传的 `repo_task_id`/`repo_task_ref`/`task_card_version`/`approved_by=W0`/`approved_at`（D07），缺失的标记“草稿·待 W0 批准”；波次 → `待确认` |
| 派工前确认 | 页签/弹窗 checklist **5 项** + 每项确认人/备注（第 5 项：正式任务包登记与 W0 批准，展示 `repo_task_ref`/`approved_by`/`approved_at`/`approval_ref`） | 5 项全部勾选 + 人工确认后才允许“确认通过，进入待分发”；D07 缺失或 W0 未批准只能保持草稿/`待确认`；不通过可退回 `待细化`、补 W0 批准或转 `待调研` |
| 复制交接单 | 任务卡按钮“复制给 {window_label}” | 仅当交接单 `active`、为当前有效 `prompt_version`、基线有效、字段完整、D07 正式任务包已登记且经 W0 批准、派工前确认 5 项通过且波次 `待分发`/已发出/执行中时可复制；复制记录 `copied_at`，显示“已复制（待发出）”；旧版本/失效提示词不可复制；剪贴板失败时弹出可全选文本 |
| 标记已发出 | 按钮“已复制，标记已发出” | 人工确认弹窗；任务 → `已发出·等待回执`；若波次在 `待分发` → 波次进入 `awaiting_receipt`（显示“已发出·等待回执”，**不自动写“执行中”**）；超过 `max_parallel_tasks` 预警 |
| 确认开工 | 任务按钮“确认员工已开工”；波次头部“确认进入执行中” | 只有你手动确认后，任务 → `执行中`，波次 → `in_execution`；必须有人工确认事件，不自动感知 |
| 收到回执 | “已收到回执” → 弹窗：粘贴原始文本 / 选择 `inbox/{wave_id}` 下文件 | 保留原文；解析 JSON 或手工补全；按 §5.4 唯一校验规则：统一 `tests[]`（不认 `commands[]`）；代码任务须有效固定 commit SHA + branch 或 PR + 非空 tests + 验收证据，文档任务须 `task_type=docs`+`no_code=true` 且 `tests: []` 时 `test_exemption_reason` 非空；完整 → `已回执` 且计入 n/N；缺字段 → `回执不完整` 且生成“补交回执提示词”按钮；波次不得进入 `待汇总` |
| 补交回执 | 任务卡按钮“生成补交回执提示词” | 列出缺失字段；生成提示词；人工复制退回原员工；收到新回执后重新校验 |
| 基线变更 | 顶部“登记基线变更” | 填写旧/新 commit、文档/契约版本、影响任务；生成变更通知与新版交接单，旧版失效；受影响任务 → `待重新分发`；旧回执不计 n/N |
| 汇总 | 当 n/N 全部有效：主按钮“复制汇总提示词给 W9/汇总员工” | 生成汇总提示词；汇总报告回传后点“已收到汇总报告”并确认；生成波次审核提示词前强制校验所有未取消任务的必审 PR 级审核对当前固定 SHA 均为 PASS（`pr_reviews[]` 齐全）；全部 PASS → 波次 → `待审核`；否则保持 `待汇总` 并显示“待补 PR 级审核” |
| 审核 | 按钮“复制审核提示词给 {审核窗口}”（按 `reviewers[]` 分别生成，或“复制主审汇总提示词给主审”） | 必须列出每个待审对象的固定 commit SHA、`review_stage`（PR 级/波次级）、`pr_reviews[]`（波次级）；回传审核报告后按槽位录入 `review_results[]`（reviewer、task_key、reviewed_commit_shas、conclusion、reason_codes、issues），PR 级录 `pr_reviews[]`；波次级按最严规则校验/计算 `aggregate_conclusion`（BLOCKED > RETURN > CONDITIONAL_PASS > PASS），缺失必审槽位按 BLOCKED 并提示补审；人工确认下一步；不允许把未全 PASS 的波次改为 PASS |
| 返工/排障/调研/修复 | 按审核结论与编码显示对应按钮 | 普通返工需 `rework_round < max_rework_rounds`；达到上限只显示“生成排障包/调研包/转 PM 裁决”；生成对应包并人工复制；不自动发送 |
| 收口 | 波次审核 `aggregate_conclusion=PASS`（或条件已关闭并复审 PASS）且所有必审 PR 级 PASS：按钮“生成收口/合并包”；复制给 W13/基线契约集成负责人 | 波次 → `审核通过`；W13 按方案 A 合并并回传 `merge-record`（含每合并一个后续任务基于最新 main 集成验证/必要 rebase、新 SHA 重跑门禁+独立复审记录）后录入并确认 → `已合并待收口`；若集成/ main 验证失败，按 §5.14 回 `needs_rework`/`blocked` 并记录，不得显示“已完成”；收口清单全部完成并确认 → `已完成` |
| 取消/修正 | 菜单“取消波次/任务”“修正状态” | 需填写原因；追加事件；终态不物理删除文件 |

**按钮措辞红线：** 只允许“复制给××”“已复制”“已复制，标记已发出”“已收到回执”“确认已收到汇总报告”“确认审核结论”“确认进入下一步”“生成××包”等；禁止“发送”“推送”“自动分发”“自动通过”“对方已收到”“已读”“已开工（自动）”等让用户误以为系统自动通信/感知的文案。

## 6.4 异常与空状态

- **字段缺失：** 复制按钮禁用，按钮下方列出缺失字段；允许导出草稿但不能标记已发出。
- **基线不一致：** 顶部红色提示“输入基线已变更：任务 A/B 的交接单已失效”；复制只允许新版；旧回执标注“旧版本，不计入进度”。
- **回执不完整：** 任务显示“回执不完整 <缺失项>”；波次“待汇总”按钮禁用并解释“任务 C 回执不完整，需补交或取消”；提供“生成补交回执提示词”。缺失项需按 §5.4 明确指出是 `commit`/`tests[]`/`acceptance_evidence`/`test_exemption_reason` 等哪一项，不笼统提示。
- **D07 未批准：** 任务卡标记“草稿·待 W0 批准（缺 repo_task_ref / approved_by）”；“进入待分发”“复制交接单”“标记已发出”按钮禁用，提示需仓库 `task_cards/{repo_task_id}.md` 已登记且经 W0 批准。
- **PR 级审核未齐/未 PASS：** 波次“复制波次审核提示词”按钮禁用，提示“任务 X 的 PR 级审核未 PASS/缺失（槽位 W10），不得进入波次审核或收口”；提供“复制给 W10（PR 级审核）”或返工/修复/排障入口；旧 SHA 的 PASS 标“历史失效，需按当前 SHA 重审”。
- **波次审核聚合冲突/缺审：** 审核页显示 `aggregate_conclusion` 与逐槽位结论；任一必审槽位未提交或非 PASS 时显示“缺审/最严：BLOCKED（需补审或退回）”，不显示“通过”，收口按钮禁用。
- **集成/ main 验证失败：** 收口页显示失败阶段、日志、影响任务、回退状态（`rolled_back`）；明确回 `needs_rework` 或 `blocked`，已合并任务默认保留；提供“生成返工包/排障包”与“W13 重新合并”提示，不显示已完成。
- **WIP 超限：** 新建准备波次/标记发出时提示“当前已有活跃波次 P0-S1，未收口前不能启动下一波次”；仍允许准备（`待细化/待确认/待分发`）但不允许 `已发出`。
- **本地路径提示：** 若交接单内容出现本地绝对路径且无可访问链接/摘录，复制前警告并要求替换为仓库链接 + commit SHA + 摘录。
- **文件/写入失败：** 明确显示失败路径与原因；不得显示“已保存”；提供重试与导出备份。
- **空波次/无任务：** 显示“尚未生成任务，请先完成任务细化”，不显示虚假 0/0 完成。

---

# 第七章：存储与目录

## 7.1 工作目录结构

调度台使用独立工作目录（不在 Creator OS 产品仓库内，不建议提交进 Git），默认建议 `<用户目录>/CreatorOS-Dispatch/`（路径可配置）：

```text
<调度台工作目录>/
├─ config/
│  ├─ roles.json                 # 角色（帽子）与执行员工/按需专家配置，可变数量
│  └─ settings.json              # 工作目录、端口、WIP/返工上限等策略（可被波次覆盖）
├─ inbox/
│  └─ {wave_id}/                 # 你手动放置待导入的回执/报告文件；不后台监听
├─ waves/
│  └─ {wave_id}/
│     ├─ wave.json               # 波次主记录（状态、任务摘要、引用、收口/复盘）
│     ├─ baseline.json           # 输入基线清单：base_commit/doc_versions/contract_version/task_card_versions/handoff_versions/change_log
│     ├─ events.jsonl            # 人工操作/状态事件追加日志
│     ├─ 01-pm-decision.md       # W0 波次决策原文快照 + 仓库引用 phases/{wave_id}.md
│     ├─ 02-refinement/
│     │  ├─ prompt-v1.md         # 任务细化/派工包
│     │  ├─ response-raw-v1.md   # 你粘贴回来的 W9 原文
│     │  └─ tasks-parsed-v1.json # 解析后的任务结构
│     ├─ 02b-pre-dispatch-check.json / .md   # 派工前确认 5 项（含 D07 正式任务包登记与 W0 批准）与确认人/时间
│     ├─ 03-tasks/
│     │  └─ {task_key}/
│     │     ├─ task.json         # 运行态任务卡 + 状态 + 基线 + 任务类型 + required_reviewers + pr_reviews[] + 返工轮次 + 时间线摘要
│     │     ├─ prompts/
│     │     │  ├─ v1-handoff.md  # 任务交接单/提示词
│     │     │  └─ v1-receipt-template.md
│     │     ├─ pr-reviews/       # PR 级审核记录（按槽位/固定 SHA）
│     │     │  ├─ {reviewer}-{commit_sha}.md
│     │     │  └─ pr-reviews.json
│     │     └─ receipts/
│     │        ├─ v1-receipt-raw.md
│     │        ├─ v1-receipt.json
│     │        └─ v1-receipt-fix-prompt.md   # 补交回执提示词（如有）
│     ├─ 04-summary/
│     │  ├─ prompt-v1.md
│     │  ├─ report-raw-v1.md
│     │  └─ report-v1.md/.json
│     ├─ 05-review/
│     │  ├─ pr/                  # PR 级审核提示词/报告（按槽位）
│     │  ├─ prompt-v1.md         # 波次级（多审核员或主审汇总）
│     │  ├─ report-raw-v1.md
│     │  └─ report-v1.md/.json   # ReviewReport：reviewers[]/review_results[]/aggregate_conclusion
│     ├─ 06-rework/{task_key}-r{n}/
│     │  ├─ rework-packet-v{n}.md
│     │  ├─ receipt-raw-v{n}.md
│     │  └─ receipt-v{n}.json
│     ├─ 07-troubleshoot/{task_key}-v{n}/
│     │  ├─ packet-v{n}.md
│     │  ├─ response-raw-v{n}.md
│     │  └─ report-v{n}.md/.json
│     ├─ 08-research/{question_id}-v{n}/
│     │  ├─ packet-v{n}.md
│     │  ├─ response-raw-v{n}.md
│     │  └─ report-v{n}.md/.json
│     ├─ 09-fix/{fix_id}-v{n}/
│     │  ├─ packet-v{n}.md
│     │  ├─ receipt-raw-v{n}.md
│     │  └─ receipt-v{n}.json
│     ├─ 10-closure/
│     │  ├─ packet-v{n}.md
│     │  ├─ merge-record.md/.json   # 方案 A：按序合并、集成/rebase、新 SHA 复审、main 验证、回退
│     │  ├─ closeout-record.md
│     │  └─ retrospective.json/.md
│     └─ export/
│        ├─ wave-{wave_id}.md
│        └─ wave-{wave_id}.json
└─ backups/                      # 可选：人工备份/归档
```

> 与早期示例目录的关系：`02-refinement` 对应任务拆分，`03-tasks/{task_key}/prompts` 与 `receipts` 对应 prompts/reports（避免 A/B/C 两套重复目录），`06-rework`/`07-troubleshoot`/`08-research`/`09-fix`/`10-closure` 分别承载返工、排障、调研、修复与收口；`02b-pre-dispatch-check` 是 V1.1 新增、V1.2 扩充为 5 项的门禁记录；`pr-reviews/`、`merge-record.json` 为 V1.2 新增的固定 SHA 审核与集成记录。

## 7.2 文件格式与写入规则

- **编码与导出：** 所有文本文件 UTF-8；Markdown 为人类可读原文，JSON 为结构化字段；JSON 不覆盖原始文本。所有对象必须可单独导出或随 `export/wave-{wave_id}.md/.json` 整体导出。
- **原子写入：** 写文件先写临时文件再重命名；`events.jsonl` 追加写入；进程中断后能恢复到最后完整状态。
- **文件命名：** 版本号从 1 递增，旧版本保留，不覆盖；任务键只允许 `[A-Za-z0-9_-]`，波次 ID 只允许 `[A-Za-z0-9_-]`（如 `P0-S1`）。
- **运行态与仓库分离：** 调度台目录不自动写入产品仓库；导出到 `export/` 或你手动复制到仓库。正式任务包、`feedback/`、PR 仍由 W9/W0/员工按仓库流程提交。
- **回执来源：** ① 弹窗粘贴原文；② 手动选择 `inbox/{wave_id}/` 或任意本地文件导入（点击触发，无后台 watch）。导入后归档到 `03-tasks/{task_key}/receipts/`。
- **备份/归档：** 可直接复制整个 `waves/{wave_id}/` 目录作为归档；P1 可提供“导出归档包（zip）”，不改变事实源边界。
- **安全：** 不写 API Key、Token、真实个人数据；若回执含敏感信息，调度台应提示脱敏后再保存；默认仅本机可读，不开启局域网访问。

## 7.3 数据示例（摘要）

```jsonc
// waves/P0-S1/baseline.json（示意）
{
  "schema_version": "1.2",
  "wave_id": "P0-S1",
  "base_commit": "956acf6...full40",
  "doc_versions": [
    {"path": "docs/22-开发实施计划-V1.6.md", "version": "V1.6", "commit": "..."},
    {"path": "docs/23-开发调度台规范-DISPATCH_CONSOLE-V1.2.md", "version": "V1.2", "commit": "..."},
    {"path": "docs/04-数据库设计规范-DATABASE-V1.2.md", "version": "V1.2", "commit": "..."}
  ],
  "contract_version": "contract-2026-12-31-a",
  "task_card_versions": [{"repo_task_id": "W1-01", "version": "V1.0", "commit": "..."}],
  "handoff_versions": [{"task_key": "A", "handoff_id": "HD-P0-S1-A-v1", "prompt_version": 1}],
  "updated_at": "2026-12-31T10:00:00+08:00",
  "change_log": []
}
```

```jsonc
// waves/P0-S1/wave.json（示意）
{
  "schema_version": "1.2",
  "wave_id": "P0-S1",
  "title": "M0 契约冻结与脚手架第 1 波",
  "phase": "P0",
  "milestone": "M0",
  "state": "pending_confirm",
  "baseline_ref": "baseline.json",
  "pm_decision_ref": "phases/P0-S1.md",
  "roles_snapshot": {
    "project_manager": "W0",
    "dispatch_summary": "W9",
    "baseline_contract_integration": "W13",
    "review": ["W10", "W11", "W12"],
    "executors": ["W1", "W4", "W8"],
    "on_demand_experts": ["researcher", "troubleshooter", "fixer", "acceptance_tester"]
  },
  "policy": {
    "max_active_waves": 1,
    "max_preparing_waves": 1,
    "max_parallel_tasks": 3,
    "max_rework_rounds": 2,
    "enforce_task_card_registration": true,
    "require_all_pr_reviews_before_wave_review": true,
    "review_aggregation": "strictest",
    "integration_strategy": "scheme_a_rebase_recheck"
  },
  "pre_dispatch_check": {
    "result": "pending",
    "items": [
      {"id": 1, "name": "修改范围重叠", "confirmed": false, "confirmed_by": null, "confirmed_at": null, "note": ""},
      {"id": 2, "name": "共享契约冻结", "confirmed": false, "confirmed_by": null, "confirmed_at": null, "note": ""},
      {"id": 3, "name": "依赖与串并行", "confirmed": false, "confirmed_by": null, "confirmed_at": null, "note": ""},
      {"id": 4, "name": "分支/基准/合并顺序/禁止范围", "confirmed": false, "confirmed_by": null, "confirmed_at": null, "note": ""},
      {"id": 5, "name": "正式任务包登记与 W0 批准（D07）", "confirmed": false, "confirmed_by": null, "confirmed_at": null, "note": "repo_task_ref/approved_by/approved_at/approval_ref"}
    ]
  },
  "tasks": [
    {
      "task_id": "P0-S1-A",
      "task_key": "A",
      "repo_task_id": "W1-01",
      "repo_task_ref": "task_cards/W1-01.md @ <commit>",
      "task_card_version": "V1.0",
      "approved_by": "W0",
      "approved_at": "2026-12-31T10:00:00+08:00",
      "approval_ref": "<PR/评论链接或 commit SHA>",
      "window_label": "W1",
      "handoff_id": "HD-P0-S1-A-v1",
      "task_type": "code",
      "prompt_version": 1,
      "prompt_status": "active",
      "status": "pending_dispatch",
      "rework_round": 0,
      "dependencies": [],
      "required_reviewers": ["W10"],
      "pr_reviews": []
    }
  ],
  "summary": null,
  "pr_reviews": [],
  "review": null,
  "merge": {"record_ref": "10-closure/merge-record.json", "entries": []},
  "closeout": null,
  "retrospective": null,
  "created_at": "2026-12-31T10:00:00+08:00",
  "updated_at": "2026-12-31T10:30:00+08:00"
}
```

---

# 第八章：异常、路由、质量门禁、WIP 与收口

## 8.1 场景处理总览

| 场景 | 触发条件 | 调度台动作 | 生成交接包 | 状态变化 |
|-|-|-|-|-|
| 正常推进 | 回执齐备且完整；所有必审 PR 级审核已针对当前固定 SHA 记录 PASS | 允许汇总；汇总确认后校验 PR 级门禁，通过后才生成波次审核提示词 | 汇总提示词 → 波次审核提示词（多审核员/主审汇总）→ 聚合 PASS → 收口/合并包 | 按 4.2 逐级人工确认 |
| PR 级审核未 PASS / 缺失 / 针对旧 SHA | 必审槽位未提交、非 PASS、或 commit 变化 | 阻止生成/确认波次审核与收口；显示待补 PR 级审核 | PR 级审核提示词（按 `required_reviewers[]`）/ 返工包 / 修复包 / 排障包 | 任务保持 `receipt_received` 或回 `needs_rework`/`blocked`；波次保持 `pending_summary` |
| 多审核员聚合缺审/冲突 | 必审槽位缺失或结论不一致 | 按最严规则计算 `aggregate_conclusion`；缺审按 BLOCKED 并提示补审；W0 仅可裁决路由 | 补审提示词 / 返工/排障/调研包 | 不得进入 `approved` 或收口 |
| 回执不完整 | 缺字段/证据、JSON 解析失败、版本/基线不匹配、字段/测试结构不符 §5.4 | 按 §5.4 唯一规则标 `receipt_incomplete`（代码任务缺固定 commit/tests/evidence；文档任务缺 `no_code`/`test_exemption_reason` 等），不计 n/N；禁止待汇总 | 补交回执提示词 | 任务 `receipt_incomplete`，波次不得 `pending_summary` |
| 基线/任务内容修改 | 文档/契约/任务包变化或编辑任务字段 | 旧交接单 `superseded`，新版本 `v+1`；旧回执不计当前 | 变更通知 + 新任务交接单 | 已发出/执行中/已回执 → `pending_redispatch`；必要时 `pending_confirm` |
| 审核 RETURN / CONDITIONAL_PASS | PR 级 `RETURN` 或波次级审核退回/附条件 | 按任务拆返工项；受 `max_rework_rounds` 限制；新 SHA 重跑门禁并重新 PR 级审核 | 返工包 | 任务 `needs_rework`；波次 `needs_rework`（波次级返工） |
| 返工超上限 | `rework_round >= max_rework_rounds` 再次退回 | 禁用普通返工包按钮 | 排障包/调研包/转 PM 裁决 | 波次/任务 `blocked` 或 `needs_research` |
| 审核 BLOCKED / PR 级 W14_FIX / ESCALATE_W15 | 阻塞且带原因编码；PR 级需修复/升级 | 按 `R-ENV/R-ROOTCAUSE` → 排障；`R-RESEARCH` → 调研；`R-CONTRACT` → 契约负责人/W0；PR 级 `W14_FIX` → 修复员；`ESCALATE_W15` → 排障员 | 修复包 / 排障包 / 调研包 / 契约变更流程 | `needs_rework` / `blocked` / `needs_research` / `troubleshooting` |
| 原窗口不可用/跨任务回归/合并后修复 | 人工确认 | 生成修复包给修复员 | 修复包 + 新 SHA 复审 | 任务 `needs_rework`/修复流程 |
| 独立验收触发 | 波次/里程碑门禁、证据争议、高风险、用户要求 | 生成验收任务给验收测试员 | 验收任务（复用交接单格式） | 验收报告/缺陷单；未通过不进入收口 |
| 收口 | 波次聚合 PASS（或条件关闭并复审 PASS）且全部必审 PR 级 PASS | 生成收口/合并包；W13 按方案 A 合并，回报 merge-record 与 main 验证结果 | 收口/合并包 | `approved` → `merged_pending_closeout` → `completed`；集成/ main 失败 → `needs_rework` / `blocked` |
| 取消 | 人工取消波次/任务 | 记录原因；保留所有文件与事件 | 无 | `cancelled` |

## 8.2 退回原因编码与路由

按 4.5 编码与路由表执行。调度台在审核报告录入时必须要求至少一个 `reason_codes`（PASS 除外）；`R-CONTRACT`、`R-RESEARCH`、`R-ENV`、`R-ROOTCAUSE` 触发相应交接包生成入口，不得默认一律返工给原员工。PR 级审核结论 `RETURN` / `W14_FIX` / `ESCALATE_W15` 分别路由原员工返工 / 修复员 / 排障员；波次级多审核员结论按 `BLOCKED > RETURN > CONDITIONAL_PASS > PASS` 聚合，任一必审槽位未 PASS 不得进入收口。

## 8.3 返工流程（含上限）

1. 你粘贴审核报告（PR 级 `RETURN` 或波次级 `RETURN`/`CONDITIONAL_PASS`；波次级为聚合结论），至少录入一个 `reason_code` 与每条返工项（任务键 + 问题 + 必须修改 + 复核点）。
2. 若任务 `rework_round < max_rework_rounds`：生成返工包，`rework_round += 1`，原交接单版本标记 `superseded`/历史保留，新 `handoff_id`/`prompt_version` 生效；原固定 SHA 的 `pr_reviews[]` 标为历史失效；复制返工包 → 标记已发出（任务 `reworking`）→ 收回执（新固定 SHA），新 SHA 重跑质量门禁并重新 PR 级审核。
3. 若任务 `rework_round >= max_rework_rounds`：**不得再生成普通返工包**；调度台显示“已达返工上限”，人工选择：`生成排障包`、`生成调研包`、`转项目经理裁决`（记录事件），任务/波次进入 `blocked`/`needs_research`。
4. 全部返工任务回执齐备：默认重新汇总（`pending_summary`），并确认 PR 级必审全部 PASS 后才进入 `pending_review`；仅当审核报告 `re_review_only=true`、不涉及文档/汇总修改且全部必审 PR 级审核已 PASS，可人工确认直接 `pending_review` 并生成复审提示词（注明仅审指定任务/新 commit SHA 与 `re_review_scope`）。
5. 复审仍退回按第 2–3 条重新判断轮次；返工版本递增，不覆盖历史。

## 8.4 修复流程（按需）

1. 触发：原执行窗口不可用、跨任务回归、合并后缺陷、缺陷修复单、PR 级审核 `W14_FIX`、方案 A 集成/rebase 后缺陷；由人工在调度台选择“转修复员”。
2. 生成修复包（5.11），记录 `fix_id`、来源、固定 SHA、允许范围；复制给修复员（默认 W14）。
3. 修复员提交 `fix/*` 分支和新 commit SHA + 回归测试；调度台记录新 SHA，按 `required_reviewers[]` 送独立审核（至少复审 delta；修复员不能审核自己的修复）；若新 SHA 改变功能语义/验收/契约，回 W0/作者并重新走汇总与波次审核。
4. 审核通过后由基线/契约/集成负责人（W13）纳入合并顺序/收口，方案 A 下按最新 main 集成验证/必要 rebase 并记录新 SHA；修复员不能直接合并。
5. 同一缺陷最多两次修复尝试（可配置）；两次失败转排障员或项目经理。

## 8.5 排障流程（按需）

1. 触发：任务 `blocked`、回执 `blocked`、审核 `BLOCKED`（`R-ENV`/`R-ROOTCAUSE`）、PR 级 `ESCALATE_W15`、返工超限、环境/构建/DB/集成异常、方案 A 集成验证失败且根因不明。
2. 生成排障包（5.9）给排障员（默认 W15）；复制并标记已发出后任务进入 `troubleshooting`。
3. 排障员只输出根因、证据、已排除方案、最小修复方案或重排建议；不得修改验收标准、不得直接合并。
4. 收到排障报告后，人工选择：返工重做（`needs_rework`）；重新定义任务（`pending_redispatch`）；直接计入回执（仅当有可验收的新 commit SHA/证据且人工确认，并重新 PR 级审核）；转修复员（最小修复）；规范/契约变更（转 W0 批准、W9/W13 更新后再生成提示词并重新走 D07 批准/派工前确认）。
5. 排障报告归档 `07-troubleshoot/{task_key}-vN/`；再次阻塞需新版本排障包并记录轮次。

## 8.6 调研流程（按需）

1. 触发：`needs_research`（审核 `R-RESEARCH`、派工前确认契约/依据未决、W0/PM 指定）。
2. 调研以具体决策问题为单位（`question_id`），生成调研包（5.10）给调研员。
3. 调研员输出：问题、已查资料与来源、候选方案、权衡、推荐、影响、待确认项；不直接改业务代码。
4. 结论经 W0 或契约负责人确认（记录确认人/依据）：需要改规范/契约 → W9 更新文档、契约负责人冻结新版本 → 若范围/契约/任务变化，回到 `pending_confirm` 重新做 5 项派工前确认，并重新登记正式任务包、取得 W0 批准（D07）；仅提示词更新 → 生成新交接单，受影响任务 `pending_redispatch`/`pending_dispatch`；结论为按现有契约返工 → `needs_rework`。调研员不得绕过决策直接写业务代码。
5. 调研报告归档 `08-research/{question_id}-vN/`。

## 8.7 验收测试流程（按需）

1. 触发：波次/里程碑验收门禁、测试证据有争议、高风险 UI/安全/数据/性能、用户明确要求独立验收。
2. 由人工选择验收测试员（默认 W8），提供固定 commit SHA、验收标准、CI 结果与环境说明；生成验收任务/交接单并复制给验收窗口。
3. 验收测试员独立复现构建/类型检查/单测/E2E/走查，输出验收报告：PASS/FAIL、用例、环境、证据、缺陷单；不修改代码、不代替审核签字。
4. FAIL：生成缺陷单转修复员/原员工；通过后才允许进入收口/阶段验收。验收测试员不得对自己实现的任务放行。

## 8.8 质量门禁前置与固定 SHA 审核

1. **每条任务分支必须提供可复现的构建、类型检查、单测或 Lint 结果；** 能交给 CI 的优先由 CI 执行；交接单必须列出适用命令与证据要求，回执必须按 §5.4 统一 schema 附实际命令 (`tests[].command`)、结果 (`tests[].result`/`summary`) 与验收证据路径。代码任务缺固定 commit SHA、测试命令/结果或验收证据一律 `receipt_incomplete`，不计 n/N。文档任务 `tests: []` 时必须填写非空 `test_exemption_reason`。
2. **失败前置：** 编译失败、测试失败、范围越界、契约冲突应尽早暴露（执行员工自检/CI/PR 级审核/审核前置检查）；不得等到最后汇总或收口才处理。
3. **PR 级审核（先行门禁）：** 员工提交分支、PR、回执后，W9 按 `docs/22` §12.3 路由到 `required_reviewers[]`；每个必审槽位在**固定 commit SHA** 上审核并记录 `pr_reviews[]`（`reviewer`、`pr`、`commit`、`conclusion`、`reason_codes`、`issues`、`reviewed_at`）。结论为 `PASS / RETURN / W14_FIX / ESCALATE_W15`。**所有必审 PR 级审核 PASS 并写入任务/波次**后，波次才允许从 `pending_summary` 进入 `pending_review` 生成/确认波次审核提示词；任一缺失、非 PASS 或针对旧 SHA，不得生成/确认波次 PASS，不得进入收口。
4. **固定 SHA 审核：** 审核员工审核的是固定 `commit SHA` 上的结果，不审核会移动的分支头；审核提示词中列出每个待审对象 `branch@commit SHA`；修复/返工/集成 rebase 后必须提交新 SHA 再复审（至少复核 delta，若改变功能语义/验收/契约则重新汇总并波次审核）；旧 SHA 的 `PASS` 失效，只作历史记录；审核报告记录 `reviewed_commit_shas`。
5. **多审核员波次审核：** 波次审核是汇总层独立复核，核对 PR 审核记录、固定 SHA、回执与汇总、跨任务与集成风险，不重复逐行审代码；按 `reviewers[]` 收集 `review_results[]`，按 `BLOCKED > RETURN > CONDITIONAL_PASS > PASS` 最严规则聚合 `aggregate_conclusion`，由 `aggregated_by` 确认；任一必审槽位未提交/未 PASS，聚合不得为 PASS（缺审按 BLOCKED 并注明需补审），不得进入 `approved`/收口。W0 裁决只能决定路由，不能把未全 PASS 改为 PASS。同一审核槽位兼任 PR 审与波次审时，`pr_reviews[]` 与 `review_results[]` 分别记录。
6. **审核只读：** 审核员工不修改代码、不合并、不提交 PR；不得因为汇总报告写“完成”就默认通过；PR 审核不能替代波次审核，波次审核也不能替代 PR 审核。
7. **门禁失败路由：** 测试/构建失败 → 原员工返工；环境/集成异常 → 排障员；契约冲突 → 契约负责人/PM；范围越界 → 退回/按 L2 处理；PR 级 `RETURN` → 原员工；`W14_FIX` → 修复员；`ESCALATE_W15` → 排障员；返工达上限 → 排障/调研/PM 裁决。

## 8.9 收口/合并与“完成”定义

1. `approved`（波次审核 `aggregate_conclusion=PASS`，所有必审槽位 PASS；或 `CONDITIONAL_PASS` 条件已关闭并复审 PASS）后，且所有未取消任务的必审 PR 级审核均对当前固定 SHA 记录 PASS，才生成收口/合并包，交基线/契约/集成负责人（默认 W13）；**员工不得自行合并。**
2. **方案 A（默认写死）：** W13 按收口包中的**合并顺序**逐个合并已通过审核的固定 SHA 到 `main`，每次核对门禁（PR 级必审全 PASS 且针对当前待合并 SHA、波次聚合 PASS、CI 全绿、feedback 与 diff 一致、无未申报越界、docs/契约变更已获 W0 批准、D07 任务包已登记并获 W0 批准、无冲突）。**每合并一个，后续任务必须基于最新 `main` 做集成验证和必要 rebase/merge**；若生成新 commit SHA，必须对新 SHA 重新执行质量门禁并送独立审核（至少复审 delta；若改变功能语义/验收/契约，需重新汇总并重新波次审核），旧 SHA 的审核不能直接用于合并。新 SHA、集成验证和复审记录写入 `10-closure/merge-record.json/.md` 与收口记录。
3. **合并/集成失败处置：** 合并后 `main` 验证失败或集成验证失败时，波次/任务回 `needs_rework`（单任务自身问题或可在当前分支修复）或 `blocked`（环境/构建/数据库/集成异常或根因不明，必要时转 `troubleshooting` 排障包）；**已合并任务默认保留**（仅 `main` 自身红灯按仓库规则回退时，由 W13 回退该合并提交，记录 `rolled_back=true` 及回退 commit/原因，对应任务回 `needs_rework`）；**重新合并由 W13 负责**，按原合并顺序继续/重新合并，并对新 SHA 重新执行集成验证与独立复审（复审范围：新 SHA 必需领域审核 + 集成 delta；冲突/语义/契约/迁移冲突停下报 W0/作者，不擅自选边）。不得以“已合并”代替“已完成”。
4. 合并结果回报后，调度台记录 `merge-record` 并进入 `merged_pending_closeout`（**已合并待收口**）；此时还不算完成。
5. 进入 `completed`（已完成）必须同时满足：
   - 通过审核且全部必审 PR 级审核 PASS 的分支已按指定顺序合并到 `main`（含方案 A 集成/rebase 产生的新 SHA 已重跑门禁并复审通过）；
   - 在 `main` 上重新执行关键构建和测试并通过；
   - 任务卡、结果文档、决策记录、遗留问题全部回写仓库（`task_cards/`、`feedback/`、`phases/` 或指定报告位置）；
   - 波次报告已归档，记录返工原因、未解决项、遗留风险；`merge-record` 已记录每步集成/复审/回退；
   - 复盘指标已填写并人工确认（8.11）；
   - 人工点击“确认收口完成”。
6. 未满足任一项时保持 `merged_pending_closeout`、回 `needs_rework` 或 `blocked`；不得以“已合并”代替“已完成”。

## 8.10 WIP 与波次节奏

1. 默认 `max_active_waves = 1`、`max_preparing_waves = 1`、`max_parallel_tasks = 3`、`max_rework_rounds = 2`；`policy` 还包括 `enforce_task_card_registration: true`（D07，默认强制，仅用户否决后关闭）、`require_all_pr_reviews_before_wave_review: true`、`review_aggregation: "strictest"`、`integration_strategy: "scheme_a_rebase_recheck"`；均可在 `config/settings.json` 或波次 `policy` 覆盖（需记录）。
2. **活跃波次** = `awaiting_receipt` / `in_execution` / `pending_summary` / `pending_review` / `needs_rework` / `needs_research` / `blocked` / `approved` / `merged_pending_closeout`；**准备波次** = `pending_refine` / `pending_confirm` / `pending_dispatch`。
3. 存在活跃波次时，最多允许一个准备波次；**未完成当前波次收口前，不默认启动下一波次**：准备波次可以创建、细化、做派工前确认，但不得标记任务“已发出”进入 `awaiting_receipt`；调度台在此操作时阻止并提示。
4. 首版建议小批量试点（少窗口、少任务），不要一开始铺开大量窗口；人工复制是系统瓶颈。同一波次同时处于已发出/执行中/返工中的任务数超过 `max_parallel_tasks` 时，调度台预警并要求人工二次确认。

## 8.11 轻量复盘指标

每个波次收口时，调度台生成/人工填写 `10-closure/retrospective.json` 与 `.md`，至少记录：

| 指标 | 口径 |
|-|-|
| 一次审核通过率 | 首次提交审核即 `PASS` 的任务数 / 本波次任务总数 |
| 平均返工次数 | 所有任务 `rework_round` 之和 / 任务总数 |
| 缺证据退回次数 | 审核/回执校验因 `R-EVIDENCE` 或 `receipt_incomplete` 退回的次数 |
| 合并冲突次数 | 合并过程中发生的冲突/回退次数 |
| 各角色等待时间 | 各人工交接节点（复制发出→回执、回执→汇总、汇总→审核等）的时间差，可按角色汇总（人工填写或由事件时间戳计算） |
| 调研/排障占比 | 启用调研包/排障包的任务数（或次数） / 任务总数；可分别记录 |
| 备注 | 返工原因、模板/任务拆分改进建议 |

用途：优化任务拆分和提示词模板，不要求复杂 BI/报表系统；指标由人工确认，不作为自动审批依据。

---

# 第九章：P0 / P1 范围与最小可用版本

## 9.1 调度台 P0（MVP，首个可用版本）必须做

1. **波次管理：** 新建波次（波次 ID、标题、阶段/里程碑、输入基线字段、粘贴/导入 W0 波次决策）、波次列表、状态筛选、波次详情、取消/修正状态（带原因事件）；WIP 限制（默认活跃 1/准备 1，可配置）与并发任务数预警。
2. **角色配置：** `roles.json` 可配置常设角色、任意数量执行员工、多个审核槽位、按需专家映射；`policy` 可配 `max_parallel_tasks`、`max_rework_rounds`、`enforce_task_card_registration`、`require_all_pr_reviews_before_wave_review`、`review_aggregation`、`integration_strategy` 等；波次创建时快照配置。
3. **输入基线冻结：** `baseline.json` 记录 `base_commit`、`doc_versions`、`contract_version`、`task_card_versions`、`handoff_versions`；任务交接单引用固定 SHA/版本；支持“登记基线变更”并生成变更通知/新版交接单、旧版失效、受影响任务 `pending_redispatch`；旧 SHA 的 PR 级审核标历史失效。
4. **任务细化与派工前确认（D07）：** 生成任务细化/派工包（校验必填，含 `task_type`/`required_reviewers[]`/`repo_task_ref`）；粘贴/导入回传并解析为任务卡草稿/交接单/回执模板/依赖/合并顺序（方案 A 集成顺序）；校验正式任务包 `repo_task_id`、`repo_task_ref`、`task_card_version`、`approved_by`（W0）、`approved_at`/`approval_ref`；生成派工前确认 checklist **5 项**（第 5 项：正式任务包登记与 W0 批准）；缺 D07 字段或未批准只能草稿，未全部确认前波次不得进入 `待分发`、不得标记发出。
5. **任务卡与交接单：** 字段编辑与必填校验；`handoff_id`/`prompt_version`/基线版本管理；旧版本只读失效；缺字段阻止复制；窗口复用声明；任务包草稿导出（按 `task_cards/_TEMPLATE.md`）；正式任务包以 `task_cards/{repo_task_id}.md` 为准，调度台只保存引用与版本。
6. **人工交接与状态：** “复制给××”（写剪贴板、记录 `copied_at`）、“已复制，标记已发出”（任务 `已发出·等待回执`，波次 `已发出·等待回执`，不自动写执行中）、“确认员工已开工/确认进入执行中”（人工确认后进入执行中）；复制历史；只允许复制当前有效 `prompt_version`；不得自动发送/自动感知。
7. **回执与补交（统一 schema）：** 粘贴原文或选择本地文件导入；保留原始文本 + 解析/手工补全结构化回执；按 §5.4 唯一规则校验：统一 `tests[]`（不再使用 `commands[]`）；代码任务必须有效固定 commit SHA + `branch` 或 PR + 非空 `tests[]`（command/result/summary）+ 验收证据，缺任一 `receipt_incomplete` 不计 `n/N`；文档任务必须 `task_type=docs` + `no_code=true`，`tests: []` 时 `test_exemption_reason` 非空，并改 `changed_files`/验收证据；不完整任务 `回执不完整`、禁止波次 `待汇总`，可生成补交回执提示词退回原员工。
8. **汇总与 PR 级审核门禁：** 全部有效回执齐备后生成汇总提示词；汇总提示词必须携带各任务 `required_reviewers[]`、`pr_reviews[]` 与缺口；粘贴/导入汇总报告；确认汇总后**强制校验**所有未取消任务的必审 PR 级审核均对当前固定 commit SHA 记录 PASS，才允许波次 `pending_summary → pending_review`；否则显示“待补 PR 级审核”并保持 `待汇总`。
9. **PR 级审核记录：** W9 按 `docs/22` §12.3 路由到 `required_reviewers[]`；调度台记录任务/波次 `pr_reviews[]`（reviewer、PR、commit、conclusion、reason_codes、issues、reviewed_at）；PR 级结论 `PASS / RETURN / W14_FIX / ESCALATE_W15`；新 commit SHA 后旧 PASS 失效需重审；PR 审核不得替代波次审核。
10. **波次审核（多审核员聚合）：** 生成波次审核提示词（列出固定 SHA、`pr_reviews[]`、汇总报告；支持按 `reviewers[]` 生成多审核员提示词或“主审收集分审结果”两种写法）；粘贴/导入各槽位 `review_results[]`（reviewer、task_key、reviewed_commit_shas、conclusion、reason_codes、issues）；按 `BLOCKED > RETURN > CONDITIONAL_PASS > PASS` 最严规则校验/计算 `aggregate_conclusion`，记录 `aggregated_by`/`aggregated_at`/`aggregation_rule`；任一必审槽位缺失/未 PASS 不得 PASS/不得进入收口（缺审按 BLOCKED 并提示补审）；同一槽位兼任 PR 审与波次审时两结论分别记录；W0 裁决仅决定路由，不得把未全 PASS 改为 PASS。
11. **返工/排障/调研/修复/验收：** 按 PR 级或波次级结论/编码生成返工包/修复包/排障包/调研包/验收任务；返工包强制 `max_rework_rounds`（超限禁用普通返工并转排障/调研/PM），新固定 SHA 回执后重跑门禁并重新 PR 级审核；记录 PR 级结论映射（RETURN→原员工、W14_FIX→修复员、ESCALATE_W15→排障员）；审核通过后生成收口/合并包；记录合并结果、收口记录与复盘指标。
12. **收口（方案 A）与三态：** 仅在波次聚合 PASS（或条件关闭并复审 PASS）且全部必审 PR 级 PASS 时生成收口/合并包；W13 按合并顺序合并，每合并一个后续任务基于最新 main 集成验证/必要 rebase，新 SHA 重跑质量门禁并送独立审核（至少 delta），旧 SHA PASS 不得直接用于合并；记录 `merge-record`（`integration_base_sha`、`integration_method`、`integrated_commit_sha`、`integration_gates[]`、`integration_review`、`merged_commit_sha`、`main_verification`、`rolled_back`）；区分 `审核通过`、`已合并待收口`、`已完成`；集成/main 验证失败回 `needs_rework` 或 `blocked`，已合并任务默认保留（main 红灯回退记录 `rolled_back=true`），W13 重新合并；收口 checklist 未完成不得 `已完成`。
13. **状态事件与时间线：** 每任务交接时间线（复制、标记发出、确认开工、收到回执、PR 级审核记录、状态变化、关联报告/版本）；`events.jsonl` 追加日志；全量可追溯。
14. **本地存储与导出：** 按第七章目录结构落盘（含 `pr-reviews/`、`merge-record.json`）；原子写入；所有对象/整波次可导出 Markdown 或 JSON；刷新/重启恢复；备份目录说明。
15. **安全与边界：** 仅本地监听；不调用 LLM/外部网络；不自动发消息/不读聊天记录/不连接员工窗口；不自动改仓库；不保存密钥。

## 9.2 调度台 P1（MVP 后增强，延后）

- 本地 SQLite 索引/搜索（可由波次目录重建，不是事实源）；多波次检索、历史归档浏览。
- 可选桌面壳（Tauri 2）封装与系统托盘启动；仍保持同一文件目录存储。
- 提示词版本 diff、模板管理界面；角色合并预设（如 W11+W12 合并、PM+契约负责人微型模式）；按需专家预设。
- `inbox` 文件选择导入增强、导出归档 zip、批量复制/批量标记（仍逐项人工确认）。
- 仓库基线只读检查（手动触发：检查 base_commit/文档 SHA 是否存在、是否有新提交；不自动拉取、不自动写仓库、不后台轮询）。
- 轻量复盘指标自动计算（基于事件时间戳，仍允许人工修正）与趋势图；不做复杂 BI。
- 只读冲突提示、依赖图可视化、常用检查清单模板。

## 9.3 明确延后或不做

- **不做：** 窗口联动、自动读取/发送豆包消息、聊天室/IM、在线状态/心跳/租约、自动领取任务、自动审批、自动触发、自动调用 LLM、自动合并/推送、多用户/权限系统、局域网/公网访问、移动端、自动监测文档/窗口状态。
- **不进入产品：** Creator OS 产品 PRD、14 个一级导航、产品数据库/迁移、IPC 命令、产品安装包均不新增调度台功能；若未来要做“面向用户的内容团队协作”，另立产品需求。

## 9.4 MVP 验收标准

1. 新建 `P0-S1` 波次时必须填写 `base_commit`、文档版本/提交 SHA、契约版本；数据落盘为 `wave.json`、`baseline.json`、`01-pm-decision.md`。
2. **D07 正式任务包门禁：** 粘贴 W9 拆分回传后生成任务卡（草稿）/交接单/合并顺序，波次进入 `待确认`；任务卡保存 `repo_task_id`、`repo_task_ref`、`task_card_version`、`approved_by`（必须为 W0）、`approved_at`（可附 `approval_ref`）；任一缺失或 W0 未批准时只能显示“草稿·待 W0 批准”，无法进入 `待分发`、无法复制交接单/标记“已发出”；派工前确认 checklist 为 **5 项**，第 5 项检查正式任务包登记与 W0 批准；5 项全部确认并填写 `confirmed_by`/`confirmed_at` 后才进入 `待分发`；缺第 5 项时进入 `待分发` 按钮禁用且提示缺失字段。
3. 交接单缺少 `handoff_id`/`base_commit`/`task_type`/`required_reviewers[]`/`repo_task_ref`/W0 批准证据/验收/回执格式/停止条件等必填项时复制按钮禁用并准确列出缺失项；交接单出现本地绝对路径且无可访问链接/摘录时给出警告/阻止。
4. 点击“复制给 W1”出现 `已复制（待发出）`；点击“已复制，标记已发出”后任务与波次显示 `已发出·等待回执`，不自动显示 `执行中`；点击“确认员工已开工”后任务/波次才进入 `执行中`；旧版本/失效提示词不可复制（只可复制当前有效 `prompt_version`）。
5. **统一回执 schema 与校验（单一判定）：** 输入有效回执后 `n/N` 从 `0/3` 递增；系统不识别 `commands[]` 字段（仅认 `tests[]`，每项含 `command`/`result`/`summary`）。
   - 代码任务：缺固定 commit SHA、缺 `branch` 与 `pr`、缺 `tests[]` 或缺少验收证据之一 → `receipt_incomplete`，不计入 n/N；即使 `branch`/`pr` 有效或填了 `test_exemption_reason`，缺 commit 仍判不完整，不能用“至少一项有效”绕过。
   - 文档任务：必须 `task_type: "docs"` + `no_code: true`，允许无 commit；`tests: []` 时必须同时填写非空 `test_exemption_reason`（留空 → `receipt_incomplete`）；必须提供 `changed_files` 与 `acceptance_evidence`。
   - `status: completed` 但 `tests[]` 含 `fail` 时判不完整/退回更正；`receipt_incomplete` 时波次无法进入待汇总，可生成补交回执提示词，补交通过后计入。
6. 修改基线/任务字段或登记文档变更后，旧交接单显示 `已失效` 且不可复制，受影响任务进入 `待重新分发`，旧回执不计入当前 n/N；旧固定 SHA 的 `pr_reviews[]` 标为历史失效，必须对新 SHA 重跑质量门禁并重新 PR 级审核。
7. **PR 级审核先行门禁：** 员工回执后，调度台按 `required_reviewers[]` 显示/记录 PR 级审核；`pr_reviews[]` 含 reviewer、PR、commit、conclusion、reason_codes、issues、reviewed_at；所有必审槽位对当前固定 SHA 均为 `PASS` 前，“复制波次审核提示词/进入待审核”按钮禁用，波次保持 `待汇总` 并显示缺口；任一必审 PR 未 PASS 不得确认波次 PASS、不得生成收口包；同一审核槽位兼任 PR 审与波次审时，`pr_reviews[]` 与 `review_results[]` 两处分别可见。
8. **多审核员波次审核与聚合：** 波次审核提示词支持多审核员（按 `reviewers[]` 分别生成）或主审汇总；每个槽位记录 `review_results[]`（reviewer、task_key、reviewed_commit_shas、conclusion、reason_codes、issues）；审计：三个槽位结论 `PASS / CONDITIONAL_PASS / PASS` 聚合为 `CONDITIONAL_PASS`；`PASS / RETURN / PASS` 聚合为 `RETURN`；任一带 `BLOCKED` 聚合为 `BLOCKED`；任一必审槽位未提交时聚合不得为 `PASS`（按 `BLOCKED` 并提示“缺少必审槽位，需补审”，不计返工轮次）；`aggregate_conclusion` 字段、`aggregated_by`、`aggregated_at`、`aggregation_rule: strictest` 落盘；W0 裁决不改变“未全 PASS 不能 PASS”的结果；审核只读、不改代码、不合并，不因汇总写“完成”而通过。
9. **返工/路由与上限：** `CONDITIONAL_PASS`/`RETURN` 生成返工包；PR 级 `RETURN`/`W14_FIX`/`ESCALATE_W15` 分别路由原员工/修复员/排障员；`BLOCKED + R-RESEARCH` 进入待调研并可生成调研包；`BLOCKED + R-ENV/R-ROOTCAUSE` 生成排障包；返工达到 `max_rework_rounds` 后再退回不能生成普通返工包，只能选择排障/调研/PM 裁决；返工新 SHA 后必须显示“需重新 PR 级审核”，旧 SHA 的 PASS 显示“历史失效”。
10. **状态与收口（方案 A）：** 审核通过后波次为 `审核通过`；仅在波次 `aggregate_conclusion=PASS`（或条件关闭并复审 PASS）且全部必审 PR 级 PASS 时可生成收口/合并包；录入合并结果后为 `已合并待收口`；`merge-record` 记录每步 `original_fixed_sha`、`pr_reviews[]`、`wave_review_ref`、`integrated_base_sha`、`integration_method`、`integrated_commit_sha`、`integration_gates[]`、`integration_review`、`merged_commit_sha`、`main_verification`、`rolled_back`；未完成 main 重跑/回写/归档/复盘时不能进入 `已完成`；全部完成并人工确认后才为 `已完成`，并能导出整波次 Markdown/JSON 与复盘指标。
11. **同基线双任务集成场景（必测）：** 任务 A、B 从同一 `base_commit` 拉分支并各自通过 PR 级审核与波次审核；W13 先合并 A 后，系统必须要求 B 基于最新 `main` 做集成验证和必要 rebase/merge：若 B 产生新 commit SHA，调度台必须显示 B 需对新 SHA 重跑质量门禁并送独立审核（至少复审 delta），B 旧 SHA 的 PASS 不得用于合并；录入新 SHA 的复审 PASS 与集成验证记录后方可合并 B；若 merge-record 显示 B 未重新集成/复审即合并，收口验收判失败。同时验收失败分支：B 集成验证失败时，波次/任务进入 `needs_rework` 或 `blocked`（不显示已完成），A 已合并记录默认保留（`rolled_back=false`），修复后由 W13 重新合并并记录新 SHA。
12. 存在活跃波次时，准备波次不能标记任务发出；活跃波次收口完成（`completed`）前无法启动下一波次。
13. 全程无任何自动发送/AI 调用/外部网络请求；按钮文案符合“复制给×× / 已复制 / 已收到回执”，不出现“已发送/已推送/已读/自动开工”等文案；界面无聊天流。
14. 修改 `roles.json` 执行员工数量（如 3→5）、角色名称、角色合并方式或审核槽位后，新波次按新配置生成任务卡/交接单，代码无写死 A/B/C 数量、固定窗口名或固定审核员；`policy` 中 WIP/返工上限/D07 开关/PR 审核门禁/聚合规则/集成方案修改后生效并记录。
15. 收口时可填写/导出复盘指标：一次审核通过率、平均返工次数、缺证据退回次数、合并冲突次数、各角色等待时间、调研/排障占比；不要求 BI 系统。

---

# 第十章：待确认事项与执行顺序

## 10.1 待确认决策

| 编号 | 待确认事项 | 推荐默认（未确认前按此设计，确认后改文档） |
|-|-|-|
| D01 | 执行员工数量、名称与窗口绑定 | 不写死；`roles.json` 配置 `executors` 数组；默认示例 A/B/C 按任务配置；最小配置 N 可配 1–8 |
| D02 | 角色合并方式与默认常设核心 | 常设核心：W0 项目经理、W9 调度与汇总（任务细化+汇总合并）、W10/W11/W12 独立审核、W13 基线/契约/集成负责人；执行员工数量可配；审核与基线/契约/集成必须独立于执行；微型波次可选合并 PM+细化/PM+契约，默认关闭 |
| D03 | 按需专家映射与激活权限 | 调研员按需独立/可配置；排障员默认 W15；修复员默认 W14；验收测试员默认 W8；由 W0 或人工操作者按条件确认激活，不计入固定波次角色 |
| D04 | 调度台形态 | 推荐首版单机 Web（仅 `127.0.0.1`，浏览器打开）；后续再封装 Tauri 2 桌面壳；不做产品内模块 |
| D05 | 调度台代码与工作目录位置 | 代码独立于 Creator OS 产品 monorepo（独立目录/仓库）；运行态目录独立（默认建议 `<用户目录>/CreatorOS-Dispatch/`，可配置）；不进入产品 `apps/`、`crates/`、不随产品打包 |
| D06 | 波次命名规则 | 默认 `{阶段}-S{序号}`（如 `P0-S1`、`P1-S2`），阶段 P0/P1/P2，关联里程碑 M0–M6；任务键默认 A/B/C 可改角色名，必须绑定仓库任务包 ID（如 W1-01） |
| D07 | 是否强制仓库任务卡先登记、再标记已发出 | **待用户确认；默认按强制实现：** 任务卡必须填 `repo_task_id` + `repo_task_ref`（路径/commit/PR）+ `task_card_version`，且经 W0 批准（记录 `approved_by`、`approved_at`、`approval_ref`），才允许进入待分发/点击“已发出”；作为派工前确认第 5 项与 §9.4 第 2 条；如日后用户否决，可用 `policy.enforce_task_card_registration=false` 关闭并在波次记录说明 |
| D08 | 审核员工配置与多审核员聚合 | 默认按任务类型路由 W10 后端/W11 前端/W12 UI（`required_reviewers[]`）；可配置为一个或多个独立审核槽位；PR 级结论 `PASS/RETURN/W14_FIX/ESCALATE_W15` 记入 `pr_reviews[]`；波次审核每个必审槽位提交 `review_results[]`，按 `BLOCKED > RETURN > CONDITIONAL_PASS > PASS` 最严规则聚合 `aggregate_conclusion`；任一必审槽位缺失/未 PASS 不得 PASS；同一槽位兼任两级审核时两结论分别记录 |
| D09 | 回执采集方式 | 默认支持“粘贴原文” + “点击选择 `inbox/{wave_id}` 或本地文件导入”；不后台监听；导入后归档并保留原始文本 |
| D10 | 默认 WIP、并行任务数、返工上限与集成方案 | 建议 `max_active_waves=1`、`max_preparing_waves=1`、`max_parallel_tasks=3`、`max_rework_rounds=2`；集成方案默认 `integration_strategy: scheme_a_rebase_recheck`（方案 A：逐合并+后续任务基于最新 main 集成/rebase，新 SHA 重跑门禁并独立复审）；可配置并在波次记录 |
| D11 | 派工前确认由谁签字 | 默认由 W0（项目经理）或基线/契约/集成负责人（W13）任一方完成 **5 项**检查并签字（第 5 项 D07 正式任务包登记与 W0 批准需 W0 证据）；涉及契约变更需 W0 批准；是否要求两人同时确认待定 |
| D12 | 基线变更检查方式 | P0 人工登记基线变更 + 手动触发检查；P1 增加只读仓库检查（只提示、不自动改/不后台轮询）；是否允许只读自动提示（非自动改）待定 |

## 10.2 文档生效与下一步执行顺序

1. 你确认 D01–D12（或调整推荐默认；重点确认 D07 默认强制、D08 多审核员聚合、D10 方案 A 集成、D11 五项确认签字）→ 更新本文档状态为正式版并同步 `DEVELOPMENT_PLAN V1.6` / `README`。
2. 按本文档 §9.1 建调度台项目（独立代码位置，按 D05）；先做无 UI 的本地数据模型、基线清单、交接单/回执校验、版本失效与模板渲染测试，再做界面。
3. 用真实 `P0-S1` 波次跑一遍人工流程：W0 写波次决策与基线 → 调度台任务细化包 → W9 返回（写正式任务包 + W0 批准）→ 建任务卡/交接单 → 派工前确认 5 项（含 D07）→ 复制/标记发出 → 确认开工 → 回执/补交（统一 `tests[]` schema）→ PR 提交后 W9 路由 PR 级审核（`pr_reviews[]` 全部必审 PASS）→ 汇总 → 波次审核（多审核员/主审聚合，`aggregate_conclusion`）→ 返工/修复/排障/调研（按需，新 SHA 重审）→ 收口/合并（方案 A：逐合并、后续任务集成/rebase、新 SHA 门禁+独立复审、`merge-record`）→ 已合并待收口 → main 重跑/回写/归档/复盘 → 已完成；全程只由你复制粘贴与确认。
4. 按 §9.4 验收 MVP；未通过前不把调度台用于正式开发派发。

---

# 附录 A：波次审核结论、PR 级审核与原因编码对照

| 场景 | 结论/编码 | 说明 |
|-|-|-|
| PR 级审核（W10/W11/W12/W0 审核单个 PR） | `PASS` / `RETURN` / `W14_FIX` / `ESCALATE_W15` | 按 DEVELOPMENT_PLAN 第 12.3 节路由，固定 commit SHA；结果记入任务 `pr_reviews[]`；全部必审 PASS 才允许进入波次审核 |
| 波次级审核（独立审核员工核对整个波次；可多审核员） | 单槽位 `PASS` / `CONDITIONAL_PASS` / `RETURN` / `BLOCKED` + `reason_codes`；聚合 `aggregate_conclusion` 取最严 | 本规范 4.5；所有必审槽位提交 `review_results[]`，`BLOCKED > RETURN > CONDITIONAL_PASS > PASS` 聚合；聚合 PASS 才生成收口包；缺审按 BLOCKED 并补审；PR 级审核不能替代波次审核 |
| 退回原因编码 | `R-SCOPE` / `R-EVIDENCE` / `R-TEST` / `R-CONTRACT` / `R-ENV` / `R-ROOTCAUSE` / `R-RESEARCH` | 多选；决定路由，不得一律返工给原员工 |
| 集成/合并失败 | 任务/波次 `needs_rework` 或 `blocked`（`rolled_back` 记录回退） | 方案 A：新 SHA 必须重跑质量门禁并独立复审（至少 delta）；已合并任务默认保留（main 红灯回退除外）；W13 负责重新合并与记录 `merge-record` |

# 附录 B：与波次/交接包相关的仓库文件

| 文件 | 作用 | 与调度台关系 |
|-|-|-|
| `phases/{Mx}.md` | 阶段任务书（W0） | 波次的上位输入 |
| `phases/{wave_id}.md` | 波次决策（W0，模板 `phases/_WAVE_TEMPLATE.md`） | 调度台 `01-pm-decision.md` 的仓库事实源；含输入基线 |
| `task_cards/{repo_task_id}.md` | 正式任务包（W9 撰写、W0 批准） | 调度台任务卡的正式版本；交接单绑定 `repo_task_ref`/基线 |
| `feedback/{repo_task_id}.md` | 员工完成反馈/回执（正式记录） | 调度台回执的结构化字段来源（统一 `tests[]` schema）；正式结果仍以仓库/PR 为准 |
| `prompts/W0`、`W9`、`W10–W15`、`W8` 提示词 | 各角色窗口提示词 | 与 `docs/22` 第十章同步；PR 级/波次级审核、D07、方案 A 集成规则以文档为准 |

---

**最终结论：** 开发调度台是单用户、本地运行、人工复制粘贴驱动的**开发协作基础设施**，不是 Creator OS 产品模块；它以“帽子可配置”的角色模型、不可变输入基线、结构化交接单/统一回执、D07 正式任务包登记与 W0 批准、派工前确认 5 项、PR 级审核先行与波次级多审核员最严聚合、质量门禁前置、固定 SHA 审核、方案 A 逐合并+最新 main 集成/rebase 与新 SHA 重新门禁/复审、按退回原因编码路由（返工/修复/排障/调研/验收）、WIP 限制、三态收口（审核通过/已合并待收口/已完成）、窗口上下文隔离与轻量复盘指标，管理“待细化 → 待确认 → 待分发 → 已发出·等待回执 → 执行中 → 待汇总 → 待审核 → 返工/调研/阻塞 → 审核通过 → 已合并待收口 → 已完成”的人工流程。所有正式任务卡、代码、结果和决策仍以 GitHub `main`/PR 为唯一事实源；所有调度台数据可导出 Markdown/JSON。首版（P0）只做本地单机 Web + 文件目录存储 + 模板校验与人工确认，不做任何自动发送、窗口联动、AI 调用或自动流转。
