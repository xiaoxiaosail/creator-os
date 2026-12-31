# Creator OS 团队协作仓库

Creator OS 是面向内容团队的创作操作系统；本仓库包含团队协作规则、冻结文档与产品代码（当前处于 **P0-S1** 阶段）。

## 仓库地图

| 目录 | 一句话说明 |
|-|-|
| [`docs/`](docs/基线索引.md) | **冻结规范（只读）**：`docs/01`–`22` 产品/技术规范、[基线索引](docs/基线索引.md)、[角色架构与业务流程](docs/角色架构与业务流程.md) |
| [`phases/`](phases/README.md) | **阶段维度**：全阶段路线图与各阶段任务书（W0 执笔，用户确认后冻结） |
| [`contracts/`](contracts/README.md) | **跨窗口契约**：契约冻结表与变更记录（W13 维护，W0 批准） |
| [`team/`](team/README.md) | **角色维度**：17 个窗口各一个文件夹，含启动提示词、任务包、反馈、报告 |
| [`templates/`](templates/task-card.md) | **统一模板**：阶段任务书、契约冻结表、任务卡、反馈、变更单、缺陷单、验收报告、岗位参考卡 |

## 一页运转流程

`用户方向` → **W0**《阶段任务书》 → **W9** 拆任务卡与派发提示词 → **W10/W11/W12** 前置评审 → **W0** 终审冻结 → **用户** 派发 → **W1–W7** 开发提 PR → **W10/W11/W12** 独立审核（未过交 **W14** 修复、原审核复审） → **W13** 合并并确认 main 全绿 → **W8** 独立验收 → **W0** 阶段验收。

- W0 批准契约、范围与验收变更；任务状态以 [`team/W9-项目秘书-任务调度与提示词工程师/board/STATUS.md`](team/W9-项目秘书-任务调度与提示词工程师/board/README.md) 与 PR 为准。
- 一张任务卡 = 一个主责窗口 = 一个独立分支 = 一个 PR = 一次独立审核。

## 开窗口三步

1. 打开对应角色文件夹里的 `prompt.md`，例如 [`team/W1-平台底座工程师/prompt.md`](team/W1-平台底座工程师/prompt.md)。
2. 把其中的代码块整段复制，作为新窗口的第一条消息（或系统提示词）。
3. 再发送 [`team/README.md`](team/README.md) 中的入岗确认指令；通过后，把任务包（`team/W{n}-…/tasks/{task_id}.md`）和派发提示词粘贴给它。

## 关键入口

- [文档基线索引](docs/基线索引.md)
- [角色架构与业务流程](docs/角色架构与业务流程.md)
- [团队角色总览与开窗说明](team/README.md)
- [阶段目录说明](phases/README.md)
- [契约目录说明](contracts/README.md)

---

## 产品代码与开发约定（P0-S1 起）

> 上方“仓库地图”保持团队协作仓库口径不变；产品代码位于 `apps/`、`crates/`、`scripts/` 与 `.github/workflows/`。

### 工具链与版本锁定

| 项 | 锁定值 | 文件 |
|-|-|-|
| Node.js | `22.24.0` | `.nvmrc` |
| pnpm | `12.31.0`（`packageManager: "pnpm@12.31.0"`） | 根 `package.json`、`pnpm-lock.yaml` |
| Rust | `1.101.0`（含 `rustfmt`、`clippy`） | `rust-toolchain.toml`、`Cargo.lock` |
| 前端依赖锁 | 由 pnpm 锁定 | `pnpm-lock.yaml` |

### 目录与 crate 名

- `apps/desktop`：前端 React + TypeScript + Vite + Tailwind CSS + shadcn/ui（Radix primitives）+ lucide-react + React Router（HashRouter）+ TanStack Query + Zod + react-hook-form + @hookform/resolvers；测试/截图工具链 Vitest + @testing-library/* + jsdom + Playwright。
- `apps/desktop/src-tauri`：Tauri 2 壳与组合根；Cargo `package.name = "creator-desktop"`，库名 `creator_desktop_lib`。
- `crates/shared`（crate `shared`）：公共类型骨架（W1-003 补 error/page/id/time/actor/redact）。
- `crates/domain`（crate `domain`）：领域层骨架。
- `crates/application`（crate `application`）：应用层骨架。
- `crates/infra-sqlite`（crate `infra_sqlite`）：SQLite 基础设施骨架（SQLx 从 W1-004 引入）。
- `apps/desktop/src/ipc/bindings.ts`：tauri-specta 生成绑定，只允许由绑定生成命令写入，禁止手改。
- `scripts/screenshot.mjs`：Playwright 截图脚本占位。

### 脚本

| 命令 | 说明 |
|-|-|
| `pnpm dev` | 启动前端 Vite 开发服务器（端口 1420） |
| `pnpm build` | Vite 生产构建（输出 `apps/desktop/dist`） |
| `pnpm typecheck` | 前端 TypeScript 类型检查（`tsconfig.json` + `tsconfig.node.json`） |
| `pnpm test` | 前端单测（Vitest）；W1-001 仅搭工具链，暂无前端业务测试（`--passWithNoTests`） |
| `pnpm test:e2e` / `pnpm screenshot` | 运行 `scripts/screenshot.mjs`（Playwright 占位，支持 `baseURL` 环境变量，输出 1280×720 与 1440×900 两张图到 `screenshots/`） |
| `pnpm bindings:generate` | 运行 `export_bindings`，生成 `apps/desktop/src/ipc/bindings.ts` |
| `pnpm bindings:check` | 重新生成绑定并执行 `git diff --exit-code -- apps/desktop/src/ipc/bindings.ts`（CI Linux job 必跑；改了 Rust 命令/DTO 未重生成绑定即失败） |
| `pnpm ci:migrations` | 迁移 checksum / 编号校验（`scripts/check-migrations.mjs`，以 `origin/main` 已合入迁移为基线，fail-closed；CI 必跑） |
| `pnpm gate` | PR 门禁检查（`scripts/check-gate.mjs`：正文固定 7 行、放行令/批准文件以 base main 树为准、diff 白名单；CI job `gate` 执行） |
| `pnpm gate:self-test` | `gate` 内置正反用例（临时 git 仓库真实执行，正例退出码 0、反例非零） |

### 启动、测试与构建

- 前置版本：Node.js `22.24.0`、pnpm `12.31.0`、Rust `1.101.0`。
- 安装依赖：`pnpm install --frozen-lockfile`。
- 前端检查：`pnpm typecheck`、`pnpm test`、`pnpm build`。
- Rust 检查：`cargo fmt --check`、`cargo clippy --all-targets -- -D warnings`、`cargo test`。
- 开发与构建环境约定：代码只在本地 Ubuntu Server 编写并 push 到 GitHub；编译、测试、构建只在 GitHub Actions 执行，本地不编译、不以本地输出作为验收依据。

### CI 门禁命令（`.github/workflows/ci.yml` + `.github/workflows/gate.yml`，W1-002 扩展）

- `ci.yml`（workflow `CI`）：触发 `pull_request`（opened/synchronize/reopened 默认类型）与 `push` 到 `main`，跑 `Linux`、`Windows` 两个 job。
- `gate.yml`（workflow `Gate`）：触发 `pull_request` 的 `opened / synchronize / reopened / edited / ready_for_review`，只跑 `gate` 一个 job。加 `edited` 是因为 PR 正文的「固定 commit」要在 push 之后更新，正文编辑只触发 `gate` 重跑、不会重复跑 Linux/Windows。

全部 job 失败即红（无 `continue-on-error`、无 `|| true`、无门禁步骤被条件跳过）：

| job（检查名） | 工作流 / 运行环境 | 实际执行的命令 |
|-|-|-|
| `Linux` | `ci.yml` / `ubuntu-latest` | `actions/checkout`（`fetch-depth: 0`）→ `git fetch origin main:refs/remotes/origin/main` → `pnpm ci:migrations` → `pnpm install --frozen-lockfile` → `cargo fmt --check` → `cargo clippy --all-targets -- -D warnings` → `cargo test` → `pnpm typecheck` → `pnpm test` → `pnpm build` → `pnpm bindings:check` → `cargo install cargo-audit --locked` + `cargo audit` → `pnpm audit --audit-level=high`（高危阻断） |
| `Windows` | `ci.yml` / `windows-latest` | `pnpm install --frozen-lockfile` → `cargo test` → `pnpm build` → `cargo build --release -p creator-desktop`（Tauri 构建；不打包、不签名） |
| `gate` | `gate.yml` / `ubuntu-latest`（仅 `pull_request` 及其编辑事件） | `actions/checkout`（`fetch-depth: 0`）→ `git fetch origin main:refs/remotes/origin/main` → `node scripts/check-gate.mjs`（正文取自 `github.event.pull_request.body`，head 取自 `github.event.pull_request.head.sha`） |

- 工具链：Node 版本读 `.nvmrc`（`22.24.0`），pnpm 固定 `12.31.0` 并启用 pnpm store 缓存，Rust 工具链读 `rust-toolchain.toml`（`1.101.0`，含 `rustfmt`/`clippy`）并启用 Rust 缓存；Windows runner 使用系统自带的 MSVC 构建工具与 WebView2 运行时。
- 迁移校验（`scripts/check-migrations.mjs`，fail-closed）：取不到 `origin/main` 直接失败；已合入迁移被修改/删除（blob SHA-256 不一致）失败；新迁移文件名必须命中契约 §3.2.3.1 固定清单；`0001–0099` 与 `0100–0199` 两个号段各自内部连续递增，跨号段不算跳号；逐文件输出 `OK/FAIL` 行，失败非零退出。
- 绑定一致性：`pnpm bindings:check` 重新运行 `export_bindings` 后 `git diff --exit-code -- apps/desktop/src/ipc/bindings.ts`，改动 Rust 命令/DTO 却未提交重生成的绑定即失败。
- `gate`（`scripts/check-gate.mjs`，fail-closed）：① PR 正文必须是固定 7 行字段（放行令 / 任务卡 / W0 批准文件 / 基准 commit / 固定 commit / 改动白名单核对 / 转交），缺任一、值为空、出现多余行、`固定 commit` 不等于 PR head 均失败；② 放行令文件（`team/W0-项目经理/decisions/*放行令-R{NN}-*.md`）与 W0 批准文件路径以 PR base（`origin/main`）树为准存在，文档 PR 批准前可写“待 W0 审批（依据放行令 Rxx）”，开发 PR 必须给出 base 树中已存在的 W0 批准文件路径；③ diff 白名单：开发 PR 解析任务卡 `## 三、允许修改路径白名单` 表第 1 列全部反引号路径（反引号外只允许空白/分隔符，出现中文或其他说明即解析失败；仅允许精确路径、`path/**`、`path/<dir>/*`），另允许本窗口 `team/<窗口>/feedback/<task_id>.md` 与 `team/<窗口>/notes/**`；文档 PR 按放行令“产出路径”解析；④ 任一项取不到或解析失败一律非零退出并输出缺失字段/越界文件/解析错误清单。本地可用 `pnpm gate:self-test` 跑正反用例。
- 首次运行 `scripts/check-gate.mjs` 的 PR 若报错，按输出的问题清单修正 PR 正文或范围；门禁不放宽。

### 仓库设置说明（需用户或 W13 在 GitHub 仓库设置中完成）

以下为 GitHub 仓库侧配置，**不由代码修改、不假设已配置**，须由用户或 W13 在 `xiaoxiaosail/creator-os` 的仓库设置中完成：

1. **保护 `main` 分支**（Settings → Branches / Rulesets）：启用分支保护规则，要求合并前必须通过 Pull Request，禁止直接 push。
2. **把 `gate` 设为必需状态检查（required status check）**：在 `main` 的分支保护/规则集中勾选 “Require status checks to pass before merging”，搜索并添加检查名 **`gate`**（与 `.github/workflows/gate.yml` 中 job 名 `gate` 完全一致）。建议同时把 `Linux`、`Windows` 设为必需检查。
3. 检查名来自 GitHub Actions job 名；若以后重命名 job 必须同步更新分支保护里的必需检查，否则会变成“永远等待”的检查。
4. 本仓库的 CI 不需要额外 secret（`GITHUB_TOKEN` 由 Actions 自动提供，`permissions: contents: read` 即可）；`cargo audit` / `pnpm audit` 走公共漏洞库，无需配置凭证。
5. 自动化上线前，`gate` 的同等校验由 W13 按《流程硬门禁规则》§六 人工执行；上线后以 `gate` 检查结果为准。若 `gate` 尚未设为必需检查，W13 合并前仍须人工确认 `gate` 绿。

### 分支与提交约定

- 一卡一分支一 PR：本卡分支 `w1/P0S1-W1-001`；只推自己分支，不直接推 `main`。
- 提交信息：`{type}({scope}): {summary}`（`feat` / `fix` / `test` / `docs` / `refactor` / `chore`）。
- 不提交构建产物、数据库文件、密钥、`.env`；`Cargo.lock` 与 `pnpm-lock.yaml` 必须入库。
- 命令注册约定：`apps/desktop/src-tauri/src/lib.rs` 仅做一次 Builder 装配并调用 `commands::register(builder)`；`commands/mod.rs` 集中注册命令；`state.rs` 预留 `AppState` 注入点；临时示例命令 `app_ping` 位于 `commands/system.rs`（非冻结命令，W1-005 删除且绑定不得残留）。
- 前端唯一 invoke 入口为 `src/ipc`：Rust 命令经 tauri-specta 生成类型化绑定到 `src/ipc/bindings.ts`；`App.tsx` 当前为脚手架临时示例（W4-010/011 替换/移除），不直接调用 `@tauri-apps/api/core` 的 `invoke`。

### 依赖清单（直接依赖）

#### Rust（Cargo workspace，版本在根 `Cargo.toml` 统一声明）

| 名称 | 版本 | 用途 | 所在 crate |
|-|-|-|-|
| `tauri` | `2.13.1`（features 含 `specta`） | Tauri 2 桌面应用框架 | `apps/desktop/src-tauri` |
| `tauri-build` | `2.8.1` | Tauri 构建脚本 | `apps/desktop/src-tauri` |
| `tauri-specta` | `2.0.0`（features: `derive`, `typescript`） | 命令绑定生成 | `apps/desktop/src-tauri` |
| `specta-typescript` | `0.1.0` | TypeScript 绑定导出器 | `apps/desktop/src-tauri` |
| `specta` | `2.0.0`（features: `derive`） | 类型元数据 / DTO derive | `crates/shared`、`crates/application`、`apps/desktop/src-tauri`（`collect_commands!` 展开需要） |
| `serde` | `1.0.230`（features: `derive`） | 序列化/反序列化 | `crates/shared`、`crates/application`、`apps/desktop/src-tauri` |
| `serde_json` | `1.0.158` | JSON 处理 | `crates/shared`、`apps/desktop/src-tauri` |
| `uuid` | `1.30.1`（features: `v4`, `serde`） | ID 生成（UUID v4） | `crates/shared` |
| `chrono` | `0.4.46`（features: `serde`） | UTC 时间处理 | `crates/shared` |
| `thiserror` | `2.0.28` | 错误类型 derive | `crates/shared` |

#### 前端（`apps/desktop`）

- 运行依赖：`react` `19.3.1`、`react-dom` `19.3.1`、`@tauri-apps/api` `2.13.0`、`lucide-react` `1.98.0`、`react-router-dom` `7.18.8`、`@tanstack/react-query` `5.109.0`、`zod` `4.6.7`、`react-hook-form` `7.94.0`、`@hookform/resolvers` `7.1.2`、`@radix-ui/react-slot` `1.5.6`、`class-variance-authority` `0.7.1`、`clsx` `2.1.1`、`tailwind-merge` `3.7.3`。
- 开发依赖：`typescript` `5.9.3`、`vite` `6.4.6`、`@vitejs/plugin-react` `4.7.0`、`tailwindcss` `3.4.19`、`tailwindcss-animate` `1.0.7`、`postcss` `8.5.35`、`autoprefixer` `10.7.1`、`vitest` `3.2.7`、`@testing-library/react` `16.3.3`、`@testing-library/user-event` `14.6.15`、`@testing-library/jest-dom` `6.10.0`、`jsdom` `26.1.0`、`playwright` `1.66.1`、`@types/node` `22.20.8`、`@types/react` `19.3.4`、`@types/react-dom` `19.3.0`。
