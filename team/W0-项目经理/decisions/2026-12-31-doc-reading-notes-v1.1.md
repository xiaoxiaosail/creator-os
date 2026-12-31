# W0 文档通读笔记与规划对齐记录（基线 main 6c6c09c）

| 状态 | 版本 | 基线 commit | 审批 | 日期 |
|-|-|-|-|-|
| W0 内部记录（只读） | v1.1 | main `6c6c09c` | W0：记录 | 2026-12-31 |


用途：W0 项目经理维护，记录对 docs/01–22、基线索引、角色架构的阅读覆盖、关键规划约束、发现的冲突与裁决。

**2026-12-31 更新（v1.1）：docs/01–22 全部章节已逐章通读完成（07–15、16、21、01、02、03、04、05、06、17、18、19、20、22 剩余章节均已补读）。**

## 一、阅读覆盖（截至 2026-12-31）

| 文档 | 行数 | 本次覆盖 | 与规划相关的要点 |
|-|-|-|-|
| 基线索引 | 37 | 全读 | 优先级：角色架构 > 01–21 冻结规范 > 22（仅技术范围/里程碑/工程约束）；docs/23 不恢复不引用 |
| 角色架构与业务流程 | 113 | 全读 | 流程唯一依据；W16 分阶段启用规则（P1 立项前必须启用） |
| 01 总体蓝图 V1.1 | 1390 | 结构与定位段 | 产品定位/八大系统/公共能力引擎，属方向性内容，不直接约束阶段一 |
| 02 PRD V1.1 | 1818 | 精读 P0 相关：1–3、5、6.3–6.4、16–20 部分 | 单用户单机 Windows 桌面；内容项目是核心对象；版本不可覆盖、恢复生成新版本；重要对象软删除/归档；关联用正式业务 ID，不用文件名/相似度；不伪造数据；P0 只做 AI 抽象层与数据结构预留；项目 15 个状态可配置但要合法转换；文案/分镜字段与富文本已确认 |
| 03 UI/UX V1.0 | 1498 | 精读 1–4 章要点 | 三层布局（顶部 56px / 左导航 220px 可折 64 / 右上下文 300–360 / 底部状态栏）；1440×900 基准兼容 1280×720；避免密集表格、复杂动画、无作用按钮；不做 AI 对话主入口；评分/预测/实际不混 |
| 04 DATABASE V1.2 | 3944 | 精读 5.2–5.6、V1.2.19–21；其余按需 | 表结构；P0/P1/P2 表优先级；UUID、时间 UTC、软删除、审计 append-only、乐观锁、迁移只增不改；文案/分镜表结构；数据验收标准 |
| 05 交互逻辑 V1.0 | 915 | 精读 1.3、7.4、7.6 | 自动保存 800ms/失焦/切换即存，保存状态常驻显示；版本管理：恢复生成新版本、对比只读；P0 支持版本文案/分镜/研究报告 |
| 06 ARCHITECTURE V1.1 | 1069 | 精读 2.5、3、4、5 | 依赖方向；domain/application 不依赖 infra；组合根唯一；src/ipc 唯一 invoke；tauri-specta 类型绑定；错误结构 {code,message,details?,trace_id}；四态呈现；UnitOfWork 事务边界（项目+初始阶段/任务、文案+首版本、分镜版本+镜头同事务）；乐观并发；版本不可覆盖 |
| 07 MCP 规范 V1.1 | 556 | 仅目录/定位 | P0 基础、阶段二后再说 |
| 08 AI 服务商接入 V1.1 | 648 | 仅目录/定位 | P0 预留、P1 完整 |
| 09 AI 操作审批 V1.1 | 292 | 仅目录/定位 | 阶段二起 |
| 10 工作流与任务调度 V1.1 | 346 | 仅目录/定位 | 阶段二起 |
| 11 Skills 规范 V1.1 | 281 | 仅目录/定位 | 阶段二起 |
| 12 AI 任务验收 V1.1 | 232 | 仅目录/定位 | 阶段二起 |
| 13 内容质量评分 V1.1 | 291 | 仅目录/定位 | P1 |
| 14 内容表现预测 V1.1 | 300 | 仅目录/定位 | P1 |
| 15 数据治理 V1.1 | 267 | 仅目录/定位 | 来源类型/事实与推断区分；阶段一按"不伪造数据"执行 |
| 16 安全规范 V1.1 | 240 | 仅章节结构 | IPC/WebView 安全、审计、日志脱敏；阶段一按最小约束执行 |
| 17 前后端通信 V1.1 | 358 | 精读 2–6、8 章关键命令 | 命令命名与域前缀；错误结构；核心命令清单 ★P0；事件信封；前端不自造 command 名 |
| 18 页面清单与路由 V1.1 | 249 | 精读 2、3、9 章 | 14 项一级导航与路由；项目 14 阶段子路由；HashRouter；验收 10 条 |
| 19 线框图 V1.1 | 314 | 精读 1.2、3.1–3.2.4、9 | AppShell 线框；工作台空状态给 3 个起步动作不铺假数据；项目列表空态；文案/分镜线框；通用六态+响应式；文案正文富文本已确认 |
| 20 组件清单 V1.1 | 184 | 精读 1.2、第二章、3.1 | 设计令牌语义化不写死色值；组件状态模型；基础组件清单；StatusBadge 统一枚举禁止页面自造颜色；VersionSwitcher 不改历史版本 |
| 21 手机端适配 V1.1 | 211 | 仅目录 | P2，不做 |
| 22 开发实施计划 V1.6 | 1722 | 精读 1–9 章；§10–12 仅目录 | 仓库/技术栈/M0 产出；里程碑；首批卡；DoD/测试分层/CI；风险与迁移号段；§10–12 窗口提示词与旧流程已服从角色架构文档 |

## 二、发现并裁决的矛盾/口径（W0 裁决）

| 编号 | 冲突点 | 裁决 | 依据 |
|-|-|-|-|
| D-01 | 前端代码位置：docs/06 §3.1 把 React 前端画在仓库根 `src/`；docs/22 §2.1 写 `apps/desktop/src` + `apps/desktop/src-tauri` | **以 docs/22 §2.1 为准**：`apps/desktop/src`（FSD）+ `apps/desktop/src-tauri`；docs/06 §3.1 视为示意图。W9 写入契约冻结表 | 基线索引：22 的工程约束有效；两份都未显式冲突时取更具体的工程约定 |
| D-02 | docs/22 §2.1 仍把 docs/23 流程驾驶舱列为仓库相邻协作基础设施 | **忽略**该段；docs/23 不恢复不引用 | 基线索引第 4 条 |
| D-03 | docs/22 §10–12 的旧窗口表/旧审核返工规则与角色架构文档 | 以 docs/角色架构与业务流程.md 为准 | 基线索引第 1 条 |
| D-04 | docs/06 §5.4 事务边界要求"创建内容项目及初始阶段/任务、创建文案主表及首个版本、创建分镜版本及镜头明细"同事务；原 P0-S1 v1.1 未含 project_stages | **P0-S1 v1.2 修正**：W2 迁移加入 `project_stages`，项目创建同事务写初始阶段行；`project_tasks`（初始任务）本阶段延后，作分期偏离备案 | docs/06 §5.4、docs/04 V1.2.13 |
| D-05 | PRD 6.3 与 19 §3.2.3 已确认文案富文本编辑器；阶段一用户确认用结构化文本字段 | 作为**经批准的分期偏离**记录：S2 接富文本并冻结编辑器（存储规范化文档 JSON + 纯文本派生，粘清洗）；数据库 script_versions 字段不变 | 用户 2026-12-31 确认 |
| D-06 | 素材：PRD 7.1 要求素材导入/文件管理属 P0；阶段一只做元数据只读 | 经批准的分期偏离，S2 补导入/NAS/哈希 | 用户 2026-12-31 确认 |
| D-07 | 账号：项目表外键需 creator_account；阶段一不做账号管理页 | 默认本地用户 + platforms 字典 seed + 单默认 creator_accounts 记录；管理页 S2 | docs/04 5.1–5.2 |

## 三、对后续阶段规划的提示（S2 起）

- 富文本编辑器选型评估（W5 在 M1 前）——S2 必须处理，PRD T11 已关。
- project_stages 与 14 阶段状态机、project_tasks 在 S2 补齐并与 14 阶段 UI 对齐。
- 素材导入、存储根、NAS 离线、哈希校验（docs/04 §5.4、docs/16 §5）是 S2 重点与风险。
- 审计与日志为 application 统一写入（docs/06 §5.6），S2 建表与写入点。
- AI 抽象层/Provider/凭据数据结构为 P0 预留（PRD 18.1 注），列入 S2/S3。
- W16 在 P1 评分/预测/运营分析立项前必须启用一次（角色架构第六节）。


## 四、补读全量文档后的新增规划约束（→ 任务书 v1.3）

1. DATABASE V1.2.3 乐观并发：可编辑主实体（content_projects、topics、scripts、storyboard_versions 草稿等）需 `revision`（从 1 开始），更新 `WHERE id=? AND revision=?`，影响 0 行返回 VERSION_CONFLICT/OPTIMISTIC_LOCK_FAILED；不是只给项目加。
2. DATABASE V1.2.4.E：`storyboard_versions.script_version_id` 必须引用真实文案版本，不能空白或只引用主表 → 分镜版本创建必须绑定已存在的 script_version。
3. DATABASE V1.2.10 显式唯一约束：project_stages UNIQUE(project_id, stage_code)；topic_projects UNIQUE(topic_id, project_id, relation_type)；script_versions UNIQUE(script_id, version_number)；storyboard_versions UNIQUE(project_id, version_number)；storyboard_shots UNIQUE(storyboard_version_id, shot_number)。
4. DATABASE V1.2.7：首次初始化创建本地 owner 用户（users），created_by/updated_by 写其 UUID；系统任务要求 actor_type=system（阶段一仅记录，不建审计表）。
5. IPC 5.1 ★P0：`app_bootstrap`（启动基础数据：当前用户、平台列表、系统状态摘要、最近访问）与 `app_health_get` 为 P0 必须命令；阶段一 W1 做最小实现（真实返回 owner 用户与平台列表，未启用子系统如实返回"未启用/不可用"，不伪造健康状态）。
6. IPC 5.2：`platform_list` ★P0 只读平台字典命令（W2 实现，配合 seed）。
7. IPC 5.3 ★P0：asset_list/asset_get；script_create 同事务写首版本（DATABASE V1.2.13）；script_version_create 不覆盖；storyboard_version_create 同事务写镜头明细。
8. 路由：集中路由表文件冻结为 `apps/desktop/src/app/router.tsx`（PAGE_ROUTES 1.2）；API bindings 位于 `shared/api`，页面不得直接 invoke；组件展示页 `/dev/components` 仅开发环境、生产不暴露入口（COMPONENT 7.1）。
9. 线框/组件：StatusBar 状态项（数据库/NAS/后台任务/版本）阶段一为真实"未启用"占位，不显示绿灯假状态；StatusBadge 统一枚举，页面不得自造状态颜色。
10. DATABASE V1.2.8：初始化/迁移记录表 `database_migrations`（迁移编号、checksum 唯一，已成功迁移不可改）；SQLite 运行参数 WAL、foreign_keys=ON、busy_timeout（初值 5000ms）。
11. 错误码：VERSION_CONFLICT、OPTIMISTIC_LOCK_FAILED、VALIDATION_FAILED、NOT_FOUND、CONFLICT、PRECONDITION_FAILED 为阶段一必须使用的稳定 code。
12. 新增偏离备案：`app_bootstrap`/`app_health_get` 阶段一仅最小字段；`project_tasks` 初始任务、审计、通知、全局搜索等延至 P0-S2（均记入任务书"分期偏离备案"）。
