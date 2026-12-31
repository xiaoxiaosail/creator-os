# P0-S1 测试计划（W8 测试与质量工程师 · P0S1-W8-017）

| 状态 | 版本 | 基线 commit | 审批 | 日期 |
|-|-|-|-|-|
| 已提交（待 W10 主审 + W11 复核） | v1.0 | main `df35af3f443e443b4c280dad4d0676d71913b43b` | W0 批准：`team/W0-项目经理/decisions/2026-12-31-审批-R02-P0-S1契约v0.4与21卡.md`；契约 v0.4 生效 commit `681d7d8` | 2026-12-31 |

| 项 | 内容 |
|-|-|
| 任务卡 / 放行令 | `P0S1-W8-017`（分支 `w8/P0S1-W8-017`）/ R12（`team/W0-项目经理/decisions/2026-12-31-放行令-R12-W8-P0-S1任务承接.md`） |
| 负责窗口 | W8 测试与质量工程师 |
| 适用阶段 | P0-S1：《阶段任务书》P0-S1 v1.3 `phases/P0-S1.md`（验收标准第六章 A–E） |
| 配套交付 | `team/W8-测试与质量工程师/reports/P0-S1-acceptance-cases.md`（验收用例与报告模板说明）；`team/W8-测试与质量工程师/fixtures/generate-fixtures.mjs`、`fixtures/README.md`、`fixtures/output/test_fixture_*`（fixture 工厂） |
| 后续执行 | `P0S1-W8-018` 在固定 main commit 上按本计划与验收用例逐条执行，产出 `reports/P0-S1-acceptance-report.md` 与 `reports/evidence/P0-S1/**` |

---

## 一、目的与依据

本计划规定 P0-S1 阶段的测试范围、测试层级、执行环境、测试数据、证据要求、缺陷流程与退出条件，并把《阶段任务书》P0-S1 v1.3 第六章 A–E 共 20 条验收条款逐条映射到测试层级、验收用例 ID 与证据类型，供 W8-018 独立验收逐条执行、W10 主审与 W11 复核。

| 依据 | 引用章节 | 在本计划中的落点 |
|-|-|-|
| `phases/P0-S1.md`（《阶段任务书》P0-S1 v1.3） | §六 A1–A3、B1–B3、C1–C6、D1–D4、E1–E4；§七风险与应对；§八已确认事项 1–7 | 验收条款原文口径、范围、退出条件 |
| `contracts/P0-S1-契约冻结表.md` v0.4（已批准，生效 commit `681d7d8`） | §一 C01–C27、§1.1 八错误码、§1.2 通用约定、§二 DTO、§三表与迁移（§3.1 seed、§3.2 迁移规则）、§四路由、§五枚举、§5.1 标签表 | fixture 字段、命令/路由/枚举核对、契约测试依据 |
| `docs/22-开发实施计划-V1.6.md` | §7.1 DoD、§7.2 测试分层、§7.3 CI 门禁、§7.4 性能基线、§11.2 偏移分级、§11.8 里程碑门禁、§12.2.6 独立验收、附录 C、附录 E | 测试层级、缺陷/偏移口径、退出条件 |
| `docs/02-产品需求文档-PRD-V1.1.md` | 第十七部分 17.1–17.5（性能/稳定性/易用性/安全性/可扩展性）、第十九部分 19.1–19.4（产品验收原则） | C/D 条款的产品验收口径 |
| `docs/04-数据库设计规范-DATABASE-V1.2.md` | 第十六章 16.1–16.4 | 数据验收（持久化、关联、版本、外键）口径 |
| `docs/16-安全规范-V1.1.md` | §12.1 安全验收清单 1–12 | D2 与 P0-S1 适用项（不适用项按契约分期偏离标注） |
| `templates/acceptance-report.md`、`templates/feedback.md`、`templates/defect.md` | 全文 | 验收报告、交付反馈、缺陷单格式 |
| 21 张 P0-S1 任务卡（W1-001~005、W2-005/006a/006b/007a/007b/008、W4-009~011、W5-012~016、W8-017/018） | 各卡 §六/§七 AC 证据列 | 任务卡 → 契约 → 条款覆盖关系（§十）、测试名证据（验收用例） |

> 契约引用统一写作：契约 v0.4（已批准，生效 commit `681d7d8`，`contracts/P0-S1-契约冻结表.md`）。未列入契约 v0.4 的接口/字段/表/路由/枚举不作为测试依据。

---

## 二、范围

### 2.1 范围内（In Scope）

1. 工程与门禁（A1–A3）：`main` 分支保护与必需检查；PR 与 main 上 Linux + Windows 全量 CI 全绿；迁移 checksum、编号与固定文件名校验；版本锁定文件与锁文件构建。
2. 可运行（B1–B3）：Windows 11 实机（或 Windows CI 产物在 Windows 11 真机）启动桌面 App 并呈现 AppShell；14 项一级导航与 `docs/18` §2.2 / 契约 §四路由一一对应、可点击高亮、未启用页面占位、非法路由/不存在对象 404 或空态；至少一条真实 IPC 命令（`project_list`）经 tauri-specta 绑定从 Rust 到前端贯通、无 mock。
3. 内容纵向闭环（C1–C6）：创建项目 → 列表 → `/projects/:projectId/overview` 头部与阶段条；新建选题并关联项目；文案 v1/v2 版本只增不覆盖、`scripts.current_version_id` 指向 v2；分镜 v1/v2 镜头内容与 v1 不覆盖；`asset_list`/`asset_get` 真实数据与空态；重启应用后项目、选题、素材、文案及历史版本、分镜及历史版本仍在。
4. 质量（D1–D4）：单元/集成测试覆盖（版本只增不覆盖、`version_number` 递增、非法输入/非法状态统一 `AppError` 拒绝、软删除/归档语义、分页；前端关键组件列表、空态、错误态、版本切换单测）；无硬编码密钥/真实个人数据/本机绝对路径、日志脱敏、无伪造数据；UI 走查（W11 兼 W12：语义令牌、8 态、1280×720 与 1440×900 不破版、组件展示页可访问）；界面与接口均无假数据、未实现功能显示占位/空态。
5. 流程与文件（E1–E4）：每卡单独 PR + 对应审核 PASS + W13 合并；W13 合并记录与 main 健康报告；W8 独立验收报告（覆盖 A–D 每一条并全量覆盖 A–E，附真实证据，结论 PASS）；W9 归档完整。
6. 测试资产：本计划、验收用例（`P0-S1-acceptance-cases.md`）、fixture 工厂（`fixtures/generate-fixtures.mjs` 与 `fixtures/output/test_fixture_*`）。

### 2.2 范围外（Out of Scope，本阶段不验收）

1. P0-S2 及以后能力：登录/权限/审批/审计日志（`audit_logs`、`database_migrations` 表）、`project_tasks` 初始任务与命令/UI、素材导入/删除/写入、文案富文本编辑器、`script_version_compare/restore`、`settings_get/update`、`search_global`、`project_stage_advance`、`asset_import_start`、MCP/Provider/备份/恢复/代码签名与自动更新（按契约 v0.4 §1.2 分期偏离与 `phases/P0-S1.md` §三非目标）。
2. 性能大样本基线：`docs/22` §7.4 的 1,000 项目 / 10,000 素材 / 100,000 观测压测不在 P0-S1 出口；P0-S1 仅以真实小样本验收功能与时延冒烟（页面加载与列表/详情查询无卡死、无超时错误），在 W8-018 记录实测耗时作为观察项，不作为阻断项。
3. Windows 安装包打包、代码签名、自动更新（`phases/P0-S1.md` §八.4 已确认：Tauri 构建在 GitHub Actions，Windows 11 真机以 CI 产物验证并回传截图/结果）。
4. W12 独立窗口（`phases/P0-S1.md` §八.5 已确认：阶段一由 W11 兼任 UI/交互走查）。
5. 安全清单中依赖未启用子系统的条目：`docs/16` §12.1 第 3/4/5/6/7/9/10 项（MCP HTTP、MCP 工具权限、文件导入路径穿越、NAS 离线、Prompt 注入、高风险审批、备份恢复）在 P0-S1 无对应实现（契约 §1.2 分期偏离），W8-018 在 D2 证据中逐条标注「P0-S1 不适用（无该子系统）+ 契约依据」，不伪造通过；P0-S1 适用项（第 1、2、8、11、12 项涉及部分）按 D2 用例执行。

### 2.3 P0-S1 分期口径（验收判定必须遵循，来源契约 v0.4）

1. 单本地用户（`users` owner 1 行），无登录/权限/审批；不写 `audit_logs`；`database_migrations` 表不建（SQLx `_sqlx_migrations` 承担）。
2. `app_bootstrap` 仅返回 `user/platforms/creator_accounts/subsystems`；`app_bootstrap.subsystems` 与 `app_health_get.checks` 固定 5 键 `db,nas,background_jobs,mcp,ai_provider`（仅 `db` 真实检查，其余 4 项 `disabled`，不设 `backup`/`audit` 键）。
3. 错误码封闭 8 码：`VALIDATION_FAILED`、`NOT_FOUND`、`CONFLICT`、`PRECONDITION_FAILED`、`VERSION_CONFLICT`、`OPTIMISTIC_LOCK_FAILED`（仅保留枚举值，P0-S1 不触发）、`DB_BUSY`、`INTERNAL_ERROR`；不设 `DB_CORRUPT`。
4. 素材为全局只读元数据库（`assets` 表无 `project_id`，`asset_list` 无 `project_id` 过滤）；`projectId` 仅作路由/阶段上下文。
5. 路由：HashRouter 刷新保持当前路由；应用重启恢复上次路由不强制；`/` 重定向 `/dashboard`；`/projects/:projectId` → `/projects/:projectId/overview`；`/projects/:projectId/scripts` → `/projects/:projectId/script`；顶层 `/scripts`、`/403`、`/settings/*`、docs/18 §4.1 其余 P0 子路由不注册落 `/404`；`/dev/components` 仅 `import.meta.env.DEV` 可访问，生产构建不包含。
6. 默认 seed 0112：owner `00000000-0000-4000-8000-000000000001`、6 平台（`douyin`/`xiaohongshu`/`wechat_channels`/`bilibili`/`kuaishou`/`wechat_official`）、默认账号 `00000000-0000-4000-8000-000000000201`（platform 指向抖音）。

---

## 三、测试层级与执行环境

### 3.1 测试层级（T1–T8）

| 层级 ID | 层级 | 覆盖对象 | 执行位置与精确命令 | 通过判据 | 责任窗口 |
|-|-|-|-|-|-|
| T1 | Rust 单元测试（共享内核） | `AppError` 封闭 8 码与序列化/脱敏、`PageRequest`/`PageResult<T>`、`ActorContext`、UUID/UTC 时间、脱敏助手 | GitHub Actions Linux job（`cargo test`）；精确命令：`cargo test -p shared --test error_shape --test page_validation --test redact_cases --test actor_uuid_time` | 用例名见 `P0-S1-acceptance-cases.md` D1-02、D1-04、D2-02；退出码 0，`test result: ok` | W1（W1-003） |
| T2 | 迁移 / seed 集成测试 | 0001 与 0100–0113 共 15 个迁移文件、`_sqlx_migrations`、幂等重复 migrate、`PRAGMA foreign_key_check`、`ON DELETE RESTRICT` 负向断言、0112 seed 行、`project_tasks` 空表；迁移 checksum/编号脚本；绑定一致性 | GitHub Actions Linux job；精确命令：`cargo test -p infra-sqlite --test migrations_0001_system_settings --test migrations_0001_checksum --test migrations_0100_0113`；`pnpm ci:migrations`；`pnpm bindings:check` | 全部用例绿；`pnpm ci:migrations` 退出码 0；`pnpm bindings:check` 退出码 0 且 `git diff --exit-code -- apps/desktop/src/ipc/bindings.ts` 为空 | W1（W1-002/004）、W2（W2-005） |
| T3 | 应用服务 / 命令 / 仓储集成测试 | C01–C27 共 27 条命令的 service + 临时 SQLite 集成：事务、乐观锁 `revision`、归档/删除语义、版本只增不覆盖、`based_on_version_id`、分页/筛选/排序白名单、错误码与 `details`、`storyboard_shot_update` 父版本乐观锁、`asset_list`/`asset_get` | GitHub Actions Linux + Windows job（`cargo test`）；精确命令：`cargo test -p application --test app_bootstrap --test app_health --test platform_list --test project_commands --test topic_commands --test script_commands --test storyboard_commands --test asset_queries`；`cargo test -p creator-desktop`（命令注册/绑定相关） | 各测试二进制全绿（精确测试名见验收用例）；临时库文件位于测试临时目录，不触碰真实库 | W1（W1-005）、W2（W2-005/006a/006b/007a/007b/008） |
| T4 | 前端组件 / 页面 / 路由测试 | 22 个基础组件与 8 态、StatusBadge 标签表与未知兜底、AppShell/SideNav/StageBar、路由表与重定向/404、`/dev/components` 仅 DEV、IPC client 与 8 错误码映射、启动页 C01/C02、项目列表/向导、overview/topics、文案编辑与版本切换（VersionSwitcher）、分镜版本/镜头、素材列表/详情/空态/离线缺失 | GitHub Actions Linux job（`pnpm test`，Vitest run）；精确命令：`pnpm test`；辅助：`pnpm typecheck`、`pnpm build` | `pnpm test` 退出码 0，Vitest 汇总 `Test Files ... passed`、`Tests ... passed` 且无 `skipped` 门禁项；用例名见验收用例；`pnpm typecheck`、`pnpm build` 退出码 0 | W4（W4-009/010/011）、W5（W5-012~016） |
| T5 | 契约 / 绑定 / 静态一致性测试 | tauri-specta 绑定（`apps/desktop/src/ipc/bindings.ts`）与 27 条命令一致、无 `app_ping` 残留、页面/features/widgets 不直接 import `bindings.ts` 或 `invoke(`、路由表与契约 §四一致、枚举/错误码/标签表核对 | GitHub Actions Linux job（`pnpm bindings:check`）+ W8-018 静态命令；精确命令：`pnpm bindings:check`；`grep -RnE -e 'app_ping' -e 'appPing' apps/desktop crates`；`grep -RnE -e 'invoke\(' -e 'ipc/bindings' apps/desktop/src/pages apps/desktop/src/features apps/desktop/src/widgets` | `pnpm bindings:check` 退出码 0；`app_ping` 检索无匹配；违规 import/invoke 检索无匹配 | W1（W1-001/005）、W2、W4（W4-011）、W5 |
| T6 | 静态安全 / 依赖审计 / 脱敏 | 硬编码密钥、真实个人数据、本机绝对路径、`console.log`/`println!` 敏感信息、依赖漏洞（`cargo audit`、`pnpm audit --audit-level=high`）、`docs/16` §12.1 P0-S1 适用项 | GitHub Actions Linux job（依赖审计步骤，W1-002 合入后）；W8-018 静态扫描命令（见 D2/D4 用例） | 审计退出码 0（无 high 及以上漏洞）；扫描无匹配或命中项逐条核实为测试/展示页标注数据 | W1、W8 |
| T7 | Windows Tauri 构建与 Windows 11 真机验证 | Windows runner：`cargo test` + Tauri 构建；Windows 11 真机：CI 产物启动、AppShell 呈现、导航/路由走查、C1–C6 真实操作、重启保留、两档分辨率截图 | GitHub Actions Windows job（W1-002 合入后）；Windows 11 真机（用户/CI 产物下载后实测）；W8-018 记录 run 链接、产物 sha256、`winver`、截图 | Windows job 全部 step success；真机启动无崩溃、截图与操作记录归档 `reports/evidence/P0-S1/**`；产物 sha256 与 CI 产物一致 | W1（W1-002）、W4、W5、W8 |
| T8 | 文件级真实核验（E1–E4 流程文件 + C6 重启保留 + fixture 隔离） | E1：逐卡 PR/审核 PASS/W13 合并记录文件；E2：W13 合并记录与 main 健康报告；E3：W8 独立验收报告与证据文件；E4：W9 归档文件；C6：重启前后测试库文件与界面数据；fixture：`test_fixture` 标记、0112 seed 未被改动 | 固定 main commit 的仓库文件 + GitHub API/`gh` 查询 + 真机测试库文件；精确命令见 E1–E4 用例与 `fixtures/README.md` | 文件真实存在、路径/哈希/commit 可复核；记录与事实一致；无缺项 | W8（W8-018）、W13、W9 |

> 层级与 `docs/22` §7.2 的对应：T1–T3 = 单元测试 + 集成测试；T4/T5 = 契约测试 + 前端组件/页面测试（前端 Mock IPC 层测试 + 真实命令走查组合，见 `phases/P0-S1.md` §七最后一行）；T6 = 安全测试 + 依赖审计；T7 = 兼容（Windows 11）与视觉回归（1280×720 / 1440×900）；T8 = E2E/流程测试的文件级真实证据；性能只做冒烟观察（§2.2 第 2 条）。

### 3.2 执行环境（用户 2026-12-31 确认的硬规则）

| 环境 | 用途 | 允许 / 禁止 |
|-|-|-|
| 本地 Ubuntu Server（`ssh ubuntu-server`，`~/projects/creator-os-w8`） | 写码、编辑报告/用例/fixture、`git push` 分支 | 允许：`node --check`、`node .../generate-fixtures.mjs --self-test`、生成 `fixtures/output/test_fixture_*`、`grep`/`wc`/`git diff` 静态检查。禁止：`pnpm install/build/typecheck/test`、`cargo build/test/audit` 等任何编译/构建/测试，本地结果不得写入验收结论 |
| GitHub Actions（Linux runner） | 编译、类型检查、前端单测/构建、Rust 单测、迁移校验、绑定校验、依赖审计、`gate`（W1-002 合入后） | 唯一 CI 通过依据；W8-018 以固定 main commit 上的运行链接与日志为准 |
| GitHub Actions（Windows runner） | Rust 测试 + Tauri 构建与产物（W1-002 合入后） | Windows 产物来源；W8-018 记录 run 链接、job 结论、产物 `sha256` |
| Windows 11 真机 | 启动 CI 产物、AppShell/导航/页面走查、C1–C6 真实操作与重启保留、截图（1280×720 与 1440×900） | 记录系统版本（`winver` 输出）、产物 `sha256`、测试库路径（仅记录文件名/目录角色，不贴本机敏感绝对路径到报告正文，证据文件按 `docs/16` 脱敏） |

工具链锁定值（W1-001 入库）：Node.js `22.24.0`（`.nvmrc`）、pnpm `12.31.0`（`packageManager`）、Rust `1.101.0`（`rust-toolchain.toml`，组件 `rustfmt`、`clippy`）、`Cargo.lock`、`pnpm-lock.yaml`。

### 3.3 CI 门禁清单（A1 判据；W1-002 合入后为完整形态）

| CI 检查 | 触发 | 必含步骤 / 判据 | 证据 |
|-|-|-|-|
| Linux 全量 job | `pull_request`、`push main` | `cargo fmt --check`；`cargo clippy --all-targets -- -D warnings`；`cargo test`；`pnpm install --frozen-lockfile`；`pnpm typecheck`；`pnpm test`；`pnpm build`；依赖审计（`cargo audit`、`pnpm audit --audit-level=high`）；`pnpm ci:migrations`；`pnpm bindings:check` | `gh run view <run_id> --json jobs` 全部 step `success`；run URL 归档 `reports/evidence/P0-S1/A/` |
| Windows job | `pull_request`、`push main` | `cargo test`；Tauri 构建（不含打包/签名） | 同上；Windows job 日志 + 产物 `sha256` |
| `gate` 检查 | `pull_request` | PR 正文 7 行字段、放行令/批准文件存在性、diff 白名单（fail-closed） | `gh pr checks <n>` 含 `gate pass` |
| 禁止项 | 全部 workflow | 不得出现 `continue-on-error`、shell 恒真短路（双竖线 OR-true 写法）、条件跳过门禁步骤；核对命令：`grep -nF 'continue-on-error' .github/workflows/ci.yml` 与 `grep -nF "$(printf '\174\174') true" .github/workflows/ci.yml` 均无匹配（退出码 1） | workflow diff + grep 输出 |

> 现状说明（基准 `df35af3`）：main 上 `.github/workflows/ci.yml` 为 W1-001 最小 Linux bootstrap（job `Linux bootstrap`：fmt/clippy/Rust test/typecheck/test/build）；上表完整形态在 W1-002 合入后生效。W8-018 的 A1 验收以固定 main 上实际 workflow 与 run 日志为准，W1-002 未合入则 A1 判 FAIL 并列阻塞项。

---

## 四、测试数据与 fixture 工厂

### 4.1 fixture 工厂（`team/W8-测试与质量工程师/fixtures/generate-fixtures.mjs`）

| 项 | 规定 |
|-|-|
| 依赖 | 仅 Node 内置模块 `node:crypto`、`node:fs`、`node:os`、`node:path`；不新增依赖、不改 `package.json` |
| 头注释 | 首行注明「仅测试数据，不是业务代码，不修改 0112_seed_default_data.sql」 |
| 确定性 | 固定时间基准 `2026-01-01T00:00:00Z` + 固定偏移；UUID 由 `sha256("creator-os:test_fixture:v1:<key>")` 派生（UUID v4 形状、小写）；无当前时间/随机数；重复生成逐字节一致 |
| 输出 | `fixtures/output/test_fixture_reference.sql` 与 `.json`、`test_fixture_content.sql` 与 `.json`、`test_fixture_assets.sql` 与 `.json`、`test_fixture_manifest.json`（7 个文件，文件名全部以 `test_fixture_` 开头） |
| 记录数（稳定） | `users=1`、`platforms=6`、`creator_accounts=1`、`content_projects=4`、`project_stages=56`、`topics=5`、`topic_projects=5`、`scripts=3`、`script_versions=6`、`storyboard_versions=3`、`storyboard_shots=6`、`assets=6`、`project_tasks=0`；合计 102 条 |
| 标记覆盖 | 文件名以 `test_fixture_` 开头；SQL 每一行（含每条 `INSERT` 行末 `-- test_fixture`）含 `test_fixture`；JSON 顶层与每条记录含 `"fixture_marker": "test_fixture"`；记录名称/标题/描述/备注以 `[test_fixture]` 或 `test_fixture_` 开头 |
| 隔离 | 不连接任何数据库、不写真实库；默认只写 `fixtures/output/`（脚本拒绝写 `crates/`、`docs/`、`contracts/`、`phases/`、`apps/`、`templates/`、`.git/`、`.github/`、`migrations/`、`*.db`）；`--self-test` 只写 `os.tmpdir()` 并清理；自检前后比对 `0112_seed_default_data.sql` 的 sha256（当前 main 未合入该文件时为 `absent-unchanged`） |
| SQL 安全 | 只含 `INSERT INTO ...; -- test_fixture` 与注释；自检逐行断言不含 `UPDATE`/`DELETE`/`DROP`/`ALTER`/`PRAGMA`/`ATTACH`/`REPLACE` |
| 敏感内容 | 无真实密钥、无真实个人数据、无本机绝对路径；`assets.sha256` 为合成占位；自检断言输出不含 `C:\Users\`、`/home/<user>/`、`/Users/<user>/`、`file://`、`AKIA`、`ghp_`、`sk-` 模式 |
| 自检命令 | `node team/W8-测试与质量工程师/fixtures/generate-fixtures.mjs --self-test`：成功 stdout 含 `FIXTURE_SELF_TEST_OK files=7 records=102 ... cleanup=ok seed_0112=... sha256=...` 且退出码 0；失败 stderr 含 `FIXTURE_SELF_TEST_FAIL <原因>` 且退出码非 0 |
| 与 0112 seed 关系 | 不修改 0112 seed；fixture 的 owner/平台/默认账号为独立 `test_fixture_*` 合成数据，UUID 与 0112 的 8 个固定 UUID 不碰撞；测试库可同时拥有 0112 seed 行与 `test_fixture_*` 行 |

### 4.2 验收数据使用规则

1. **C1–C4、C6 真实操作**：使用 Windows 11 真机上的临时测试库（文件名/目录名带 `test_fixture` 标识，位于测试临时目录，不指向真实用户库）；新建数据统一使用 `[test_fixture]` 前缀名称。
2. **C5 有数据**：测试库执行 migrations（含 0112 seed）后导入 `test_fixture_reference.sql` + `test_fixture_content.sql` + `test_fixture_assets.sql`（6 条素材，覆盖 `image/video/audio/document` 与 `available/offline/pending/missing`）。
3. **C5 空态**：全新测试库只执行 migrations（含 0112 seed）+ `test_fixture_reference.sql` + `test_fixture_content.sql`，**不导入 `test_fixture_assets.sql`** → `assets` 表 0 行 → `/projects/:projectId/assets` 显示规范空态，不填假数据、不显示假进度。
4. **D 质量与 E 流程**：不依赖 fixture，直接在固定 main commit、CI 运行与真机/仓库文件上取证。
5. **禁止**：把 fixture 写入 0112 seed 或真实数据库；在验收报告中把 fixture 合成数据当作生产数据展示。

---

## 五、证据要求

### 5.1 证据类型与最低标准

| 代码 | 类型 | 最低标准 | 归档位置（W8-018） |
|-|-|-|-|
| E-CI | CI 运行证据 | GitHub Actions run URL + `gh run view <run_id> --repo xiaoxiaosail/creator-os --json jobs,conclusion,headSha,url` 原始输出（JSON）；必须对应固定 main commit 或其上 PR 的固定 commit | `reports/evidence/P0-S1/A/` 或 `reports/evidence/P0-S1/E/` 下的 `.json` 文件 |
| E-CMD | 命令与输出 | 精确命令原文 + 完整 stdout/stderr + 退出码；在固定 main commit 或固定测试对象上可复现 | `reports/evidence/P0-S1/{A..E}/*.txt` |
| E-TEST | 测试用例证据 | CI 日志中出现的精确测试名（如 `save_success_generates_v2_and_keeps_v1_unchanged`）+ 所在测试文件/二进制 + 汇总行（`test result: ok` / Vitest `Tests N passed`） | 随 E-CI 日志摘录保存为 `.txt` |
| E-SHOT | 截图 | PNG；视口 1280×720 与 1440×900（真机按窗口尺寸设置并记录）；文件命名含用例 ID 与场景；注明来源（CI Playwright 或 Windows 11 真机）；画面无裁剪关键区域、无占位假数据 | `reports/evidence/P0-S1/{B,C,D}/<用例ID>-*.png` |
| E-FILE | 文件/仓库证据 | 文件相对路径 + `git show <fixed-main>:<path>` / `sha256sum` / `ls` 输出；流程类证明 PR/审核/合并/归档文件真实存在且内容一致 | `reports/evidence/P0-S1/E/` 下的 `.txt` 或 `.md` 文件 |
| E-REVIEW | 审核与走查 | W10/W11 审核结论链接或记录（固定 commit SHA + 结论 PASS）；UI 走查（W11 兼 W12）逐项结论与截图路径 | `reports/evidence/P0-S1/E/*.md`、`walkthrough/*.md` |
| E-DEVICE | 真机证据 | Windows 11 版本输出（`winver` 或 `systeminfo` 摘录）、CI 产物 `sha256` 与真机文件 `Get-FileHash` 一致记录、真实操作步骤时间线 | `reports/evidence/P0-S1/B/` 或 `reports/evidence/P0-S1/C/` 下的 `.txt` 文件 |

### 5.2 通用禁令

1. 不接受仅口头声称可运行、转引其他文档而无实物、延迟补齐或推断类证据；每条结论必须附上表某一类可复核证据的路径或链接。
2. 不接受本地 Ubuntu Server 的编译/构建/测试输出作为验收依据；本地只允许 `node --check`、fixture `--self-test`、静态 `grep`/`wc`/`git diff`（且此类输出仅用于本卡 AC 与报告自身格式检查，不用于 A–E 功能结论）。
3. 截图不得复用其他窗口自制演示图；必须来自固定 commit 构建产物（CI Playwright 或 Windows 11 真机）。
4. 证据文件仅允许 `.md`、`.txt`、`.json`、`.png`（W8-018 卡 D-05）。
5. 证据脱敏：不出现真实密钥、token、个人邮箱/手机号、完整本机用户目录（按 `docs/16` §12.1 第 1 项与 `docs/22` §7.1 第 6 条）。

---

## 六、缺陷管理流程

### 6.1 严重级别（`templates/defect.md`）

| 级别 | 定义 | 对验收的影响 |
|-|-|-|
| P0 | 阻断：安全/数据损坏/主链路不可用（如启动崩溃、数据丢失、版本覆盖历史、密钥泄露） | 立即阻断；验收 FAIL |
| P1 | 阻断验收：A–E 条款不满足或关键证据缺失（如 v1 被覆盖、重启数据丢失、假数据） | 阻断验收；验收 FAIL |
| P2 | 不阻断但须修：非主链路缺陷、体验/一致性偏差 | 记录并跟踪；是否阻断由 W0 按条款裁定 |
| P3 | 建议：文案/样式/优化建议 | 记录，不阻断 |

### 6.2 流程

1. **发现与复现**：W8 在固定 main commit / 固定测试对象上复现，留存命令原文、输出、截图、日志；同一问题一单一缺陷。
2. **开单**：按 `templates/defect.md` 填 `BUG-P0S1-<序号>`（编号由 W9 归档确认）：编号、发现来源、关联任务卡/PR/commit、严重级别、是否阻断、修复责任窗口（W14 或原开发窗口，由 W9 路由）、现象与复现步骤、期望（写明条款号，如 `phases/P0-S1.md` §六 C3、契约 §1.1/§2.3）、实际、证据、影响与初步定位、违反条款、修复要求（含必须补充的回归测试）。
3. **路由**：W8 → W9（经用户转发）→ W9 路由 W14（或原开发窗口）修复；W8 不直接改业务代码、不跨卡修改。
4. **修复与复审**：修复方在独立分支提交 PR（附回归测试与证据），经 W10/W11 审核 PASS、W13 合并入 main；W8 在新固定 commit 上回归。
5. **回归与关闭**：W8 按原缺陷单复现步骤在固定 main commit 回归，输出「通过/不通过 + 证据」写回缺陷单「五、修复与回归记录」；不通过则保持开放并升级。
6. **统计**：W8-018 验收报告「三、缺陷统计」列出全部缺陷的编号、级别、描述、状态、是否阻断，并汇总「未解决 P0/P1 缺陷数」。未解决 P0/P1 缺陷数 > 0 时验收结论只能为 FAIL，并列出阻塞项、责任窗口、复验条件。
7. **缺陷单存放**：`team/W8-测试与质量工程师/reports/`（W8-018 期间随验收证据归档），并与 `reports/P0-S1-acceptance-report.md` 交叉引用。

---

## 七、偏移（L3/L4）统计口径

按 `docs/22` §11.2 分级与 §11.8 里程碑门禁：

| 级别 | 判定标准（摘要） | 典型示例 |
|-|-|-|
| L1 | 轻微偏移（格式/命名/注释/小文案） | 注释拼写、无害提交信息格式 |
| L2 | 范围/契约偏移 | 越白名单、改冻结 DTO/路由/枚举、提前做非目标、引入未批准依赖 |
| L3 | 语义/数据/安全偏移 | 缺失值填 0、覆盖历史版本、假数据、跳过审批、删断言/弱化测试、密钥进日志 |
| L4 | 流程/诚信偏移 | 伪造测试/截图/CI、隐瞒偏离、擅改规范/CI/验收标准、绕过审核/W13 合并、直推 main |

- 统计来源：W8 独立验收发现 + W10/W11/W13 审核/合并记录 + 各卡偏离申报 + 用户反馈；每条记录编号、级别、描述、关联任务卡/PR、处置（返工/回退/停线）、关闭状态、证据。
- 验收报告模板必须包含「四、L3 / L4 偏移统计」栏，汇总 `L3 数量`、`L4 数量`、`未关闭数`；**未关闭 L3/L4 数必须为 0** 才可判 PASS（`docs/22` §11.8、`templates/acceptance-report.md`）。
- 主动申报的偏离按原级从轻处置；未申报的 L2/L3 按高一级处理（隐瞒 L3 = L4）。

---

## 八、退出条件（阶段出口 / 验收通过条件）

W8-018 独立验收报告结论为 **PASS** 必须同时满足以下全部条件；任一不满足即判 **FAIL** 并列出阻塞项、责任窗口、复验条件：

1. A1–A3、B1–B3、C1–C6、D1–D4、E1–E4 共 20 条条款全部 PASS，逐条附具体证据（命令输出/测试名/CI 链接/截图/文件路径/章节）。
2. 未解决 P0/P1 缺陷数 = 0；未关闭 L3/L4 偏移数 = 0。
3. 固定 main commit 上 Linux + Windows 全量 CI 全绿，`gate` 检查通过；`main` 分支保护与必需检查生效；W13 main 全绿报告已出。
4. 21 张任务卡（20 张前置卡 + W8-017）全部合入 main，逐卡有审核 PASS（后端 W10、前端 W11、界面走查 W11 兼 W12）与 W13 合并记录，顺序符合依赖；W9 归档完整（任务包清单、审核与修复记录、合并顺序记录、验收报告、遗留问题清单）。
5. 验收证据文件真实存在于 `team/W8-测试与质量工程师/reports/evidence/P0-S1/**` 且仅 `.md/.txt/.json/.png`；报告引用的每条路径/链接可复核。
6. 最终由 W0 在收到「W8 独立验收 PASS + W13 合并后 main 全绿报告 + W9 归档完整」后宣布阶段通过（`phases/P0-S1.md` §六）。

---

## 九、A–E 条款 → 测试层级 / 用例 / 证据映射（20 条）

> 用例 ID 与 `team/W8-测试与质量工程师/reports/P0-S1-acceptance-cases.md` 一一对应；每条条款至少 1 条用例，实际 53 条。条款原文摘要以 `phases/P0-S1.md` 第六章为准。

| 条款 | 验收标准（阶段任务书原文摘要） | 测试层级 | 用例 ID | 主证据类型 | 关联任务卡 |
|-|-|-|-|-|-|
| A1 | main 受保护（PR + 审核 PASS + CI 绿 + W13 合并）；main 与 PR 上 CI 全绿（Linux：fmt/clippy/单测/TS 类型检查/前端单测/前端构建/依赖审计；Windows runner：Rust 测试 + Tauri 构建） | T5、T8、CI | A1-01、A1-02、A1-03 | E-CI、E-FILE、E-CMD | W1-002、W13 |
| A2 | 迁移 checksum 与编号门禁通过：已合并迁移未修改，新迁移在各自号段内且递增 | T2、T8 | A2-01、A2-02、A2-03 | E-CI、E-CMD、E-FILE、E-TEST | W1-002、W1-004、W2-005 |
| A3 | 版本锁定文件入库；无未提交锁文件的构建通过 | T2、CI | A3-01、A3-02 | E-CI、E-FILE、E-CMD | W1-001、W1-002 |
| B1 | Windows 11 实机（或 Windows CI 产物）`tauri dev`/构建产物可启动桌面 App，窗口呈现 AppShell（顶部栏、左侧导航、底部状态栏、内容区） | T7 | B1-01、B1-02 | E-CI、E-DEVICE、E-SHOT | W1-002、W4-010 |
| B2 | 14 项一级导航与 docs/18 §2.2 路由一一对应、可点击高亮；未启用页面显示占位（空状态提示），不报错、不白屏、不崩溃；非法路由/不存在对象有 404 或空态 | T4、T7 | B2-01、B2-02、B2-03 | E-TEST、E-CI、E-SHOT | W4-009、W4-010、W4-011、W5-013 |
| B3 | 至少一条真实 IPC 命令（建议 `project_list`）经 tauri-specta 绑定从 Rust 到前端贯通，无 mock | T3、T5、T7 | B3-01、B3-02 | E-TEST、E-CI、E-CMD、E-SHOT | W1-001、W1-003、W1-005、W2-006a、W4-011、W5-012 |
| C1 | 创建项目 → 列表出现 → 进入 `/projects/:projectId/overview`，项目头部与阶段条正确 | T3、T4、T7 | C1-01、C1-02 | E-TEST、E-SHOT、E-CMD | W2-006a、W4-010、W4-011、W5-012、W5-013 |
| C2 | 新建选题并关联到项目 → 选题页列表可见 | T3、T4、T7 | C2-01、C2-02 | E-TEST、E-SHOT、E-CMD | W2-006b、W5-013 |
| C3 | 创建文案 → 编辑 → 保存生成 v1 → 再改保存生成 v2；`version_number` 递增、v1 未被覆盖；版本列表可读并分别查看 v1、v2；`scripts.current_version_id` 指向 v2 | T3、T4、T7 | C3-01、C3-02、C3-03 | E-TEST、E-SHOT、E-CMD | W2-007a、W5-014 |
| C4 | 分镜：创建分镜版本（≥1 镜头，字段含镜头号、时长、景别、画面描述、旁白/字幕）→ 再次保存生成 v2 → 可读取两个版本及镜头内容；v1 未被覆盖 | T3、T4、T7 | C4-01、C4-02 | E-TEST、E-SHOT、E-CMD | W2-007b、W5-015 |
| C5 | `asset_list`/`asset_get` 可调用，有数据返回真实数据、无数据呈现规范空状态（不填假数据、不显示假进度） | T3、T4、T7 | C5-01、C5-02、C5-03 | E-TEST、E-SHOT、E-CMD、E-FILE | W2-008、W5-016 |
| C6 | 重启应用后项目、选题、素材、文案及历史版本、分镜及历史版本仍在 | T7、T8 | C6-01、C6-02 | E-DEVICE、E-SHOT、E-CMD、E-FILE | W1-004、W2-005~008、W5-012~016 |
| D1 | 单元/集成测试覆盖：版本只增不覆盖、`version_number` 递增、非法输入/非法状态被统一 `AppError` 拒绝、软删除/归档语义、分页；前端关键组件（列表、空态、错误态、版本切换）单测 | T1、T2、T3、T4 | D1-01、D1-02、D1-03、D1-04、D1-05 | E-CI、E-TEST、E-CMD | W1-003、W2-005~008、W4-009、W4-011、W5-012~016 |
| D2 | 无硬编码密钥、真实个人数据、本机绝对路径；日志无敏感信息；无伪造数据 | T1、T3、T6 | D2-01、D2-02、D2-03 | E-CMD、E-TEST、E-FILE | W1-003、W1-005、W4、W5、W8-017 |
| D3 | UI 走查（W11 兼 W12）：遵循 docs/03 与 docs/20 的语义令牌、状态（default/hover/focus/disabled/loading/error/empty），1280×720 与 1440×900 不破版；组件展示页可访问 | T4、T7 | D3-01、D3-02、D3-03、D3-04 | E-TEST、E-SHOT、E-REVIEW | W4-009、W4-010、W4-011、W5-012~016、W11 |
| D4 | 界面与接口均无"假数据"；未实现功能明确显示占位/空态 | T4、T5、T6、T7 | D4-01、D4-02、D4-03 | E-CMD、E-TEST、E-SHOT | W2-005~008、W4-010、W4-011、W5-012~016 |
| E1 | 每张任务卡单独 PR，取得对应审核 PASS（后端 W10、前端 W11，界面走查 W11/W12），由 W13 按顺序合并 | T8 | E1-01、E1-02 | E-FILE、E-REVIEW | 全部 21 卡、W10、W11、W13 |
| E2 | W13 出具合并记录与 main 健康报告（main 全绿） | T8 | E2-01、E2-02 | E-FILE、E-CI | W13 |
| E3 | W8 独立验收报告：覆盖 A–D 每一条，附命令输出/测试结果/截图/运行证据，结论 PASS | T8 | E3-01、E3-02、E3-03 | E-FILE、E-CMD | W8-018 |
| E4 | W9 归档完整：任务包清单、审核与修复记录、合并顺序记录、验收报告、遗留问题清单 | T8 | E4-01、E4-02 | E-FILE | W9 |

覆盖自查：A 3 条（3+3+2 用例）、B 3 条（2+3+2）、C 6 条（2+2+3+2+3+2）、D 4 条（5+3+4+3）、E 4 条（2+2+3+2）→ 20 条 / 53 条用例，无遗漏。

---

## 十、21 张任务卡与契约 v0.4 覆盖关系

> 说明：21 张卡 = 20 张前置卡（W1-001~005、W2-005/006a/006b/007a/007b/008、W4-009~011、W5-012~016、W8-017）+ 1 张验收卡 W8-018。契约 v0.4 共 27 条命令（C01–C27）、15 个迁移文件（0001、0100–0113）、14 个业务/数据表 + 1 个 seed、路由表与 7 类枚举。

| 序号 | 任务卡 | 窗口 | 契约 v0.4 覆盖（命令 / 表与迁移 / 路由 / 枚举 / 其他） | 主要验收条款 | 关键测试与证据（精确名） |
|-|-|-|-|-|-|
| 1 | W1-001 | W1 | Monorepo 脚手架、Tauri2/React 初始化、工具链与依赖锁定（`Cargo.lock`、`pnpm-lock.yaml`、`.nvmrc`、`rust-toolchain.toml`）、命令注册与绑定生成约定（`bindings:generate`/`bindings:check`）、临时 `app_ping`、最小 Linux CI；契约 §1.2/§1.3 | A3、A1（部分）、B3（前置） | `git ls-files Cargo.lock pnpm-lock.yaml .nvmrc rust-toolchain.toml`；CI `pnpm install --frozen-lockfile`；`pnpm bindings:check`；PR #34 已合入 |
| 2 | W1-002 | W1 | CI 门禁（Linux+Windows 全量）、`gate` 检查、迁移 checksum/编号脚本、`bindings:check`、依赖审计、分支保护说明；契约 §1.2 绑定校验、§3.2 迁移规则 | A1、A2、A3（CI 形态） | 固定 main 的 Linux/Windows run 全 success；`gate` pass；`grep -nF 'continue-on-error' .github/workflows/ci.yml` 与 `grep -nF "$(printf '\174\174') true" .github/workflows/ci.yml` 均无匹配；负向用例非零输出 |
| 3 | W1-003 | W1 | `crates/shared`：`AppError` 封闭 8 码（§1.1）、`PageRequest`/`PageResult<T>`（§2.1）、`ActorContext`（§1.2）、UUID/UTC 时间、脱敏；`specta::Type` | D1、D2、B3（前置） | `cargo test -p shared --test error_shape --test page_validation --test redact_cases --test actor_uuid_time` |
| 4 | W1-004 | W1 | SQLite 连接池 + PRAGMA（WAL/foreign_keys/busy_timeout=5000）+ `sqlx::migrate!` + 迁移 `0001_system_settings`（§三表清单、§1.1 `DB_BUSY`） | A2、C6、D1 | `cargo test -p infra-sqlite --test migrations_0001_system_settings --test migrations_0001_checksum`；`pnpm ci:migrations` |
| 5 | W1-005 | W1 | C01 `app_bootstrap`、C02 `app_health_get`；`AppState` 注入；删除 `app_ping`；绑定再生成与 `App.tsx` 示例替换；契约 §2.2、§1.1（health 5 键、`unavailable` 口径） | B3、D1、D2、D4 | `cargo test -p application --test app_bootstrap --test app_health`；`cargo test -p creator-desktop app_tests`；`grep -RnE -e 'app_ping' -e 'appPing' apps/desktop crates` 无匹配 |
| 6 | W2-005 | W2 | 迁移 `0100–0113`（users、platforms、creator_accounts、content_projects、project_stages、topics、topic_projects、assets、scripts、script_versions、storyboard_versions、storyboard_shots、project_tasks）+ 幂等 seed `0112`（§3.1）+ C03 `platform_list`；契约 §三、§3.1、§3.2 | A2、B3、C1–C6（数据前置）、D1 | `cargo test -p infra-sqlite --test migrations_0100_0113`（`fresh_migrate_creates_all_tables`、`foreign_key_check_empty`、`seed_rows_match_contract`、`seed_remigrate_is_noop`、`project_tasks_schema_and_empty`）；`cargo test -p application --test platform_list` |
| 7 | W2-006a | W2 | C04 `project_list`、C05 `project_get`、C06 `project_create`（同事务 14 行 `project_stages`、`PJ-YYYYMMDD-XXXX`）、C07 `project_update`、C08 `project_archive`；契约 §2.3、§五 `project_status`/`stage_code`/`stage_status` | B3、C1、D1 | `cargo test -p application --test project_commands`（`project_create_writes_14_stage_rows_in_tx`、`project_update_stale_revision_returns_version_conflict`、`archive_sets_status_not_deleted_at`、`list_default_excludes_archived_and_paginates` 等） |
| 8 | W2-006b | W2 | C09 `topic_list`、C10 `topic_get`、C11 `topic_create`（带 `project_id` 同事务写 `topic_projects`）、C12 `topic_update`、C13 `topic_archive`；契约 §2.3、§五 `topic_status`、`relation_type` | C2、D1 | `cargo test -p application --test topic_commands`（`topic_create_with_project_writes_topic_projects`、`topic_update_stale_revision_conflict`、`topic_archive_keeps_no_archived_column`、`topic_list_project_filter_and_pagination` 等） |
| 9 | W2-007a | W2 | C16 `script_create`（同事务 v1 + 回填 `current_version_id`）、C17 `script_list`、C18 `script_get`、C19 `script_version_create`（版本只增不覆盖、based_on 校验、revision 乐观锁）、C20 `script_version_list`（DESC）、C21 `script_version_get`；契约 §2.3/§2.4、§五 `script_status`/`version_source` | C3、D1 | `cargo test -p application --test script_commands`（`create_script_writes_v1_in_tx`、`version_create_increments_and_switches_current`、`v1_row_unchanged_after_v2`、`scripts_title_stays_v1_title`、`based_on_not_current_returns_version_conflict_with_details` 等） |
| 10 | W2-007b | W2 | C22 `storyboard_list`、C23 `storyboard_get`、C24 `storyboard_create`（仅首版）、C25 `storyboard_version_create`（MAX+1）、C26 `storyboard_shot_list`、C27 `storyboard_shot_update`（仅最新版本、父版本 revision 乐观锁）；契约 §2.4、§五 `storyboard_status` | C4、D1 | `cargo test -p application --test storyboard_commands`（`storyboard_create_only_first_else_conflict`、`storyboard_version_create_appends_max_plus_one_and_shots`、`storyboard_get_shots_sorted`、`shot_update_only_on_latest_version_precondition_failed`、`shot_update_stale_revision_version_conflict` 等） |
| 11 | W2-008 | W2 | C14 `asset_list`（全局只读、无 `project_id` 过滤）、C15 `asset_get`；契约 §2.4、§五 `media_type`/`storage_status`；不实现写入/导入/删除 | C5、D1、D4 | `cargo test -p application --test asset_queries`（`asset_list_empty_returns_empty_page`、`asset_list_filter_media_type_storage_status_keyword_escaped`、`asset_get_returns_contract_fields`、`asset_get_not_found_and_invalid_uuid` 等） |
| 12 | W4-009 | W4 | 设计令牌 + 22 个基础组件 + 8 态 + `StatusBadge` 全枚举标签与未知兜底（§5.1）+ `/dev/components` 展示页（`pages/showcase/**`，仅 DEV）；契约 §1.2、§五末行、§5.1 | D3、D4、D1（前端组件单测） | `pnpm test`：`all_22_components_exported_and_rendered_in_showcase`、`showcase_marks_dev_only_demo_data`、`status_badge_all_enum_labels_and_unknown_fallback`、`dialog_focus_trap_esc_and_focus_return`、`tables_pagination_and_empty_error_states` 等 |
| 13 | W4-010 | W4 | AppShell（TopBar/SideNav/StatusBar/内容区）、14 项一级导航、完整 HashRouter 路由表（全部 lazy）、占位页（9 阶段 + 12 模块）、`/dev/components` 仅 DEV 路由、`/404`、重定向；契约 §四、§1.3 | B1、B2、D3、D4 | `pnpm test`：`router_registers_exact_route_table_lazy`、`side_nav_14_items_aria_current_and_collapsed_tooltips`、`p1_placeholder_shows_coming_soon_not_disabled`、`project_routes_redirect_and_scripts_redirect`、`invalid_project_uuid_redirects_404`、`top_scripts_403_settings_not_registered`、`stage_bar_renders_14_stages_with_current`、`production_build_excludes_showcase_entry` |
| 14 | W4-011 | W4 | `src/ipc` 唯一调用入口（client/errors/types/index）、8 错误码全局映射（字段错误优先、`VERSION_CONFLICT` 透传 details）、Query 约定、`shared/state-views/**` 统一状态组件、`StartupPage.tsx` 真实调用 C01/C02；契约 §1.1、§1.2、§2.2 | B3、D3、D4、D1 | `pnpm test`：`ipc_client_unwraps_ok_and_error`、`error_mapping_covers_8_codes`、`version_conflict_passes_details`、`startup_bootstrap_success_renders_real_data_and_disabled_subsystems`、`startup_health_unavailable_banner_not_ok`、`startup_bootstrap_error_shows_error_state_and_retry` |
| 15 | W5-012 | W5 | `/projects` 项目列表（C04，分页/加载/错误/空态）+ `/projects/new` 精简 4 步向导（C01/C06，成功跳 `/projects/:projectId/overview`）；契约 §四 | C1、B3、B2、D1 | `pnpm test`：`project_list_empty_shows_empty_state`、`project_list_renders_real_rows_and_pagination`、`new_project_wizard_has_exactly_four_steps`、`new_project_submit_calls_project_create_and_navigates_overview`、`new_project_validation_error_maps_to_field_and_banner` |
| 16 | W5-013 | W5 | `/projects/:projectId/overview`（C05 项目头部 + 复用 W4-010 StageBar）+ `/projects/:projectId/topics`（C09/C11，新建选题带当前 `project_id` 关联）；契约 §四 | C1、C2、B2、D1 | `pnpm test`：`overview_renders_project_and_mapped_account_platform_names`、`overview_not_found_shows_not_found_card`、`overview_archived_shows_readonly_badge_no_redirect`、`overview_reuses_stage_bar_without_modifying_it`、`topics_empty_shows_empty_state`、`topics_renders_real_rows_and_pagination`、`topic_create_dialog_validates_and_calls_topic_create` |
| 17 | W5-014 | W5 | `/projects/:projectId/script`：C16 创建生成 v1、结构化字段编辑、C19 保存（revision + based_on=current）生成新版本、C20/C21 版本切换只读查看（VersionSwitcher）、`VERSION_CONFLICT`/校验错误处理、未保存离开确认；契约 §2.3/§2.4 | C3、D1、D3 | `pnpm test`：`create_script_generates_v1_without_extra_version_create`、`save_success_generates_v2_and_keeps_v1_unchanged`、`save_script_calls_version_create_with_revision_and_based_on_current`、`version_switcher_lists_versions_and_readonly_history`、`historical_version_has_no_save_or_edit`、`version_conflict_keeps_edits_and_shows_details` |
| 18 | W5-015 | W5 | `/projects/:projectId/storyboard`：C25 创建/追加分镜版本（≥1 镜头、`ShotInput` 字段约束）、真实选择项目文案版本（C17/C20）、C22 版本列表（不含 shots）+ C23 镜头读取、历史版本只读、最新版本镜头编辑（C27）；契约 §2.4、§四 | C4、D1、D3 | `pnpm test`：`create_first_version_via_c25_and_append_v2`、`old_version_is_readonly_latest_version_editable`、`script_version_selector_loads_script_list_then_versions`、`storyboard_create_uses_c25_not_c24`、`shot_input_validation_required_optional_and_unique_number`、`list_versions_use_c22_without_shots_then_get_shots_sorted`、`shot_update_requires_latest_version_and_current_revision` |
| 19 | W5-016 | W5 | `/projects/:projectId/assets` 素材只读页：C14 全局 `asset_list`（无 `project_id` 过滤）/C15 `asset_get`、空态、`storage_status`（可用/离线/待处理/缺失）显式状态；无导入/删除/编辑；契约 §2.4、§四 | C5、D3、D4 | `pnpm test`：`assets_page_calls_asset_list_without_project_id_filter`、`assets_page_empty_state_shows_no_fake_assets`、`asset_detail_dialog_loads_asset_get`、`storage_status_offline_and_missing_banner_and_badge`、`assets_loading_error_states_with_retry`、`assets_page_has_no_import_edit_delete_controls` |
| 20 | W8-017 | W8 | 不实现业务契约；按契约 v0.4 §一–§五、§5.1、§3.2 编写测试计划、验收用例（A–E 20 条）与 `test_fixture` fixture 工厂 | AC-1~AC-5（本卡）；支撑 A–E 全部 | `node --check .../generate-fixtures.mjs`；`node .../generate-fixtures.mjs --self-test`（`FIXTURE_SELF_TEST_OK files=7 records=102 ...`）；条款覆盖 grep 20/20 |
| 21 | W8-018 | W8 | 不实现业务契约；在固定 main commit 上按 W8-017 用例逐条独立验收 A–E 20 条 + 7 项前端走查（W11 S-11），产出 PASS/FAIL 报告、缺陷与 L3/L4 统计、证据目录 `reports/evidence/P0-S1/**` | E3（并覆盖 A–E 全部） | `reports/P0-S1-acceptance-report.md`；`reports/evidence/P0-S1/**`（仅 `.md/.txt/.json/.png`）；结论 PASS/FAIL |

覆盖核对：契约 27 条命令全部有且仅有归属卡（C01/C02→W1-005；C03→W2-005；C04–C08→W2-006a；C09–C13→W2-006b；C14/C15→W2-008；C16–C21→W2-007a；C22–C27→W2-007b），15 个迁移文件全部有归属（0001→W1-004；0100–0113→W2-005），路由表与枚举无遗漏卡（见上表各卡「契约 v0.4 覆盖」列）。W8-017/018 不新增/不改动任何契约项。

---

## 十一、风险与应对

| 风险 | 影响 | 应对 |
|-|-|-|
| W1-002 尚未合入（基准 `df35af3` 仅有 W1-001 最小 Linux CI） | A1/A2 的 Linux+Windows 全量门禁、`gate`、迁移脚本、依赖审计在 W8-018 时若仍未合入则无证据 | 验收用例已写明 W1-002 合入后的精确检查；W8-018 固定 main 前确认 W1-002 已合入，未合入即 A1 判 FAIL 并列阻塞项报 W9 |
| Windows runner Tauri 构建耗时/失败 | B1、C1–C6 真机验证缺产物 | W1-002 负责 Windows job 可重复构建；W8-018 记录 run 链接与失败日志，按缺陷单报 W9；不得用本地替代 |
| 前端测试名与任务卡 AC 不一致 | 验收用例引用测试名无法命中 | 验收用例按各卡 AC 证据列固定测试名；W8-018 执行时以固定 main 的 `pnpm test` 实际输出为准，缺失即按对应条款判 FAIL 提缺陷单（不改验收标准） |
| 真机测试库误写真实数据 | 数据污染/合规风险 | 只使用临时测试库（路径带 `test_fixture` 标识、位于测试临时目录）；fixture 脚本不连接数据库；报告不记录完整用户目录 |
| 证据缺失/不可复现（虚假 CI 链接、截图非固定 commit） | 验收结论不可信 | 证据必须含 run URL + commit SHA；截图目录与用例 ID 绑定；E3-02 抽样复跑命令核对 |
| 21 卡合并顺序或审核 PASS 记录缺失 | E1/E2 不满足，阶段无法关闭 | E1-01/E1-02/E2-01/E2-02 逐卡核对 PR、审核结论、W13 合并记录与 main 健康报告；缺口即列 FAIL 阻塞项 |
| 跨卡契约漂移（字段/路由/枚举/错误码被改名） | 测试断言与契约不一致或掩盖偏移 | T5 契约静态核对 + D1-02 错误码封闭断言 + 验收用例逐条引用契约条款号；发现偏移提缺陷单并记 L2/L3 |
| 性能压测样本量不足（仅小样本冒烟） | 性能结论不充分 | 按 §2.2 第 2 条列为观察项，不作 P0-S1 阻断项；W8-018 实测记录耗时，P0-S2 再执行大样本基线 |

---

## 十二、变更与维护

- 本计划由 W8 在 `P0S1-W8-017` 编写，随 PR 提交 W10 主审 + W11 复核；审核意见修改以追加 commit 更新 PR 固定 commit。
- 本计划不修改 A–E 条款；任务卡/契约/阶段任务书变更由 W0 批准后，由 W9 通知 W8 以新任务卡更新本计划与验收用例。
- 验收用例与 fixture 输出变更时，同步更新 `fixtures/README.md` 与 `fixtures/output/test_fixture_manifest.json`（由脚本重新生成）。
- 本计划版本记录：v1.0（2026-12-31，初版，基线 `df35af3f443e443b4c280dad4d0676d71913b43b`）。
