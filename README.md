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
| `pnpm bindings:check` | 重新生成绑定并执行 `git diff --exit-code -- apps/desktop/src/ipc/bindings.ts`（由 W1-002 接入 CI） |

### 启动、测试与构建

- 前置版本：Node.js `22.24.0`、pnpm `12.31.0`、Rust `1.101.0`。
- 安装依赖：`pnpm install --frozen-lockfile`。
- 前端检查：`pnpm typecheck`、`pnpm test`、`pnpm build`。
- Rust 检查：`cargo fmt --check`、`cargo clippy --all-targets -- -D warnings`、`cargo test`。
- 开发与构建环境约定：代码只在本地 Ubuntu Server 编写并 push 到 GitHub；编译、测试、构建只在 GitHub Actions 执行，本地不编译、不以本地输出作为验收依据。
- CI：`.github/workflows/ci.yml` 为 W1-001 最小 Linux bootstrap job（PR 触发：`cargo fmt --check`、`cargo clippy --all-targets -- -D warnings`、`cargo test`、`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm test`、`pnpm build`）；Windows job、`gate`、迁移/绑定校验由 W1-002 扩展。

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
