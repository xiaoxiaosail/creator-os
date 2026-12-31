# 《全量范围映射底表》v1.0（W0 内部底稿，随路线图 v1 发布）

基线：main `6c6c09c`，docs/01–22 冻结版本（见 docs/基线索引.md）。
用途：把全部文档里“要交付的条目”逐条映射到路线图波次，作为《全阶段路线图 v1》的溯源底稿，供抽查；每条必须有落点（某波次）或显式标注（P2 不排期 / 规范约束不产出任务 / 已废止）。

波次代号：S1=P0-S1 底座与内容纵向闭环；S2=P0-S2 平台底座与系统管理；S3=P0-S3 内容主链路；S4=P0-S4 AI 任务与 MCP 基础；S5=P0-S5 P0 收口；P1-1=P1-S1 决策引擎与分析线；P1-2=P1-S2 AI 平台完善；P2-1=P2-S1 稳定化与发布。

---

## A. PRD（02 V1.1）功能模块映射

| PRD 章节 | 功能 | PRD 分级 | 波次 | 主责窗口 | 备注 |
|-|-|-|-|-|-|
| 4.1 工作台 | 今日任务/项目进度/待审核/最近编辑/发布计划/近期表现/通知/运行状态 | P0 | S2 建壳与真实空态；S3 内容态；S4 待审核 AI 态；S5 收口 | W4（W5/W3 供数据） | 发布计划/表现随 P1-1 补 |
| 4.2 账号管理 | 账号 CRUD、平台字典、状态/归档 | P0 | S1 最小（platform_list + 单默认账号）；S2 完整 | W2 | |
| 4.3 全局搜索 | FTS5 关键词搜索（项目/选题/素材/研究/文案/知识库） | P0 | S2 基础（现有实体）；P1-1 补知识库 | W1（FTS 基建）+ W4（命令面板 UI） | |
| 4.4 通知中心 | 通知列表/已读、事件驱动或轮询 | P0 | S2 表与命令就绪；S4 接 AI 审核通知 | W1 + W4 | |
| 5.1 内容项目管理 | 项目 CRUD/归档/阶段/列表视图 | P0 | S1 最小；S2 14 阶段状态机+任务/备注/标签+列表多视图 | W2 + W4 | |
| 5.2 内容项目详情工作台 | 头部、14 阶段条、上下文面板、阶段内容页 | P0 | S1 壳；S3 内容阶段页 | W4（框架）+ W5（内容） | |
| 5.3 内容项目与版本 | 版本化、软删除、关联规则 | P0 | S1 最小（版本不可覆盖）；S2/S3 全量 | W2 | 16 章规则 → 验收条款 |
| 6.1 灵感中心 | 灵感 CRUD、灵感转选题 | P0 | S2 | W2 + W5 | |
| 6.2 选题中心 | 选题 CRUD、选题转项目、选题日历、评估分 `—` | P0 | S2 后端转换；S3 页面 | W2 + W5 | |
| 6.3 脚本中心 | 文案 CRUD/版本/对比/恢复/自动保存/富文本 | P0 | S1 最小版本读写；S3 完整（富文本、对比、恢复、自动保存） | W2 + W5 | 富文本为已批分期偏离至 S3 |
| 6.4 分镜中心 | 分镜/版本/镜头网格/镜头编辑/素材引用 | P0 | S1 最小（版本+镜头）；S3 完整 | W2 + W5 | |
| 6.5 拍摄与剪辑管理 | 制作记录/版本/成片/成本 | P0 | S3 | W2 + W5 | |
| 7.1 素材管理 | storage_roots、导入任务、哈希、位置、标签、缩略图、NAS 离线 | P0 | S2 | W2 + W5 | S1 仅元数据只读（已批偏离） |
| 7.2 素材关联 | 项目/文案/分镜引用素材；AssetPicker | P0 | S3（shot_assets、AssetPicker） | W2 + W5 | |
| 7.3 内容知识实体库 | 知识实体/方法库关联 | P1 | P1-1 | W6 + W7 | |
| 8.1–8.2 研究任务/资料 | 研究任务、资料 CRUD | P0 | S3 | W2 + W5 | |
| 8.3 证据管理 | 证据记录、引用来源 | P0 基础 / P1 完善 | S3 基础；P1-1 完善 | W2 + W5 | PRD 18.2“研究证据管理”为 P1 |
| 8.4 研究报告 | 报告与版本、核查状态、审核 | P0 基础 / P1 完善 | S3 基础；P1-1 完善 | W2 + W5 | |
| 9.1–9.4 内容质量评估（评分） | 5 套模型、动态评分、运行/对比/人工调整 | P1 | P1-1（P0 仅表预留） | W6 + W7 | W16 立项前必须启用 |
| 10.1–10.6 内容表现预测 | 预测模型/任务/结果/误差 | P1 | P1-1（P0 仅表预留） | W6 + W7 | |
| 11.1–11.4 发布/数据/运营分析 | 发布记录、快照、观测、标准化、分析报告 | P1 | P1-1（P0 页面仅占位） | W6 + W7 | PRD 18.1 P0 不含发布管理 |
| 11.5 创作实验 | 实验/结果/样本 | P1 | P1-1 | W6 + W7 | |
| 12.1–12.4 商业经营分析 | 线索/成交/成本/归因/分析 | P1 基础，深化 P2 | P1-1（P0 仅表预留） | W6 + W7 | 高级归因 P2 不排期 |
| 13.1–13.3 创作方法知识库 | 方法/验证/应用、FTS | P1 基础，图谱 P2 | P1-1（P0 仅表预留） | W6 + W7 | 知识图谱 P2 不排期 |
| 14.1 AI 客户端管理 | ai_client_list/update | P0 | S4 | W3 + W4 | |
| 14.2 MCP 工具管理 | MCP 服务、17 工具、权限、开关 | P0 基础 / P1 完善 | S4 基础；P1-2 完善 | W3 + W4 | |
| 14.3 Skills 管理 | Skills 表、8 个内置 Skill、启停 | P0 基础 / P1 完善 | S4 基础；P1-2 完善 | W3 + W5 | |
| 14.4 AI 任务管理 | ai_task 状态机、上下文、产出物 | P0 基础 | S4 | W3 + W4/W5 | |
| 14.5 AI 任务验收 | 通用自动检查 9 条 + 分任务类型 | P0 基础 | S4 | W3 | |
| 14.6–14.7 双通道/外部客户端 | MCP 通道领取/回传 | P0 基础 | S4 | W3 | |
| 14.8–14.10 直接 API/模型路由/用量 | Provider 管理、适配器、路由、用量成本 | P0 预留结构 / P1 完整 | S4 数据结构预留（凭据引用、provider 表）；P1-2 完整 | W3 + W1（CredentialStore） | PRD 18.1 注：P0 不完整实现直接 API |
| 14.11 AI 操作审批 | 执行前审批状态机、审批卡、7 天销毁规则 | P0 基础 | S4 | W3 + W4 | |
| 15.1 文件与存储管理 | 存储根、NAS 状态、离线呈现 | P0 | S2 | W2 + W4 | |
| 15.2 数据库管理 | 状态、迁移列表 | P0 | S2 | W1 + W4 | |
| 15.3 系统健康 | 健康摘要 | P0 | S1 最小；S2 完整 | W1 + W4 | |
| 15.4 审计日志 | audit_log 写入与查看 | P0 | S2 | W1 + W4 | |
| 16.1–16.8 跨系统业务规则 | 关联/版本/删除/来源/评分/预测/文件/AI 操作 | 规则 | 不产出独立任务 | 各波次验收依据 | 作为验收条款引用 |
| 17.1–17.5 非功能需求 | 性能/稳定/易用/安全/扩展 | P0 基线 | S5（安全与性能基线）；P2-1 回归 | W8 + W1 + W4 | |
| 18.1 P0 范围 | 见上文各模块 | P0 | S1–S5 | 全员 | 与 docs/22 交叉校验 |
| 18.2 P1 范围 | 评分/预测/发布/运营/实验/知识库/研究证据 + AI 增强 | P1 | P1-1 + P1-2 | W6/W7/W3/W1/W4 | |
| 18.3 P2 范围 | 高级预测/竞品/图谱/归因深化/手机端/多用户/成本分析等 | P2 | **不排期**（见 G 表） | — | |
| 19 验收原则 | 功能/数据/AI/系统验收 | 规则 | 不产出独立任务 | W8 验收依据 | |

---

## B. 页面与路由（18 V1.1）——14 项一级导航与项目阶段页

| 一级导航/页面组 | 路由（docs/18 §2.2/§3–§4） | S1 | S2 | S3 | S4 | S5 | P1-1/P1-2 |
|-|-|-|-|-|-|-|-|
| 1 工作台 | `/` | 占位 | 真实空态/概览 | 内容态 | 待审核 AI 态 | 收口 | 发布/表现 |
| 2 内容项目 | `/projects` `/projects/new` `/projects/:id/*` | 列表+新建+工作台壳+选题/素材/文案/分镜最小页 | 完整列表视图+向导+14 阶段条+任务/备注/标签 | 内容阶段页（研究/制作等） | — | — | 评分/预测/发布/数据/复盘/商业阶段页（P1-1） |
| 3 选题中心 | `/topics` | — | 后端转换 | 三页签（选题/灵感/选题日历） | — | — | — |
| 4 素材中心 | `/assets` | 只读列表 | 导入任务后端 | 网格/导入进度/详情/AssetPicker | — | — | — |
| 5 研究中心 | `/research` | — | — | 列表/详情/资料库/报告/证据（基础） | — | — | 完善（P1-1） |
| 6 脚本与分镜 | `/scripts` `/storyboards` | 项目内最小页 | — | 中心列表 + 项目内编辑器完整 | — | — | — |
| 7 评分中心 | `/scoring` | — | — | — | — | 占位/表预留 | P1-1 完整 |
| 8 预测中心 | `/prediction` | — | — | — | — | 占位/表预留 | P1-1 完整 |
| 9 运营分析 | `/analytics` | — | — | — | — | 占位/表预留 | P1-1 完整 |
| 10 创作实验 | `/experiments` | — | — | — | — | 占位/表预留 | P1-1 完整 |
| 11 商业分析 | `/business` | — | — | — | — | 占位/表预留 | P1-1 完整 |
| 12 知识库 | `/knowledge` | — | — | — | — | 占位/表预留 | P1-1 完整 |
| 13 AI 工作台 | `/ai/*` 5 页签 | — | 占位 | 占位 | 框架+任务/审批列表+详情抽屉 | 收口 | 完善（P1-2） |
| 14 系统管理 | `/system/*` | — | 基础设置/存储与 NAS/数据库与备份/日志与审计/健康/关于 | — | MCP 设置/AI 服务商占位 | 完善 | AI 服务商（P1-2） |
| 辅助路由 | 专题/素材详情/脚本详情/分镜详情/AI 任务详情/系统页签/404/403/启动恢复/组件展示(dev) | 404/占位 | 404/启动恢复 | 各详情 | — | — | — |

（说明：docs/18 §1.2 冻结路由文件 `apps/desktop/src/app/router.tsx`；组件展示页 `/dev/components` 仅开发环境。）

---

## C. IPC 命令域（17 V1.1 §5.1–5.5，标 ★ 为 P0 必须）

| 命令组（§） | 命令（行） | 波次 | 主责窗口 |
|-|-|-|-|
| 应用与设置 §5.1 | app_bootstrap、app_health_get、settings_get/update、search_global、notification_list、notification_mark_read | S1：bootstrap/health 最小；S2：settings 完整、search_global、notification_* | W1 |
| 账号项目选题 §5.2 | platform_list；account_*；project_*、project_stage_advance、project_task_*、project_note_*；inspiration_*、inspiration_convert_to_topic、topic_*、topic_convert_to_project、topic_link_research | S1：platform_list、project_list/get/create/update/archive、topic_list/get/create/update/archive；S2：其余全部（含 14 阶段状态机、任务、备注、灵感、转换、关联研究） | W2 |
| 素材研究文案分镜制作 §5.3 | storage_root_*；asset_list/get、asset_import_start、asset_update_tags、asset_archive、asset_location_list、asset_verify；research_*；script_*、script_version_create/get/list、script_version_compare/restore；storyboard_*、storyboard_shot_list/update；production_* | S1：asset_list/get、script_* 最小、storyboard_* 最小；S2：storage_root_*、asset_import_start、asset_update_tags/archive、asset_location_list/verify；S3：research_*、script_version_compare/restore、production_*（storyboard_shot_update 完善） | W2 |
| 评分预测发布分析实验商业知识 §5.4 | scoring_*；prediction_*；publish_*；performance_*；analytics_*；experiment_*；lead_*、deal_*、business_*；knowledge_* | P0：仅基础表预留（S5）；P1-1：全部命令 | W6（P0 预留表归属见待确认） |
| AI/MCP/Skills/工作流/系统 §5.5 | ai_task_*、ai_task_artifact_list、ai_task_approval_decide；ai_approval_*；ai_client_*；ai_provider_*；ai_credential_*；ai_model_*；ai_route_*；ai_usage_*；mcp_server_*、mcp_tool_*；skill_*；workflow_*；background_job_*；system_log_list、audit_log_list；backup_*、restore_*；database_status_get、database_migration_list | S1：无；S2：system_log_list、audit_log_list、backup_*、restore_*、database_status_get、database_migration_list；S4：ai_task_*、ai_approval_*、ai_client_*、ai_credential_status/set/delete（结构预留+最小）、mcp_*、skill_*、workflow_*、background_job_*；P1-2：ai_provider_*、ai_model_*、ai_route_*、ai_usage_*（完整） | W3（AI/MCP/worker）、W1（系统类） |
| 事件清单 §6.2 | 核心事件（project.*、script.version.*、asset.import.*、ai_task.*、ai_approval.*、backup.*、workflow.* 等） | 随所属命令组同波次；事件信封与分发在 S1 W1 建，S2 起业务事件接入 | W1 基建 + 各域窗口 |

---

## D. DATABASE（04 V1.2）数据模块 → 迁移窗口/波次

| 章节 | 模块/表组 | 分级 | 迁移窗口与版本 | 波次 |
|-|-|-|-|-|
| 5.1 | users、roles、permissions（预留）、platforms、creator_accounts | P0 | W2 0100–0199（S1 最小 users/platforms/creator_accounts 默认记录；S2 完整 roles/账号字段） | S1/S2 |
| 5.2 | content_projects、project_stages、project_tasks、project_notes、project_tags 等 | P0 | W2 0100–0199（S1：content_projects、project_stages；S2：project_tasks/notes/tags） | S1/S2 |
| 5.3 | topics、topic_projects、inspirations、topic_calendar 相关 | P0 | W2 0100–0199（S1：topics、topic_projects；S2：inspirations 等） | S1/S2 |
| 5.4 | storage_roots、assets、asset_locations、asset_hashes、asset_import_jobs、asset_tags | P0 | W2 0100–0199（S1：assets 最小；S2：其余） | S1/S2 |
| 5.5 | research_tasks、research_sources、research_evidence、research_reports、versions | P0 基础 / P1 完善 | W2 0100–0199（S3） | S3/P1-1 |
| 5.6 | scripts、script_versions、storyboards、storyboard_versions、storyboard_shots、shot_assets、production_records/versions | P0 | W2 0100–0199（S1：scripts/script_versions/storyboard_versions/storyboard_shots；S3：shot_assets、production_*） | S1/S3 |
| 5.7 | scoring_models/versions、scoring_runs、scoring_dimensions 等 | P1（P0 仅表预留） | W6 0300–0399（P0 预留表：S5 待确认，由 W6 或 W2 代建） | S5/P1-1 |
| 5.8 | prediction_models/versions、prediction_runs、prediction_results、prediction_errors | P1（P0 仅表预留） | W6 0300–0399 | S5/P1-1 |
| 5.9 | publish_records、publish_snapshots、performance_metrics/observations | P1（P0 仅表预留） | W6 0300–0399 | S5/P1-1 |
| 5.10 | experiments、experiment_results | P1（P0 仅表预留） | W6 0300–0399 | S5/P1-1 |
| 5.11 | leads、deals、business_costs | P1（P0 仅表预留） | W6 0300–0399 | S5/P1-1 |
| 5.12 | knowledge_documents/versions/tags | P1（P0 仅表预留） | W6 0300–0399 | S5/P1-1 |
| 5.13 | ai_tasks、ai_task_artifacts、ai_task_approvals、ai_approvals、ai_clients、ai_providers、ai_models、ai_credentials_refs、ai_routes、ai_runs、ai_usage、skills、workflow_*、background_jobs、outbox_events | P0 基础（Provider/模型/凭据引用数据结构预留；P1 完整） | W3 0200–0299（S4：基础表 + Provider/模型/凭据引用预留表；P1-2：完整启用） | S4/P1-2 |
| 5.14 | system_settings、system_logs、audit_logs、backup_records、restore_records、database_migrations、idempotency_keys、outbox_events、background_jobs、notifications | P0 | W1 0001–0099（S1：system_settings、database_migrations；S2：其余系统表） | S1/S2 |
| 6–15 章 | 关系约束、版本/软删除、索引、迁移方案、升级、备份恢复、并发/事务、安全权限/审计、性能、开发规范 | 规范 | 不产出迁移；作为各波次验收依据（SQLite→PostgreSQL 迁移架构 W1 在 S1/S2 落地分层访问与兼容约束） | 全波次 |

---

## E. 规范文档交付物（07–15、16、21）映射

| 文档 | 交付物/能力 | 分级 | 波次 |
|-|-|-|-|
| 07 MCP 服务 V1.1 | STDIO sidecar、Streamable HTTP（默认关/127.0.0.1/令牌/白名单）、17 工具注册与权限、幂等、审计、Resources/Prompts | P0 基础 / P1 完善 | S4 基础；P1-2 完善 |
| 08 AI 服务商接入 V1.1 | 双通道、Provider 类型/生命周期、适配器 openai_compatible/anthropic_messages、路由四步、usage_source、成本/未知 NULL、凭据引用 | P0 数据结构预留 / P1 完整 | S4 预留；P1-2 完整 |
| 09 AI 操作审批 V1.1 | ai_approvals 状态机、approval_date 今日/历史、7 天未审核销毁、内容哈希校验、审批卡命令与事件 | P0 基础 / P1 完善 | S4 基础；P1-2 完善 |
| 10 工作流与任务调度 V1.1 | workflow_definitions/runs/steps、worker 租约/重试/取消/崩溃恢复、P0 六工作流、P1 五工作流 | P0 / P1 | S4 基础；P1-2 P1 工作流 |
| 11 Skills 规范 V1.1 | skill 表、8 内置 Skill 内容与模板、启停、Skills 暴露 | P0 基础 / P1 完善 | S4；P1-2 |
| 12 AI 任务验收 V1.1 | 通用自动检查 9 条、分任务类型检查注册、审核写回 | P0 基础 | S4 |
| 13 内容质量评分 V1.1 | 5 套模型/权重校验/状态机/证据覆盖率/总分 NULL/人工调整/版本/校准 | P1 | P1-1（W16 立项前必须启用） |
| 14 内容表现预测 V1.1 | 模型/特征组/状态机/唯一约束/无校准不输出概率/误差 actual=0 处理 | P1 | P1-1（W16 立项前必须启用） |
| 15 数据治理 V1.1 | 来源类型、事实/推断区分、合成数据标注、缺失值处理、审计字段 | 规则（贯穿） | 不产出独立任务；各波次验收依据（S1 起执行"不伪造数据"） |
| 16 安全 V1.1 | IPC/WebView 安全、凭据、密钥不落库/日志、路径校验、脱敏、审计、安全验收清单 12.1 | P0 基线 | S1/S2 最小落实（错误结构、脱敏、迁移校验、capabilities）；S5 安全基线测试 |
| 21 手机端 V1.1 | 手机端适配/响应式 API | P2 | 不排期（路线图 G 表） |

---

## F. docs/22 里程碑与首批任务卡 → 波次对照

| docs/22 项 | 对应波次 |
|-|-|
| M0 契约冻结与脚手架（W0-01、W1-01～05、W4-01/02/03 部分、W2-01 部分、W3-01、W8-01） | 切分进 S1（W1-01/02/03 最小、W4-01/02、W1 app_bootstrap 最小、W8-01 测试计划）与 S2（W1-04/05 完整、W4-03 工作台/系统管理） |
| M1 平台底座与数据层 | S2（系统管理、账号/项目/选题/素材/研究/文案/分镜后端、AppShell 组件、工作台和项目列表） |
| M2 内容生产主链路 | S3（14 阶段页面、素材导入、文案/分镜完整、研究/制作）+ S4（AI 任务/MCP/审批/工作流 P0） |
| M3 P0 完成与验收 | S5 |
| M4 P1 决策引擎与分析线 | P1-1 |
| M5 P1 AI 平台完善 | P1-2 |
| M6 稳定化与发布 | P2-1 |
| 首批任务卡（§6.2 表） | 实际编号与切分以 S1/S2 阶段任务书与 W9 任务包为准；本表只保证覆盖 |

---

## G. 不排期 / 不产出任务 / 不引用清单

| 项 | 依据 | 处理 |
|-|-|-|
| PRD 18.3 P2 全部：高级预测模型、账号专属模型、自动校准、漂移检测、趋势监测、竞品分析、知识图谱、商业归因深化、高级实验分析、研究自动更新、手机端、多用户协作、扩展服务商、模型路由策略完善、模型使用成本分析、预算预警、模型效果对比、按任务历史优化选型 | PRD 18.3 | **不排期**（仅接口/规范预留） |
| docs/21 手机端适配 | PRD 18.3 P2 | 不排期 |
| docs/23 开发调度台、流程驾驶舱 | docs/基线索引.md | 已废止，不恢复、不引用 |
| docs/22 §10–12 旧窗口角色手册/旧审核返工流程/调度台协作流程 | 角色架构与业务流程（优先级更高） | 以角色架构文档为准；其"工作职责"部分在被 W9 提炼为岗位参考卡前不作为窗口依据 |
| docs/22 §2.1 中 `prompts/`、`task_cards/`、`feedback/` 路径 | 仓库整理说明 v1.0（W0 已批准） | 以新 `team/` 目录为准 |
| PRD 16 章跨系统业务规则、19 章验收原则、各文档"验收条款" | — | 不产出任务；作为对应波次验收标准 |
| P0 内的强制技术留白：PRD 18.1 注（AI 抽象层基础设计+数据结构预留，不做完整直接 API） | PRD 18.1 | S4 只做结构预留，P1-2 做完整 |

---

## H. 待确认 / 待 W0 裁决的落点问题（写路线图时必须带的）

1. **评分/预测/发布/运营/实验/商业/知识库 P0 预留表的归属**：DATABASE 5.7–5.12 的 P0 预留表（S5）主责窗口是 W6（P1 启用），但 S5 时 W6 未启用。建议：S5 由 W1 以"W1 号段 0001–0099 之外的 W6 号段 0300–0399"不允许（跨号段）→ 采用"P0-S5 阶段任务书里由 W2 代建，迁移号段仍为 W6 0300–0399，需 W0 批准跨窗口"或"W6 提前只做建表卡"。放 P0-S5 阶段任务书待定项，本轮路线图记"待定"。
2. **发布/数据/复盘/商业阶段页面在 P0 的状态**：PRD 18.1 P0 不含发布管理（P1），docs/22 4.5 列了 W5 的 P0 范围页面含这些阶段。裁决建议：P0 为"阶段占位+空态"，实际页面随 P1-1；写入 P0-S3 非目标。
3. **docs/22 4.5 "项目工作台前 8 个阶段页面归 W5" vs PRD 阶段划分**：以 PRD 18.1 为准（P0 只做 选题/研究/素材/文案/分镜/制作/历史 内容页），其余为占位。
4. **W12 单独启用**：已由用户确认阶段一并入 W11（与 docs/22 3.1 的压缩方案一致）；P1 起可视 UI 量恢复 W12。
5. **全局搜索 FTS5（S2 或 S3）**：建议 S2 随 search_global 命令做基础（项目/选题/素材/文案），S4 起纳入 AI 任务？不，AI 任务不进全局搜索；知识库在 P1-1 补。
