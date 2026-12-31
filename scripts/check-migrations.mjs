#!/usr/bin/env node
// scripts/check-migrations.mjs
//
// Fail-closed migration checksum / numbering / fixed-filename gate for Creator OS.
// Task card: P0S1-W1-002 (§六.4, AC-2); contract: contracts/P0-S1-契约冻结表.md §3.2 / §3.2.3.1.
//
// Rules enforced (any violation => non-zero exit):
//   1. Baseline is the migration set already merged into `origin/main` (refs/remotes/origin/main).
//      If the baseline ref cannot be resolved the script fails closed immediately.
//   2. Migrations present on the baseline must still exist with an identical blob SHA-256
//      (modifying or deleting a merged migration fails).
//   3. Every migration file name must be in the fixed list frozen by contract §3.2.3.1.
//   4. Numbering ranges 0001-0099 and 0100-0199 are each internally contiguous starting at the
//      first number of the range; a jump inside a range fails. Crossing ranges (0099 -> 0100 or
//      0001 -> 0100) is NOT a gap.
//   5. Duplicate numbers fail.
//
// Usage:
//   node scripts/check-migrations.mjs                 # run against the current repo
//   node scripts/check-migrations.mjs --self-test     # run built-in positive/negative fixtures
//   node scripts/check-migrations.mjs --repo DIR --base-ref REF [--migrations-dir DIR]
//
// Only Node built-in modules are used (no new dependencies).

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const MIGRATIONS_DIR = "crates/infra-sqlite/migrations";
const DEFAULT_BASE_REF = "refs/remotes/origin/main";

// Fixed migration file name list frozen by contract §3.2.3.1 (P0-S1).
const FIXED_MIGRATION_FILES = new Set([
  "0001_system_settings.sql",
  "0100_users.sql",
  "0101_platforms.sql",
  "0102_creator_accounts.sql",
  "0103_content_projects.sql",
  "0104_project_stages.sql",
  "0105_topics.sql",
  "0106_topic_projects.sql",
  "0107_assets.sql",
  "0108_scripts.sql",
  "0109_script_versions.sql",
  "0110_storyboard_versions.sql",
  "0111_storyboard_shots.sql",
  "0112_seed_default_data.sql",
  "0113_project_tasks.sql",
]);

// Numbering ranges: [first, last]; each range must be internally contiguous from `first`.
const RANGES = [
  { name: "0001-0099", first: 1, last: 99 },
  { name: "0100-0199", first: 100, last: 199 },
];

function git(cwd, args, { allowFail = false, encoding = "utf8" } = {}) {
  try {
    return execFileSync("git", args, {
      cwd,
      encoding,
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (allowFail) return null;
    const stderr = error && error.stderr ? String(error.stderr).trim() : String(error && error.message);
    throw new Error(`git ${args.join(" ")} failed: ${stderr}`);
  }
}

function sha256Hex(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function formatNumber(n) {
  return String(n).padStart(4, "0");
}

function parseMigrationFileName(fileName) {
  const match = /^(\d{4})_([a-z0-9_]+)\.sql$/.exec(fileName);
  if (!match) return null;
  return { number: Number.parseInt(match[1], 10), rawNumber: match[1] };
}

function rangeFor(number) {
  return RANGES.find((range) => number >= range.first && number <= range.last) ?? null;
}

export function checkMigrations({ repo, baseRef, migrationsDir = MIGRATIONS_DIR }) {
  const report = [];
  const problems = [];
  const ok = (message) => report.push(`OK    ${message}`);
  const fail = (message) => {
    report.push(`FAIL  ${message}`);
    problems.push(message);
  };

  // 1. Baseline ref must resolve (fail-closed: never assume a shallow clone has origin/main).
  const baseCommitRaw = git(repo, ["rev-parse", "--verify", "--quiet", `${baseRef}^{commit}`], { allowFail: true });
  const baseCommit = baseCommitRaw ? baseCommitRaw.trim() : "";
  if (!baseCommit) {
    fail(`取不到基线 ${baseRef}（需先 git fetch origin main:refs/remotes/origin/main）；迁移校验 fail-closed 直接失败`);
    return { problems, report, baseCommit: null, summary: null };
  }
  report.push(`INFO  baseline ${baseRef} @ ${baseCommit}`);

  // Confirm the baseline ref is a real commit-ish we can read a tree from.
  const baseTreeCheck = git(repo, ["ls-tree", "-r", "--name-only", "-z", baseCommit, "--", migrationsDir], {
    allowFail: true,
  });
  if (baseTreeCheck === null) {
    fail(`无法读取基线 ${baseRef} 的迁移目录树（${migrationsDir}）；迁移校验 fail-closed 失败`);
    return { problems, report, baseCommit, summary: null };
  }
  const baseFiles = baseTreeCheck
    .split("\0")
    .filter((entry) => entry.length > 0)
    .filter((entry) => path.posix.dirname(entry) === migrationsDir)
    .map((entry) => path.posix.basename(entry))
    .filter((name) => name.endsWith(".sql"))
    .sort();

  const absoluteMigrationsDir = path.join(repo, ...migrationsDir.split("/"));
  let headFiles = [];
  if (existsSync(absoluteMigrationsDir)) {
    headFiles = readdirSync(absoluteMigrationsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".sql"))
      .map((entry) => entry.name)
      .sort();
  }

  report.push(`INFO  baseline migrations: ${baseFiles.length}; current migrations: ${headFiles.length}`);

  const baseSet = new Set(baseFiles);
  const headSet = new Set(headFiles);

  // 2. Merged migrations must be unchanged (SHA-256 of blob content) and must still exist.
  for (const fileName of baseFiles) {
    const relPath = `${migrationsDir}/${fileName}`;
    const baseBlob = git(repo, ["show", `${baseCommit}:${relPath}`], { encoding: "buffer", allowFail: true });
    if (baseBlob === null) {
      fail(`无法读取基线文件 ${relPath}`);
      continue;
    }
    const baseHash = sha256Hex(baseBlob);
    if (!headSet.has(fileName)) {
      fail(`已合入迁移被删除: ${relPath}（基线 sha256=${baseHash}）`);
      continue;
    }
    const headContent = readFileSyncSafe(path.join(absoluteMigrationsDir, fileName));
    if (headContent === null) {
      fail(`无法读取当前迁移文件 ${relPath}`);
      continue;
    }
    const headHash = sha256Hex(headContent);
    if (headHash !== baseHash) {
      fail(`已合入迁移被修改: ${relPath}（基线 sha256=${baseHash}，当前 sha256=${headHash}）`);
    } else {
      ok(`unchanged  ${relPath} sha256=${headHash}`);
    }
  }

  // 3. New / current files: fixed file name list + numbering rules.
  const numbers = new Map(); // number -> [fileNames]
  for (const fileName of headFiles) {
    const relPath = `${migrationsDir}/${fileName}`;
    const content = readFileSyncSafe(path.join(absoluteMigrationsDir, fileName));
    const hash = content === null ? "unreadable" : sha256Hex(content);
    const isNew = !baseSet.has(fileName);

    if (!FIXED_MIGRATION_FILES.has(fileName)) {
      fail(`文件名不在契约 §3.2.3.1 固定迁移清单: ${relPath}${isNew ? "（新增）" : ""}`);
    } else if (isNew) {
      ok(`added      ${relPath} sha256=${hash}`);
    }

    const parsed = parseMigrationFileName(fileName);
    if (!parsed) {
      fail(`迁移文件名不符合 <4位编号>_<小写蛇形名>.sql: ${relPath}`);
      continue;
    }
    if (!numbers.has(parsed.number)) numbers.set(parsed.number, []);
    numbers.get(parsed.number).push(fileName);
  }

  // Duplicate numbers.
  for (const [number, fileNames] of [...numbers.entries()].sort((a, b) => a[0] - b[0])) {
    if (fileNames.length > 1) {
      fail(`迁移编号重复 ${formatNumber(number)}: ${fileNames.join(", ")}`);
    }
  }

  // Range membership + internal contiguity (cross-range is not a gap).
  const sortedNumbers = [...numbers.keys()].sort((a, b) => a - b);
  for (const number of sortedNumbers) {
    if (!rangeFor(number)) {
      fail(`迁移编号 ${formatNumber(number)} 不在 P0-S1 号段（0001-0099 / 0100-0199）内`);
    }
  }
  for (const range of RANGES) {
    const present = sortedNumbers.filter((n) => n >= range.first && n <= range.last);
    if (present.length === 0) {
      report.push(`INFO  range ${range.name}: empty`);
      continue;
    }
    const missing = [];
    for (let n = range.first; n <= range.first + present.length - 1; n += 1) {
      if (!numbers.has(n)) missing.push(formatNumber(n));
    }
    const extraTail = present.filter((n) => n > range.first + present.length - 1);
    if (missing.length > 0) {
      fail(`号段 ${range.name} 内跳号，缺少: ${missing.join(", ")}（现有: ${present.map(formatNumber).join(", ")}）`);
    } else if (extraTail.length > 0) {
      fail(`号段 ${range.name} 内不连续（非从 ${formatNumber(range.first)} 起连续递增）: ${present.map(formatNumber).join(", ")}`);
    } else {
      report.push(
        `INFO  range ${range.name}: contiguous ${formatNumber(present[0])}..${formatNumber(present[present.length - 1])} (${present.length})`,
      );
    }
  }

  if (headFiles.length === 0) {
    report.push("INFO  no migration files present yet (current tree)");
  }

  const summary = { baseCount: baseFiles.length, headCount: headFiles.length, problemCount: problems.length };
  return { problems, report, baseCommit, summary };
}

function readFileSyncSafe(filePath) {
  try {
    return readFileSync(filePath);
  } catch {
    return null;
  }
}

function printResult(result) {
  console.log("[check-migrations] Creator OS 迁移 checksum / 编号校验");
  for (const line of result.report) console.log(`[check-migrations] ${line}`);
  if (result.problems.length > 0) {
    console.log(`[check-migrations] 发现问题 ${result.problems.length} 项：`);
    for (const problem of result.problems) console.log(`[check-migrations]   - ${problem}`);
    console.log("[check-migrations] RESULT: FAIL");
    return 1;
  }
  console.log(
    `[check-migrations] RESULT: PASS (baseline=${result.summary ? result.summary.baseCount : 0}, current=${result.summary ? result.summary.headCount : 0}, problems=0)`,
  );
  return 0;
}

function parseArgs(argv) {
  const args = {
    repo: process.cwd(),
    baseRef: process.env.MIGRATIONS_BASE_REF || DEFAULT_BASE_REF,
    migrationsDir: MIGRATIONS_DIR,
    selfTest: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--self-test") args.selfTest = true;
    else if (arg === "--repo") args.repo = path.resolve(argv[++i] ?? "");
    else if (arg === "--base-ref") args.baseRef = argv[++i] ?? "";
    else if (arg === "--migrations-dir") args.migrationsDir = argv[++i] ?? MIGRATIONS_DIR;
    else {
      console.error(`[check-migrations] 未知参数: ${arg}`);
      process.exit(2);
    }
  }
  return args;
}

// ---------------------------------------------------------------------------
// Self-test fixtures (real git repositories created under the OS temp dir)
// ---------------------------------------------------------------------------

function writeFile(root, rel, content) {
  const full = path.join(root, ...rel.split("/"));
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, content, "utf8");
}

function initFixture(files) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "check-migrations-"));
  git(dir, ["init", "-q"]);
  git(dir, ["checkout", "-q", "-b", "main"]);
  git(dir, ["config", "user.email", "selftest@example.invalid"]);
  git(dir, ["config", "user.name", "migrations-selftest"]);
  for (const [rel, content] of Object.entries(files)) writeFile(dir, rel, content);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", "base"]);
  // Simulate refs/remotes/origin/main pointing at the baseline commit.
  git(dir, ["update-ref", "refs/remotes/origin/main", "HEAD"]);
  return dir;
}

function commitFixture(dir, files, message) {
  for (const [rel, content] of Object.entries(files)) {
    if (content === null) rmSync(path.join(dir, ...rel.split("/")), { force: true });
    else writeFile(dir, rel, content);
  }
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", message]);
  return git(dir, ["rev-parse", "HEAD"]).trim();
}

const M = MIGRATIONS_DIR;

function mig(numberName, body) {
  return `-- ${numberName}\n${body}\n`;
}

function runSelfTest() {
  const cases = [];
  const add = (name, expectZero, setup, expectedSubstrings = []) => cases.push({ name, expectZero, setup, expectedSubstrings });

  const base0001 = { [`${M}/0001_system_settings.sql`]: mig("0001_system_settings", "CREATE TABLE system_settings (id TEXT PRIMARY KEY);") };

  add(
    "positive: baseline 0001 unchanged, add 0100+0101 (crossing ranges is not a gap)",
    true,
    () => {
      const dir = initFixture(base0001);
      commitFixture(
        dir,
        {
          [`${M}/0100_users.sql`]: mig("0100_users", "CREATE TABLE users (id TEXT PRIMARY KEY);"),
          [`${M}/0101_platforms.sql`]: mig("0101_platforms", "CREATE TABLE platforms (id TEXT PRIMARY KEY);"),
        },
        "add 0100 0101",
      );
      return dir;
    },
    ["unchanged", "added", "RESULT: PASS"],
  );

  add(
    "positive: 0001 alone, nothing new",
    true,
    () => initFixture(base0001),
    ["RESULT: PASS"],
  );

  add(
    "negative: modify merged 0001",
    false,
    () => {
      const dir = initFixture(base0001);
      commitFixture(dir, { [`${M}/0001_system_settings.sql`]: mig("0001_system_settings", "CREATE TABLE system_settings (id TEXT);") }, "tamper");
      return dir;
    },
    ["已合入迁移被修改", "0001_system_settings.sql"],
  );

  add(
    "negative: delete merged 0001",
    false,
    () => {
      const dir = initFixture(base0001);
      commitFixture(dir, { [`${M}/0001_system_settings.sql`]: null }, "delete");
      return dir;
    },
    ["已合入迁移被删除", "0001_system_settings.sql"],
  );

  add(
    "negative: gap inside 0100-0199 (0100, 0101, 0103)",
    false,
    () => {
      const dir = initFixture(base0001);
      commitFixture(
        dir,
        {
          [`${M}/0100_users.sql`]: mig("0100_users", "a"),
          [`${M}/0101_platforms.sql`]: mig("0101_platforms", "b"),
          [`${M}/0103_content_projects.sql`]: mig("0103_content_projects", "d"),
        },
        "gap",
      );
      return dir;
    },
    ["跳号", "0102"],
  );

  add(
    "negative: gap inside 0001-0099 baseline 0001, head has 0001 + 0003",
    false,
    () => {
      const dir = initFixture(base0001);
      commitFixture(dir, { [`${M}/0003_audit_logs.sql`]: mig("0003_audit_logs", "x") }, "gap-0002");
      return dir;
    },
    ["跳号", "0002"],
  );

  add(
    "negative: file name not in fixed list (0102_creators.sql)",
    false,
    () => {
      const dir = initFixture(base0001);
      commitFixture(dir, { [`${M}/0102_creators.sql`]: mig("0102_creators", "x") }, "wrong-name");
      return dir;
    },
    ["不在契约 §3.2.3.1 固定迁移清单", "0102_creators.sql"],
  );

  add(
    "negative: out-of-range number (0200_ai_jobs.sql)",
    false,
    () => {
      const dir = initFixture(base0001);
      commitFixture(dir, { [`${M}/0200_ai_jobs.sql`]: mig("0200_ai_jobs", "x") }, "out-of-range");
      return dir;
    },
    ["不在契约 §3.2.3.1 固定迁移清单", "0200_ai_jobs.sql"],
  );

  add(
    "negative: baseline ref origin/main missing (fail-closed)",
    false,
    () => {
      const dir = initFixture(base0001);
      git(dir, ["update-ref", "-d", "refs/remotes/origin/main"]);
      return dir;
    },
    ["取不到基线", "fail-closed"],
  );

  const results = [];
  for (const testCase of cases) {
    const dir = testCase.setup();
    let output = "";
    let exitCode = 0;
    try {
      output = execFileSync(process.execPath, [fileURLToPath(import.meta.url), "--repo", dir], {
        encoding: "utf8",
        maxBuffer: 16 * 1024 * 1024,
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (error) {
      exitCode = typeof error.status === "number" ? error.status : 1;
      output = `${error.stdout ?? ""}${error.stderr ?? ""}`;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    const passed = testCase.expectZero ? exitCode === 0 : exitCode !== 0;
    const missingSubstrings = testCase.expectedSubstrings.filter((needle) => !output.includes(needle));
    const caseOk = passed && missingSubstrings.length === 0;
    results.push({ name: testCase.name, exitCode, expectZero: testCase.expectZero, caseOk, missingSubstrings, output });
  }

  console.log("[check-migrations] self-test results:");
  let allOk = true;
  for (const result of results) {
    const expected = result.expectZero ? "exit 0" : "exit != 0";
    const status = result.caseOk ? "PASS" : "FAIL";
    if (!result.caseOk) allOk = false;
    console.log(
      `[check-migrations]   ${status}  ${result.name} (expected ${expected}, actual exit ${result.exitCode}${
        result.missingSubstrings.length > 0 ? `, missing output: ${result.missingSubstrings.join(" | ")}` : ""
      })`,
    );
    if (!result.caseOk) console.log(indent(result.output));
  }
  console.log(`[check-migrations] SELF-TEST RESULT: ${allOk ? "PASS" : "FAIL"} (${results.length} cases)`);
  return allOk ? 0 : 1;
}

function indent(text) {
  return String(text)
    .split(/\r?\n/)
    .filter((line) => line.length > 0)
    .map((line) => `      ${line}`)
    .join("\n");
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.selfTest) {
    process.exit(runSelfTest());
  }
  let result;
  try {
    result = checkMigrations({ repo: args.repo, baseRef: args.baseRef, migrationsDir: args.migrationsDir });
  } catch (error) {
    console.log("[check-migrations] FATAL  " + (error && error.message ? error.message : String(error)));
    console.log("[check-migrations] RESULT: FAIL");
    process.exit(1);
  }
  process.exit(printResult(result));
}

main();
