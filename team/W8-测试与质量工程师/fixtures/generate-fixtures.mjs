#!/usr/bin/env node
/*
 * 仅测试数据，不是业务代码，不修改 0112_seed_default_data.sql
 * ============================================================================
 * P0S1-W8-017 · P0-S1 fixture / 测试数据工厂（W8 测试与质量工程师）
 *
 * 声明（红线）：
 *   1. 本脚本只生成合成测试数据（fixture），仅测试数据，不是业务代码；
 *   2. 不读取、不覆盖、不写入任何真实数据库文件；不修改
 *      crates/infra-sqlite/migrations/0112_seed_default_data.sql（0112 默认 seed）；
 *   3. 输出文件只能落到 fixtures/** 或系统临时目录（--self-test），脚本内
 *      拒绝写入 crates/、docs/、contracts/、phases/、apps/、.git/ 等仓库目录；
 *   4. 仅使用 Node 内置模块 node:fs / node:path / node:os / node:crypto，
 *      不引入任何外部依赖（不新增 package.json 依赖）；
 *   5. 确定性：同一脚本版本重复运行生成逐字节一致的输出（固定时间基准、
 *      由 sha256 派生的确定性 UUID、固定排序），不依赖当前时间/随机数；
 *   6. 标记：所有输出文件名以 `test_fixture_` 开头；SQL 每一行（含每条记录）
 *      带 `test_fixture` 注释标记；JSON 顶层与每条记录含
 *      `"fixture_marker": "test_fixture"`；记录文本字段（名称/标题/描述/备注）
 *      均以 `[test_fixture]` 或 `test_fixture_` 开头。
 *
 * 用法：
 *   node team/W8-测试与质量工程师/fixtures/generate-fixtures.mjs
 *       在 team/W8-测试与质量工程师/fixtures/output/ 生成 test_fixture_*.sql/json
 *   node team/W8-测试与质量工程师/fixtures/generate-fixtures.mjs --out <dir>
 *       生成到指定目录（不得位于仓库禁止目录；仅写 test_fixture_* 文件）
 *   node team/W8-测试与质量工程师/fixtures/generate-fixtures.mjs --self-test
 *       在系统临时目录生成两次并校验：标记覆盖、数量稳定、重复生成一致、
 *       UUID 不与 0112 seed 冲突、未触碰 0112 seed、可清理；
 *       成功 stdout 输出 `FIXTURE_SELF_TEST_OK ...` 并退出码 0；
 *       失败 stderr 输出 `FIXTURE_SELF_TEST_FAIL <原因>` 并以非零退出。
 *   node team/W8-测试与质量工程师/fixtures/generate-fixtures.mjs --help
 *
 * 数据范围（契约 v0.4 表结构）：
 *   users=1（test_fixture owner）、platforms=6、creator_accounts=1（默认账号）、
 *   content_projects=4、project_stages=56（4 项目 × 14 阶段）、topics=5、
 *   topic_projects=5、scripts=3、script_versions=6（每文案 v1+v2，v2 为 current）、
 *   storyboard_versions=3、storyboard_shots=6、assets=6；project_tasks=0（契约
 *   §3.2：0113 仅建表结构、不写 seed、无命令、无 UI）。
 *
 * 输出文件（fixtures/output/，文件名全部以 test_fixture_ 开头）：
 *   test_fixture_reference.sql / .json   users、platforms、creator_accounts
 *   test_fixture_content.sql   / .json   content_projects、project_stages、topics、
 *                                        topic_projects、scripts、script_versions、
 *                                        storyboard_versions、storyboard_shots
 *   test_fixture_assets.sql    / .json   assets（独立文件：不导入它即得到素材空库）
 *   test_fixture_manifest.json           计数、文件 sha256、装载顺序、不触碰声明
 *
 * 导入约束：仅可导入临时/测试 SQLite 库（如 `sqlite3 <temp.db> < test_fixture_*.sql`），
 * 禁止导入真实用户数据库；SQL 只含 INSERT（无 UPDATE/DELETE/DROP/ALTER/PRAGMA）。
 * ============================================================================
 */

import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";

const SCRIPT_DIR = import.meta.dirname ?? path.dirname(path.resolve(process.argv[1] || "."));
const DEFAULT_OUT_DIR = path.join(SCRIPT_DIR, "output");

/** 从脚本目录向上查找仓库根（含 .git 或 Cargo.toml 的目录），找不到时回退为三层上级。 */
function findRepoRoot(startDir) {
  let current = path.resolve(startDir);
  for (let depth = 0; depth < 10; depth += 1) {
    if (existsSync(path.join(current, ".git")) || existsSync(path.join(current, "Cargo.toml"))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return path.resolve(startDir, "..", "..", "..");
}

const REPO_ROOT = findRepoRoot(SCRIPT_DIR);
const SEED_0112_PATH = path.join(
  REPO_ROOT,
  "crates",
  "infra-sqlite",
  "migrations",
  "0112_seed_default_data.sql",
);

const MARKER = "test_fixture";
const FIXTURE_VERSION = "1.0.0";
const GENERATED_BY = "team/W8-测试与质量工程师/fixtures/generate-fixtures.mjs";
const BASE_TIME_MS = Date.UTC(2026, 0, 1, 0, 0, 0);

/** 0112 seed 固定 UUID（契约 v0.4 §3.1）；fixture 的确定性 UUID 不得与之碰撞。 */
const SEED_0112_IDS = Object.freeze([
  "00000000-0000-4000-8000-000000000001",
  "00000000-0000-4000-8000-000000000101",
  "00000000-0000-4000-8000-000000000102",
  "00000000-0000-4000-8000-000000000103",
  "00000000-0000-4000-8000-000000000104",
  "00000000-0000-4000-8000-000000000105",
  "00000000-0000-4000-8000-000000000106",
  "00000000-0000-4000-8000-000000000201",
]);

const TABLE_ORDER = Object.freeze([
  "users",
  "platforms",
  "creator_accounts",
  "content_projects",
  "project_stages",
  "topics",
  "topic_projects",
  "scripts",
  "script_versions",
  "storyboard_versions",
  "storyboard_shots",
  "assets",
  "project_tasks",
]);

const EXPECTED_COUNTS = Object.freeze({
  users: 1,
  platforms: 6,
  creator_accounts: 1,
  content_projects: 4,
  project_stages: 56,
  topics: 5,
  topic_projects: 5,
  scripts: 3,
  script_versions: 6,
  storyboard_versions: 3,
  storyboard_shots: 6,
  assets: 6,
  project_tasks: 0,
});

const STAGE_CODES = Object.freeze([
  "overview",
  "topics",
  "research",
  "assets",
  "script",
  "storyboard",
  "scoring",
  "prediction",
  "production",
  "publish",
  "data",
  "review",
  "business",
  "history",
]);

const PLATFORM_SPECS = Object.freeze([
  { key: "douyin", code: "douyin", name: "抖音", type: "short_video" },
  { key: "xiaohongshu", code: "xiaohongshu", name: "小红书", type: "social_content" },
  { key: "wechat_channels", code: "wechat_channels", name: "视频号", type: "short_video" },
  { key: "bilibili", code: "bilibili", name: "哔哩哔哩", type: "video" },
  { key: "kuaishou", code: "kuaishou", name: "快手", type: "short_video" },
  { key: "wechat_official", code: "wechat_official", name: "公众号", type: "article" },
]);

// ---------------------------------------------------------------------------
// 确定性工具
// ---------------------------------------------------------------------------

function sha256Hex(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

/** 确定性 UUID v4 形状（小写），由 key 派生；不使用随机数。 */
function uuidFor(key) {
  const hex = sha256Hex(`creator-os:${MARKER}:v1:${key}`).slice(0, 32).split("");
  hex[12] = "4";
  hex[16] = "89ab"[parseInt(hex[16], 16) % 4];
  const s = hex.join("");
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20, 32)}`;
}

/** 固定时间基准 + 偏移秒数 → UTC ISO-8601（YYYY-MM-DDTHH:MM:SSZ）。 */
function ts(offsetSeconds) {
  return new Date(BASE_TIME_MS + offsetSeconds * 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
}

function mark(record) {
  return { fixture_marker: MARKER, ...record };
}

// ---------------------------------------------------------------------------
// fixture 数据构建（契约 v0.4 表与字段；所有文本字段带 test_fixture 标记）
// ---------------------------------------------------------------------------

function buildTables() {
  const ownerId = uuidFor("users/owner");
  const users = [
    mark({
      id: ownerId,
      username: "test_fixture_owner",
      display_name: "[test_fixture] 本地测试用户",
      email: null,
      status: "active",
      created_at: ts(0),
      updated_at: ts(0),
    }),
  ];

  const platformIds = {};
  const platforms = PLATFORM_SPECS.map((spec) => {
    const id = uuidFor(`platforms/${spec.key}`);
    platformIds[spec.key] = id;
    return mark({
      id,
      platform_code: `test_fixture_${spec.code}`,
      platform_name: `[test_fixture] ${spec.name}`,
      platform_type: spec.type,
      status: "active",
    });
  });

  const creatorAccounts = [
    mark({
      id: uuidFor("creator_accounts/default"),
      name: "[test_fixture] 默认账号",
      platform_id: platformIds.douyin,
      account_identifier: "test_fixture_local-default",
      account_type: "creator",
      description: "[test_fixture] 仅用于 P0-S1 测试，不是真实账号",
      status: "active",
      created_at: ts(0),
      updated_at: ts(0),
    }),
  ];

  const projectSpecs = [
    {
      key: "p1",
      name: "[test_fixture] 主测试项目",
      code: "PJ-20260101-TF01",
      status: "inspiration",
      stage: "overview",
      contentType: "short_video",
      goal: "[test_fixture] 验证创建项目到概览的内容闭环",
      audience: "[test_fixture] 测试受众",
      t: 100,
      archivedAt: null,
    },
    {
      key: "p2",
      name: "[test_fixture] 第二测试项目",
      code: "PJ-20260101-TF02",
      status: "script_in_progress",
      stage: "script",
      contentType: "article",
      goal: "[test_fixture] 验证文案列表与分页",
      audience: "[test_fixture] 测试读者",
      t: 200,
      archivedAt: null,
    },
    {
      key: "p3",
      name: "[test_fixture] 分镜测试项目",
      code: "PJ-20260101-TF03",
      status: "storyboard_in_progress",
      stage: "storyboard",
      contentType: "short_video",
      goal: "[test_fixture] 验证分镜多版本与镜头只读历史",
      audience: "[test_fixture] 测试观众",
      t: 300,
      archivedAt: null,
    },
    {
      key: "p4",
      name: "[test_fixture] 归档测试项目",
      code: "PJ-20260101-TF04",
      status: "archived",
      stage: "overview",
      contentType: "short_video",
      goal: "[test_fixture] 验证归档项目只读与默认列表排除",
      audience: "[test_fixture] 测试受众",
      t: 400,
      archivedAt: ts(9000),
    },
  ];

  const projectIds = {};
  const contentProjects = [];
  const projectStages = [];
  for (const spec of projectSpecs) {
    const projectId = uuidFor(`content_projects/${spec.key}`);
    projectIds[spec.key] = projectId;
    contentProjects.push(
      mark({
        id: projectId,
        project_code: spec.code,
        project_name: spec.name,
        creator_account_id: uuidFor("creator_accounts/default"),
        platform_id: platformIds.douyin,
        description: `[test_fixture] ${spec.name} 的描述（合成测试数据）`,
        content_type: spec.contentType,
        primary_goal: spec.goal,
        target_audience: spec.audience,
        project_status: spec.status,
        current_stage: spec.stage,
        planned_publish_at: null,
        actual_publish_at: null,
        created_by: ownerId,
        created_at: ts(spec.t),
        updated_at: ts(spec.t + 10),
        archived_at: spec.archivedAt,
        deleted_at: null,
        revision: 1,
      }),
    );
    STAGE_CODES.forEach((stageCode, index) => {
      const isOverview = stageCode === "overview";
      projectStages.push(
        mark({
          id: uuidFor(`project_stages/${spec.key}/${stageCode}`),
          project_id: projectId,
          stage_code: stageCode,
          stage_status: isOverview ? "in_progress" : "pending",
          started_at: isOverview ? ts(spec.t + 1) : null,
          completed_at: null,
          sort_order: index + 1,
        }),
      );
    });
  }

  const topicSpecs = [
    { key: "t1", title: "[test_fixture] 选题：内容闭环验证", angle: "[test_fixture] 角度：从灵感到概览", status: "active", t: 500 },
    { key: "t2", title: "[test_fixture] 选题：版本历史只读", angle: "[test_fixture] 角度：文案版本 v1/v2", status: "active", t: 510 },
    { key: "t3", title: "[test_fixture] 选题：归档样例", angle: "[test_fixture] 角度：归档选题只读", status: "archived", t: 520 },
    { key: "t4", title: "[test_fixture] 选题：素材空态", angle: "[test_fixture] 角度：空素材库", status: "active", t: 530 },
    { key: "t5", title: "[test_fixture] 选题：分镜多版本", angle: "[test_fixture] 角度：分镜 v1/v2", status: "active", t: 540 },
  ];
  const topicIds = {};
  const topics = topicSpecs.map((spec) => {
    const id = uuidFor(`topics/${spec.key}`);
    topicIds[spec.key] = id;
    return mark({
      id,
      title: spec.title,
      core_angle: spec.angle,
      target_audience: "[test_fixture] 测试受众",
      audience_need: "[test_fixture] 了解版本管理与内容闭环",
      content_value: "[test_fixture] 测试内容价值说明",
      differentiation: "[test_fixture] 测试差异化说明",
      content_type: "short_video",
      marketing_goal: "[test_fixture] 测试目标",
      topic_status: spec.status,
      revision: 1,
      created_at: ts(spec.t),
      updated_at: ts(spec.t + 5),
    });
  });

  const topicLinks = [
    { topic: "t1", project: "p1" },
    { topic: "t2", project: "p1" },
    { topic: "t3", project: "p2" },
    { topic: "t4", project: "p3" },
    { topic: "t5", project: "p3" },
  ];
  const topicProjects = topicLinks.map((link) =>
    mark({
      id: uuidFor(`topic_projects/${link.topic}/${link.project}`),
      topic_id: topicIds[link.topic],
      project_id: projectIds[link.project],
      relation_type: "manual",
    }),
  );

  const scriptSpecs = [
    { key: "s1", project: "p1", title: "[test_fixture] 文案：主测试标题", t: 600 },
    { key: "s2", project: "p1", title: "[test_fixture] 文案：第二篇标题", t: 700 },
    { key: "s3", project: "p3", title: "[test_fixture] 文案：分镜引用文案", t: 800 },
  ];
  const scriptIds = {};
  const scriptVersionIds = {};
  const scripts = [];
  const scriptVersions = [];
  for (const spec of scriptSpecs) {
    const scriptId = uuidFor(`scripts/${spec.key}`);
    const v1Id = uuidFor(`script_versions/${spec.key}/v1`);
    const v2Id = uuidFor(`script_versions/${spec.key}/v2`);
    scriptIds[spec.key] = scriptId;
    scriptVersionIds[spec.key] = { v1: v1Id, v2: v2Id };
    scripts.push(
      mark({
        id: scriptId,
        project_id: projectIds[spec.project],
        title: spec.title,
        current_version_id: v2Id,
        script_status: "active",
        revision: 2,
        created_at: ts(spec.t),
        updated_at: ts(spec.t + 60),
      }),
    );
    scriptVersions.push(
      mark({
        id: v1Id,
        script_id: scriptId,
        version_number: 1,
        title: spec.title,
        opening: "[test_fixture] v1 开头",
        body: "[test_fixture] v1 正文",
        ending: "[test_fixture] v1 结尾",
        call_to_action: "[test_fixture] v1 行动号召",
        publish_caption: "[test_fixture] v1 发布文案",
        hashtags_json: '["test_fixture","test_fixture_内容"]',
        version_source: "manual",
        change_summary: "[test_fixture] 创建文案生成 v1",
        created_at: ts(spec.t + 1),
        created_by: ownerId,
      }),
    );
    scriptVersions.push(
      mark({
        id: v2Id,
        script_id: scriptId,
        version_number: 2,
        title: `${spec.title}（v2 修订）`,
        opening: "[test_fixture] v2 开头（已修改）",
        body: "[test_fixture] v2 正文（已修改）",
        ending: "[test_fixture] v2 结尾（已修改）",
        call_to_action: "[test_fixture] v2 行动号召（已修改）",
        publish_caption: "[test_fixture] v2 发布文案（已修改）",
        hashtags_json: '["test_fixture","test_fixture_修订"]',
        version_source: "manual",
        change_summary: "[test_fixture] 修改保存生成 v2",
        created_at: ts(spec.t + 60),
        created_by: ownerId,
      }),
    );
  }

  const storyboardSpecs = [
    {
      project: "p1",
      scriptKey: "s1",
      version: 1,
      t: 900,
      shots: [
        { n: 1, d: 3000, size: "全景", move: "固定", visual: "[test_fixture] 镜头1 画面：开场全景", vo: "[test_fixture] 镜头1 旁白", sub: "[test_fixture] 镜头1 字幕", loc: "[test_fixture] 场景A" },
        { n: 2, d: 2500, size: "中景", move: "推", visual: "[test_fixture] 镜头2 画面：主体中景", vo: "[test_fixture] 镜头2 旁白", sub: "[test_fixture] 镜头2 字幕", loc: "[test_fixture] 场景A" },
        { n: 3, d: 1500, size: "特写", move: "摇", visual: "[test_fixture] 镜头3 画面：细节特写", vo: "[test_fixture] 镜头3 旁白", sub: "[test_fixture] 镜头3 字幕", loc: "[test_fixture] 场景B" },
      ],
    },
    {
      project: "p1",
      scriptKey: "s1",
      version: 2,
      t: 960,
      shots: [
        { n: 1, d: 4000, size: "远景", move: "固定", visual: "[test_fixture] v2 镜头1 画面：远景开场", vo: "[test_fixture] v2 镜头1 旁白", sub: "[test_fixture] v2 镜头1 字幕", loc: "[test_fixture] 场景A" },
        { n: 2, d: 3000, size: "近景", move: "拉", visual: "[test_fixture] v2 镜头2 画面：近景收束", vo: "[test_fixture] v2 镜头2 旁白", sub: "[test_fixture] v2 镜头2 字幕", loc: "[test_fixture] 场景C" },
      ],
    },
    {
      project: "p3",
      scriptKey: "s3",
      version: 1,
      t: 1020,
      shots: [
        { n: 1, d: 5000, size: "中景", move: "移", visual: "[test_fixture] 镜头1 画面：单镜头首版", vo: "[test_fixture] 镜头1 旁白", sub: "[test_fixture] 镜头1 字幕", loc: "[test_fixture] 场景D" },
      ],
    },
  ];
  const storyboardVersions = [];
  const storyboardShots = [];
  for (const sb of storyboardSpecs) {
    const versionId = uuidFor(`storyboard_versions/${sb.project}/v${sb.version}`);
    const totalDuration = sb.shots.reduce((sum, shot) => sum + shot.d, 0);
    storyboardVersions.push(
      mark({
        id: versionId,
        project_id: projectIds[sb.project],
        script_version_id: scriptVersionIds[sb.scriptKey].v2,
        version_number: sb.version,
        total_duration_ms: totalDuration,
        storyboard_status: "draft",
        revision: 1,
        created_at: ts(sb.t),
        created_by: ownerId,
      }),
    );
    for (const shot of sb.shots) {
      storyboardShots.push(
        mark({
          id: uuidFor(`storyboard_shots/${sb.project}/v${sb.version}/${shot.n}`),
          storyboard_version_id: versionId,
          shot_number: shot.n,
          duration_ms: shot.d,
          shot_size: shot.size,
          camera_movement: shot.move,
          visual_description: shot.visual,
          voiceover: shot.vo,
          subtitle: shot.sub,
          audio_notes: null,
          location: shot.loc,
          production_notes: null,
        }),
      );
    }
  }

  const assetSpecs = [
    { key: "01", file: "test_fixture_asset_01_image_available.png", ext: "png", mime: "image/png", size: 204800, media: "image", duration: null, w: 1024, h: 768, storage: "available" },
    { key: "02", file: "test_fixture_asset_02_video_available.mp4", ext: "mp4", mime: "video/mp4", size: 5242880, media: "video", duration: 15000, w: 1920, h: 1080, storage: "available" },
    { key: "03", file: "test_fixture_asset_03_audio_offline.mp3", ext: "mp3", mime: "audio/mpeg", size: 1048576, media: "audio", duration: 30000, w: null, h: null, storage: "offline" },
    { key: "04", file: "test_fixture_asset_04_document_pending.pdf", ext: "pdf", mime: "application/pdf", size: 65536, media: "document", duration: null, w: null, h: null, storage: "pending" },
    { key: "05", file: "test_fixture_asset_05_image_missing.jpg", ext: "jpg", mime: "image/jpeg", size: 131072, media: "image", duration: null, w: 800, h: 600, storage: "missing" },
    { key: "06", file: "test_fixture_asset_06_document_available.txt", ext: "txt", mime: "text/plain", size: 4096, media: "document", duration: null, w: null, h: null, storage: "available" },
  ];
  const assets = assetSpecs.map((spec, index) =>
    mark({
      id: uuidFor(`assets/${spec.key}`),
      file_name: spec.file,
      original_file_name: `test_fixture_original_${spec.key}.${spec.ext}`,
      file_extension: spec.ext,
      mime_type: spec.mime,
      file_size: spec.size,
      sha256: sha256Hex(`creator-os:${MARKER}:asset:${spec.key}`),
      media_type: spec.media,
      duration_ms: spec.duration,
      width: spec.w,
      height: spec.h,
      storage_status: spec.storage,
      created_at: ts(1100 + index),
      updated_at: ts(1100 + index),
    }),
  );

  // project_tasks：契约 v0.4 §3.2 仅建表结构、不写 seed、无命令、无 UI → 0 行。
  const projectTasks = [];

  return {
    users,
    platforms,
    creator_accounts: creatorAccounts,
    content_projects: contentProjects,
    project_stages: projectStages,
    topics,
    topic_projects: topicProjects,
    scripts,
    script_versions: scriptVersions,
    storyboard_versions: storyboardVersions,
    storyboard_shots: storyboardShots,
    assets,
    project_tasks: projectTasks,
  };
}

function countTables(tables) {
  const counts = {};
  for (const table of TABLE_ORDER) {
    if (!Array.isArray(tables[table])) {
      throw new Error(`缺少表数据: ${table}`);
    }
    counts[table] = tables[table].length;
  }
  return counts;
}

// ---------------------------------------------------------------------------
// 序列化：SQL（逐行带 test_fixture 标记）与 JSON
// ---------------------------------------------------------------------------

const SQL_FILE_SPECS = Object.freeze([
  {
    name: "test_fixture_reference.sql",
    kind: "reference",
    tables: ["users", "platforms", "creator_accounts"],
    note: "基础引用数据：users（test_fixture owner）、platforms（6 平台）、creator_accounts（默认账号）",
  },
  {
    name: "test_fixture_content.sql",
    kind: "content",
    tables: [
      "content_projects",
      "project_stages",
      "topics",
      "topic_projects",
      "scripts",
      "script_versions",
      "storyboard_versions",
      "storyboard_shots",
    ],
    note: "内容数据：4 项目（含 1 归档）×14 阶段、5 选题、5 关联、3 文案×2 版本、3 分镜版本、6 镜头；project_tasks 按契约 §3.2 为 0 行不写入",
  },
  {
    name: "test_fixture_assets.sql",
    kind: "assets",
    tables: ["assets"],
    note: "素材元数据：6 条（image×2、video×1、audio×1、document×2；available×3、offline×1、pending×1、missing×1）；独立文件，不导入它即得到素材空库",
  },
]);

function sqlLiteral(value) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error(`非法数值: ${value}`);
    return String(value);
  }
  if (typeof value === "string") return `'${value.replace(/'/g, "''")}'`;
  throw new Error(`不支持的 SQL 值类型: ${typeof value}`);
}

function sqlRecordLine(table, record) {
  const columns = Object.keys(record).filter((key) => key !== "fixture_marker");
  const values = columns.map((column) => sqlLiteral(record[column])).join(", ");
  return `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${values}); -- ${MARKER}`;
}

function buildSqlFile(spec, tables, counts) {
  const lines = [];
  lines.push(`-- ${MARKER} | P0-S1 测试数据（仅测试数据，不是业务代码）`);
  lines.push(`-- ${MARKER} | 生成器: ${GENERATED_BY}（确定性输出，请勿手改；改动请改脚本后重新生成）`);
  lines.push(`-- ${MARKER} | 用途: 仅导入临时/测试 SQLite 库；禁止导入真实数据库；不修改 0112_seed_default_data.sql`);
  lines.push(`-- ${MARKER} | fixture_version=${FIXTURE_VERSION} kind=${spec.kind} records=${spec.tables.reduce((sum, t) => sum + counts[t], 0)}`);
  lines.push(`-- ${MARKER} | 说明: ${spec.note}`);
  for (const table of spec.tables) {
    lines.push(`-- ${MARKER} | table=${table} rows=${counts[table]}`);
    for (const record of tables[table]) {
      lines.push(sqlRecordLine(table, record));
    }
  }
  lines.push(`-- ${MARKER} | end of ${spec.name}`);
  return `${lines.join("\n")}\n`;
}

function buildJsonFile(spec, tables, counts) {
  const data = {};
  const subsetCounts = {};
  for (const table of spec.tables) {
    data[table] = tables[table];
    subsetCounts[table] = counts[table];
  }
  const payload = {
    fixture_marker: MARKER,
    fixture_version: FIXTURE_VERSION,
    generated_by: GENERATED_BY,
    kind: spec.kind,
    note: `仅测试数据（${MARKER}），不是业务代码；不修改 0112_seed_default_data.sql，不连接/写入真实数据库。`,
    counts: subsetCounts,
    data,
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

/** 生成全部输出文件（返回 [{ name, content, sha256, bytes }] 已按固定顺序排列）。 */
function buildAll() {
  const tables = buildTables();
  const counts = countTables(tables);

  for (const table of TABLE_ORDER) {
    if (counts[table] !== EXPECTED_COUNTS[table]) {
      throw new Error(`表 ${table} 记录数 ${counts[table]} 与期望 ${EXPECTED_COUNTS[table]} 不一致`);
    }
  }

  const outputs = [];
  for (const spec of SQL_FILE_SPECS) {
    const content = buildSqlFile(spec, tables, counts);
    outputs.push({ name: spec.name, content });
    const jsonName = spec.name.replace(/\.sql$/, ".json");
    outputs.push({ name: jsonName, content: buildJsonFile(spec, tables, counts) });
  }

  const totalRecords = TABLE_ORDER.reduce((sum, table) => sum + counts[table], 0);
  const manifest = {
    fixture_marker: MARKER,
    fixture_version: FIXTURE_VERSION,
    generated_by: GENERATED_BY,
    note: `仅测试数据（${MARKER}），不是业务代码；不修改 0112_seed_default_data.sql，不连接/写入真实数据库。`,
    deterministic: true,
    marker_rule: `文件名以 ${MARKER}_ 开头；SQL 每行含 ${MARKER}；JSON 顶层与每条记录含 fixture_marker="${MARKER}"；记录文本字段以 [${MARKER}] 或 ${MARKER}_ 开头`,
    sql_load_order: SQL_FILE_SPECS.map((spec) => spec.name),
    empty_assets_state: "仅执行 migrations（含 0112 seed）+ test_fixture_reference.sql + test_fixture_content.sql，不导入 test_fixture_assets.sql → assets 表 0 行",
    does_not_touch: [
      "crates/infra-sqlite/migrations/0112_seed_default_data.sql",
      "任何真实数据库文件（*.db / *.sqlite）",
      "0112 seed 数据行（owner/platforms/creator_accounts 固定 UUID）",
    ],
    counts,
    total_records: totalRecords,
    files: outputs.map((file) => ({
      name: file.name,
      sha256: sha256Hex(file.content),
      bytes: Buffer.byteLength(file.content, "utf8"),
    })),
  };
  outputs.push({ name: "test_fixture_manifest.json", content: `${JSON.stringify(manifest, null, 2)}\n` });

  for (const file of outputs) {
    file.sha256 = sha256Hex(file.content);
    file.bytes = Buffer.byteLength(file.content, "utf8");
  }
  return { outputs, counts, totalRecords };
}

// ---------------------------------------------------------------------------
// 写入与安全检查
// ---------------------------------------------------------------------------

const FORBIDDEN_REPO_DIRS = Object.freeze([
  "crates",
  "docs",
  "contracts",
  "phases",
  "apps",
  "templates",
  ".git",
  ".github",
]);

function assertSafeOutDir(outDir) {
  const resolved = path.resolve(outDir);
  if (resolved === REPO_ROOT) {
    throw new Error(`拒绝写入仓库根目录: ${resolved}`);
  }
  for (const dir of FORBIDDEN_REPO_DIRS) {
    const forbidden = path.join(REPO_ROOT, dir);
    if (resolved === forbidden || resolved.startsWith(forbidden + path.sep)) {
      throw new Error(`拒绝写入仓库禁止目录（${dir}）: ${resolved}`);
    }
  }
  if (/(^|[\\/])migrations([\\/]|$)/i.test(resolved)) {
    throw new Error(`拒绝写入 migrations 目录: ${resolved}`);
  }
  if (/\.(db|sqlite|sqlite3)$/i.test(resolved)) {
    throw new Error(`输出目录不能指向数据库文件: ${resolved}`);
  }
  return resolved;
}

function writeOutputsToDir(outDir, outputs) {
  mkdirSync(outDir, { recursive: true });
  const expectedNames = new Set(outputs.map((file) => file.name));
  for (const file of outputs) {
    writeFileSync(path.join(outDir, file.name), file.content, "utf8");
  }
  // 清理输出目录中过期的 test_fixture_* 文件（仅限本工厂生成的前缀，绝不动其他文件）
  for (const existing of readdirSync(outDir)) {
    if (existing.startsWith(`${MARKER}_`) && !expectedNames.has(existing)) {
      rmSync(path.join(outDir, existing), { force: true });
    }
  }
  return outputs.map((file) => file.name);
}

function hashFileIfExists(filePath) {
  if (!existsSync(filePath)) return null;
  return sha256Hex(readFileSync(filePath, "utf8"));
}

// ---------------------------------------------------------------------------
// --self-test
// ---------------------------------------------------------------------------

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function verifyOutputs(dir, outputs, counts, totalRecords) {
  const filesOnDisk = readdirSync(dir).sort();
  const expectedNames = outputs.map((file) => file.name).sort();
  assert(
    JSON.stringify(filesOnDisk) === JSON.stringify(expectedNames),
    `输出文件清单不一致: 实际=${filesOnDisk.join(",")} 期望=${expectedNames.join(",")}`,
  );
  assert(filesOnDisk.length === 7, `输出文件数应为 7，实际 ${filesOnDisk.length}`);

  const forbiddenTextPatterns = [
    /[A-Za-z]:\\\\Users\\\\/,
    /[A-Za-z]:\/Users\//,
    /\/home\/[A-Za-z0-9_-]+\//,
    /\/Users\/[A-Za-z0-9_-]+\//,
    /file:\/\//,
    /AKIA[0-9A-Z]{16}/,
    /ghp_[A-Za-z0-9]{20,}/,
    /sk-[A-Za-z0-9]{20,}/,
  ];

  const allIds = [];
  let markerRecords = 0;
  let totalJsonRecords = 0;

  for (const file of outputs) {
    assert(file.name.startsWith(`${MARKER}_`), `文件名缺少 ${MARKER} 标记: ${file.name}`);
    const onDisk = readFileSync(path.join(dir, file.name), "utf8");
    assert(onDisk === file.content, `落盘内容与内存生成不一致: ${file.name}`);
    assert(onDisk.includes(MARKER), `文件内容缺少 ${MARKER} 标记: ${file.name}`);
    for (const pattern of forbiddenTextPatterns) {
      assert(!pattern.test(onDisk), `文件 ${file.name} 命中禁止内容模式 ${pattern}`);
    }

    if (file.name.endsWith(".sql")) {
      const lines = onDisk.split("\n").filter((line) => line.trim().length > 0);
      let insertCount = 0;
      for (const line of lines) {
        assert(line.includes(MARKER), `SQL 行缺少 ${MARKER} 标记: ${file.name} -> ${line.slice(0, 80)}`);
        if (/^\s*(DELETE|UPDATE|DROP|ALTER|PRAGMA|ATTACH|DETACH|VACUUM|REPLACE)\b/i.test(line)) {
          throw new Error(`SQL 仅允许 INSERT，发现危险语句: ${file.name} -> ${line.slice(0, 80)}`);
        }
        if (line.startsWith("INSERT")) {
          insertCount += 1;
          assert(line.endsWith(`-- ${MARKER}`), `INSERT 行未以 -- ${MARKER} 结尾: ${file.name}`);
          assert(/^INSERT INTO [a-z_]+ \(/.test(line), `INSERT 语句格式异常: ${line.slice(0, 80)}`);
        }
      }
      const expectedRows = SQL_FILE_SPECS.find((spec) => spec.name === file.name).tables.reduce(
        (sum, table) => sum + counts[table],
        0,
      );
      assert(insertCount === expectedRows, `${file.name} INSERT 行数 ${insertCount} 与期望 ${expectedRows} 不一致`);
    }

    if (file.name.endsWith(".json")) {
      const parsed = JSON.parse(onDisk);
      assert(parsed.fixture_marker === MARKER, `${file.name} 顶层 fixture_marker 缺失`);
      if (file.name !== "test_fixture_manifest.json") {
        for (const table of Object.keys(parsed.data)) {
          assert(Array.isArray(parsed.data[table]), `${file.name} 表 ${table} 不是数组`);
          for (const record of parsed.data[table]) {
            totalJsonRecords += 1;
            assert(record.fixture_marker === MARKER, `${file.name} 表 ${table} 记录缺少 fixture_marker`);
            markerRecords += 1;
            assert(typeof record.id === "string", `${file.name} 表 ${table} 记录缺少 id`);
            assert(
              /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(record.id),
              `${file.name} 表 ${table} id 非确定性 UUID v4 形状: ${record.id}`,
            );
            allIds.push(record.id);
          }
        }
      }
    }
  }

  // 数量稳定 & 与契约期望一致
  for (const table of TABLE_ORDER) {
    assert(counts[table] === EXPECTED_COUNTS[table], `表 ${table} 数量 ${counts[table]} 与期望 ${EXPECTED_COUNTS[table]} 不一致`);
  }
  assert(totalRecords === 102, `记录总数应为 102，实际 ${totalRecords}`);
  assert(totalJsonRecords === 102, `JSON 记录总数应为 102，实际 ${totalJsonRecords}`);
  assert(markerRecords === totalJsonRecords, "存在未带 fixture_marker 的记录");

  // UUID 唯一、不与 0112 seed 冲突
  const idSet = new Set(allIds);
  assert(idSet.size === allIds.length, "fixture 中存在重复 id");
  for (const seedId of SEED_0112_IDS) {
    assert(!idSet.has(seedId), `fixture id 与 0112 seed 冲突: ${seedId}`);
  }

  // manifest 校验
  const manifest = JSON.parse(readFileSync(path.join(dir, "test_fixture_manifest.json"), "utf8"));
  assert(manifest.counts && JSON.stringify(manifest.counts) === JSON.stringify(counts), "manifest counts 与生成计数不一致");
  assert(manifest.total_records === totalRecords, "manifest total_records 不一致");
  assert(manifest.files.length === 6, "manifest files 应列出 6 个数据文件");
  for (const entry of manifest.files) {
    const actual = sha256Hex(readFileSync(path.join(dir, entry.name), "utf8"));
    assert(actual === entry.sha256, `manifest 中 ${entry.name} 的 sha256 不匹配`);
  }
}

function runSelfTest() {
  const tmpDirs = [];
  const seedBefore = hashFileIfExists(SEED_0112_PATH);
  let primaryError = null;
  try {
    assertSafeOutDir(DEFAULT_OUT_DIR);
    const defaultResolved = path.resolve(DEFAULT_OUT_DIR);
    assert(
      defaultResolved === path.resolve(SCRIPT_DIR, "output"),
      "默认输出目录必须是 fixtures/output/",
    );

    const payload = buildAll();
    const second = buildAll();
    assert(
      JSON.stringify(payload.outputs.map((f) => [f.name, f.sha256])) ===
        JSON.stringify(second.outputs.map((f) => [f.name, f.sha256])),
      "内存重复构建结果不一致（非确定性）",
    );

    const dirs = [];
    for (const label of ["a", "b"]) {
      const dir = mkdtempSync(path.join(os.tmpdir(), `creator-os-${MARKER}-${label}-`));
      tmpDirs.push(dir);
      dirs.push(dir);
      writeOutputsToDir(dir, payload.outputs);
    }

    verifyOutputs(dirs[0], payload.outputs, payload.counts, payload.totalRecords);
    verifyOutputs(dirs[1], payload.outputs, payload.counts, payload.totalRecords);

    // 重复生成一致：两个独立临时目录逐字节比较
    const namesA = readdirSync(dirs[0]).sort();
    const namesB = readdirSync(dirs[1]).sort();
    assert(JSON.stringify(namesA) === JSON.stringify(namesB), "两次生成文件清单不一致");
    for (const name of namesA) {
      const a = readFileSync(path.join(dirs[0], name), "utf8");
      const b = readFileSync(path.join(dirs[1], name), "utf8");
      assert(a === b, `重复生成内容不一致: ${name}`);
    }

    // 不污染 0112 seed
    const seedAfter = hashFileIfExists(SEED_0112_PATH);
    assert(seedBefore === seedAfter, "0112_seed_default_data.sql 在自检期间发生变化");

    // 可清理
    for (const dir of tmpDirs) {
      rmSync(dir, { recursive: true, force: true });
      assert(!existsSync(dir), `临时目录未能清理: ${dir}`);
    }
    tmpDirs.length = 0;

    const manifest = payload.outputs.find((f) => f.name === "test_fixture_manifest.json");
    const seedState = seedBefore === null ? "absent-unchanged" : "unchanged";
    return {
      files: payload.outputs.length,
      totalRecords: payload.totalRecords,
      counts: payload.counts,
      manifestSha256: manifest.sha256,
      seedState,
    };
  } catch (error) {
    primaryError = error;
    throw error;
  } finally {
    for (const dir of tmpDirs) {
      try {
        rmSync(dir, { recursive: true, force: true });
      } catch {
        // 清理失败不覆盖主错误；主流程会在成功路径显式断言清理结果
      }
    }
    if (primaryError) {
      // 失败时也尽力确认 0112 seed 未被改动（仅用于诊断输出之外的保障）
      const seedAfterFailure = hashFileIfExists(SEED_0112_PATH);
      if (seedBefore !== seedAfterFailure) {
        console.error(`FIXTURE_SELF_TEST_WARN 0112_seed_default_data.sql changed during failed self-test`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const HELP_TEXT = `用法:
  node ${GENERATED_BY} [--out <dir>]    生成 test_fixture_*.sql/json（默认 fixtures/output/）
  node ${GENERATED_BY} --self-test      临时目录自检（标记/数量/确定性/清理/0112 seed 不变）
  node ${GENERATED_BY} --help           显示本帮助

说明: 仅测试数据，不是业务代码；不修改 0112_seed_default_data.sql；不写真实数据库。`;

function parseArgs(argv) {
  const options = { selfTest: false, help: false, outDir: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--self-test") {
      options.selfTest = true;
    } else if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--out") {
      const value = argv[i + 1];
      if (!value || value.startsWith("--")) {
        throw new Error("--out 需要一个目录参数");
      }
      options.outDir = value;
      i += 1;
    } else if (arg.startsWith("--out=")) {
      const value = arg.slice("--out=".length);
      if (!value) throw new Error("--out= 需要一个目录参数");
      options.outDir = value;
    } else {
      throw new Error(`未知参数: ${arg}（使用 --help 查看用法）`);
    }
  }
  return options;
}

function main(argv) {
  const options = parseArgs(argv);
  if (options.help) {
    console.log(HELP_TEXT);
    return 0;
  }
  if (options.selfTest) {
    if (options.outDir) throw new Error("--self-test 不能与 --out 同时使用（自检只在系统临时目录生成）");
    try {
      const result = runSelfTest();
      const countText = TABLE_ORDER.map((table) => `${table}=${result.counts[table]}`).join(" ");
      console.log(
        [
          "FIXTURE_SELF_TEST_OK",
          `files=${result.files}`,
          `records=${result.totalRecords}`,
          countText,
          "repeat_identical=true",
          "marker_coverage=100%",
          "cleanup=ok",
          `seed_0112=${result.seedState}`,
          `sha256=${result.manifestSha256}`,
        ].join(" "),
      );
      return 0;
    } catch (error) {
      console.error(`FIXTURE_SELF_TEST_FAIL ${error && error.message ? error.message : String(error)}`);
      return 1;
    }
  }

  const outDir = options.outDir ? path.resolve(options.outDir) : DEFAULT_OUT_DIR;
  assertSafeOutDir(outDir);
  const payload = buildAll();
  writeOutputsToDir(outDir, payload.outputs);
  const manifest = payload.outputs.find((f) => f.name === "test_fixture_manifest.json");
  console.log(
    [
      "FIXTURE_GENERATED",
      `dir=${outDir}`,
      `files=${payload.outputs.length}`,
      `records=${payload.totalRecords}`,
      `sha256=${manifest.sha256}`,
      `marker=${MARKER}`,
    ].join(" "),
  );
  return 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  console.error(`FIXTURE_FAIL ${error && error.message ? error.message : String(error)}`);
  process.exitCode = 1;
}
