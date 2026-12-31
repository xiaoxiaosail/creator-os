# W8 fixture 工厂说明（P0-S1 · `test_fixture`）

> 仅测试数据，不是业务代码；不修改 `crates/infra-sqlite/migrations/0112_seed_default_data.sql`（0112 默认 seed），不连接/不写入任何真实数据库。

| 项 | 内容 |
|-|-|
| 任务卡 | `P0S1-W8-017`（W8 测试与质量工程师） |
| 脚本 | `team/W8-测试与质量工程师/fixtures/generate-fixtures.mjs` |
| 依赖 | 仅 Node 内置模块 `node:fs`、`node:path`、`node:os`、`node:crypto`；无外部依赖、不改 `package.json` |
| 输出目录 | `team/W8-测试与质量工程师/fixtures/output/`（7 个 `test_fixture_*` 文件，确定性可复现） |
| 自检 | `node team/W8-测试与质量工程师/fixtures/generate-fixtures.mjs --self-test` |
| 关联用例 | `reports/P0-S1-acceptance-cases.md` 的 C1–C6、D1、D4；`reports/P0-S1-test-plan.md` §4 测试数据 |

## 一、命令

```bash
# 1) 语法静态检查（允许的本地轻量检查，不作为 CI/验收结论）
node --check team/W8-测试与质量工程师/fixtures/generate-fixtures.mjs

# 2) 重新生成 fixtures/output/test_fixture_*.sql|json（确定性，重复运行逐字节一致）
node team/W8-测试与质量工程师/fixtures/generate-fixtures.mjs

# 3) 自检（临时目录生成两次并校验；成功退出码 0，stdout 含 FIXTURE_SELF_TEST_OK）
node team/W8-测试与质量工程师/fixtures/generate-fixtures.mjs --self-test

# 4) 可选：输出到指定目录（拒绝写入仓库 crates/docs/contracts/phases/apps/templates/.git/.github 与 migrations）
node team/W8-测试与质量工程师/fixtures/generate-fixtures.mjs --out <dir>
```

自检成功输出格式（真实输出以 `feedback/P0S1-W8-017.md` 粘贴为准）：

```text
FIXTURE_SELF_TEST_OK files=7 records=102 users=1 platforms=6 creator_accounts=1 content_projects=4 project_stages=56 topics=5 topic_projects=5 scripts=3 script_versions=6 storyboard_versions=3 storyboard_shots=6 assets=6 project_tasks=0 repeat_identical=true marker_coverage=100% cleanup=ok seed_0112=absent-unchanged sha256=<manifest sha256>
```

失败时 stderr 输出 `FIXTURE_SELF_TEST_FAIL <原因>` 并以非零退出码结束（不写默认输出目录、不残留临时目录）。

## 二、输出文件（`fixtures/output/`）

| 文件 | 内容 | 记录数 | 装载顺序 |
|-|-|-|-|
| `test_fixture_reference.sql` / `.json` | `users`（1 个 `test_fixture` owner）、`platforms`（6 个：`test_fixture_douyin` / `test_fixture_xiaohongshu` / `test_fixture_wechat_channels` / `test_fixture_bilibili` / `test_fixture_kuaishou` / `test_fixture_wechat_official`）、`creator_accounts`（1 个默认账号，platform 指向 `test_fixture_douyin`） | 8 | 1 |
| `test_fixture_content.sql` / `.json` | `content_projects`（4：主测试/第二/分镜/归档）、`project_stages`（56 = 4 × 14 阶段）、`topics`（5，含 1 归档）、`topic_projects`（5，`relation_type='manual'`）、`scripts`（3，`title` 固定为 v1 标题、`current_version_id` 指向 v2）、`script_versions`（6 = 3 × v1/v2）、`storyboard_versions`（3 = p1 v1/v2 + p3 v1）、`storyboard_shots`（6 = 3 + 2 + 1）。`project_tasks` 按契约 v0.4 §3.2 为 0 行，不写入 | 88 | 2 |
| `test_fixture_assets.sql` / `.json` | `assets`（6：image×2、video×1、audio×1、document×2；storage_status：available×3、offline×1、pending×1、missing×1） | 6 | 3 |
| `test_fixture_manifest.json` | 标记规则、计数（`counts` / `total_records=102`）、6 个数据文件的 `sha256`/`bytes`、SQL 装载顺序、空素材态用法、不触碰声明 | — | — |

合计 **102 条记录**（不含 manifest）。`assets` 独立成文件，便于构造素材空态：只导入 `reference` + `content`、不导入 `assets` → `assets` 表 0 行，页面应显示空态（用例 C5-02）。

## 三、`test_fixture` 标记规则（全部记录/文件名/备注）

1. **文件名**：全部以 `test_fixture_` 开头（含 `test_fixture_manifest.json`）。
2. **SQL**：每一行（含表头注释与每条记录）都含 `test_fixture`；每条 `INSERT` 行以 `-- test_fixture` 结尾；文件头注明「仅测试数据，不是业务代码」「禁止导入真实数据库」「不修改 0112_seed_default_data.sql」。
3. **JSON**：顶层 `"fixture_marker": "test_fixture"`；`data` 中每条记录含 `"fixture_marker": "test_fixture"`。
4. **记录文本字段**：`username` / `platform_code` / `account_identifier` / `file_name` / `original_file_name` 以 `test_fixture_` 开头；`display_name` / `platform_name` / `name` / `project_name` / `title` / `description` / `primary_goal` / `target_audience` / `core_angle` / `audience_need` / `content_value` / `differentiation` / `marketing_goal` / `opening` / `body` / `ending` / `call_to_action` / `publish_caption` / `change_summary` / `visual_description` / `voiceover` / `subtitle` / `location` 等以 `[test_fixture]` 开头或含 `test_fixture`。
5. **无文本列的关联/子表记录**（`project_stages`、`topic_projects`、`storyboard_shots` 的数值/时间字段）：SQL 记录行以 `-- test_fixture` 标记、JSON 记录含 `fixture_marker`；其 `id` 均由 `creator-os:test_fixture:v1:<key>` 的 sha256 确定性派生（UUID v4 形状、小写、全表唯一、与 0112 seed 的 8 个固定 UUID 不碰撞）。

## 四、隔离与安全约束（自检逐项校验）

- **不写真实数据库、不改 0112 seed**：脚本不打开任何数据库连接；默认只写 `fixtures/output/`；`--self-test` 只写系统临时目录（`os.tmpdir()`）并清理；自检前后对 `crates/infra-sqlite/migrations/0112_seed_default_data.sql` 取 sha256 比对（当前 main 尚未合入该文件时为 `absent-unchanged`）。
- **输出目录保护**：`assertSafeOutDir` 拒绝仓库根、`crates/`、`docs/`、`contracts/`、`phases/`、`apps/`、`templates/`、`.git/`、`.github/`、任何 `migrations/` 路径与 `*.db`/`*.sqlite` 目标。
- **SQL 只读安全**：生成物只含 `INSERT INTO ...; -- test_fixture` 与 `-- test_fixture` 注释，不含 `UPDATE` / `DELETE` / `DROP` / `ALTER` / `PRAGMA` / `ATTACH` / `REPLACE`（自检逐行断言）。
- **无敏感/本机路径**：自检断言输出不含 `C:\Users\`、`/home/<user>/`、`/Users/<user>/`、`file://`、`AKIA...`、`ghp_...`、`sk-...` 等真实密钥/绝对路径模式；素材 `sha256` 字段为合成占位（`sha256("creator-os:test_fixture:asset:<nn>")`），不代表任何真实文件。
- **确定性**：固定时间基准 `2026-01-01T00:00:00Z` + 固定偏移秒数；UUID 由 key 派生；无 `Date.now()`/`Math.random()`；两次独立生成逐字节一致（自检比较）。
- **不新增依赖**：只 import `node:crypto`、`node:fs`、`node:os`、`node:path` 四个 Node 内置模块（脚本位置用 `import.meta.dirname` 取得，无 `node:url`、无 `node:child_process`、无第三方包）。

## 五、在验收中的用法

1. **临时测试库装载**（仅临时/测试 SQLite 文件，禁止真实库）：

   ```bash
   # 示例：临时库文件位于系统临时目录或测试工作目录，文件名带 test_fixture
   sqlite3 /tmp/creator-os-test_fixture-e2e.db < team/W8-测试与质量工程师/fixtures/output/test_fixture_reference.sql
   sqlite3 /tmp/creator-os-test_fixture-e2e.db < team/W8-测试与质量工程师/fixtures/output/test_fixture_content.sql
   sqlite3 /tmp/creator-os-test_fixture-e2e.db < team/W8-测试与质量工程师/fixtures/output/test_fixture_assets.sql
   ```

   若测试库先由应用迁移（含 0112 seed）创建，fixture 只追加 `test_fixture_*` 行，不改写 0112 seed 的 owner/平台/默认账号行（UUID 不碰撞）。
2. **素材空态**：仅导入 `reference` + `content`（不导入 `assets`），`SELECT COUNT(*) FROM assets` 须为 0，对应 C5-02。
3. **E2E 走查**（C1–C6）：可直接使用 fixture 中的 `content_projects`（如主测试项目 `PJ-20260101-TF01`、`[test_fixture] 主测试项目`）与 3 个分镜版本 / 6 条素材作为「已有数据」起点；新建操作使用界面完成（项目名/选题/文案/分镜均带 `[test_fixture]` 前缀），重启保留证据见 C6-01/C6-02。
4. **清理**：仅删除临时库文件（文件名以 `test_fixture` 标识、位于临时目录）；不得对真实用户库执行任何清理。

## 六、不在本工厂范围

- 不生成 `project_tasks` 行（契约 v0.4 §3.2：0113 仅建表、不写 seed、无命令、无 UI）；
- 不替代 0112 seed（owner/6 平台/默认账号的正式默认值以 `0112_seed_default_data.sql` 与契约 §3.1 为准；本工厂的平台/账号/owner 是独立的 `test_fixture_*` 合成数据）；
- 不写迁移、不写业务代码、不改 `contracts/`、`docs/`、`phases/`、`templates/`。
