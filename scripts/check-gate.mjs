#!/usr/bin/env node
// scripts/check-gate.mjs
//
// Fail-closed PR gate for Creator OS (GitHub Actions check name: `gate`).
// Task card: P0S1-W1-002 §六.7 / AC-6; rules: 《全角色链路与推送规则》§1/§7, 《流程硬门禁规则》§六/§七,
// contract §1.2 (task card whitelist is machine readable).
//
// Checks (any failure => non-zero exit, every problem is printed):
//   1. PR body contains exactly the fixed 7 fields, all present and non-empty:
//      放行令 / 任务卡 / W0 批准文件 / 基准 commit / 固定 commit / 改动白名单核对 / 转交
//   2. 放行令 file (team/W0-项目经理/decisions/*放行令-R{NN}-*.md) and W0 批准文件 path exist in the
//      PR base (main) tree — verified via `git ls-tree` / `git cat-file` on origin/main, never from the
//      PR's own diff. Document PRs may write 待 W0 审批（依据放行令 Rxx）before approval; development PRs
//      must give a W0 approval file path that already exists on the base tree.
//   3. Diff whitelist: `git diff --name-only <base>...HEAD`; for development PRs the whitelist table
//      "## 三、允许修改路径白名单" of the task card (read from the base tree) is parsed with the frozen rule:
//      only inline-code (backtick) spans of column 1 count; anything other than whitespace/separators
//      outside the backticks is a parse failure; only exact paths or `path/**` / `path/<dir>/*` wildcards.
//      For document PRs the whitelist comes from the 产出路径 row of the referenced 放行令 file.
//      The window's own `team/<window>/feedback/<task_id>.md` and `team/<window>/notes/**` are allowed
//      (task card §四: 本窗口 feedback/notes 除外; 《全角色链路与推送规则》§4.4).
//   4. 固定 commit must match the PR head SHA (GATE_PR_HEAD_SHA, else HEAD); 基准 commit must resolve.
//
// Usage:
//   node scripts/check-gate.mjs                        # evaluate current PR (env GATE_PR_BODY / PR_BODY)
//   node scripts/check-gate.mjs --self-test            # built-in positive/negative fixtures (real git repos)
//   node scripts/check-gate.mjs --repo DIR --base-ref REF --body-file FILE
//
// Only Node built-in modules are used (no new dependencies).

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const REQUIRED_FIELDS = ["放行令", "任务卡", "W0 批准文件", "基准 commit", "固定 commit", "改动白名单核对", "转交"];
const DECISIONS_DIR = "team/W0-项目经理/decisions/";
const DEFAULT_BASE_REF = "refs/remotes/origin/main";

function git(cwd, args, { allowFail = false, encoding = "utf8" } = {}) {
  try {
    return execFileSync("git", args, {
      cwd,
      encoding,
      maxBuffer: 128 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (allowFail) return null;
    const stderr = error && error.stderr ? String(error.stderr).trim() : String(error && error.message);
    throw new Error(`git ${args.join(" ")} failed: ${stderr}`);
  }
}

function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function truncate(text, max = 80) {
  const value = String(text);
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

// ---------------------------------------------------------------------------
// PR body parsing
// ---------------------------------------------------------------------------

function parsePrBody(raw) {
  const problems = [];
  const fields = new Map();
  const lines = String(raw ?? "")
    .replace(/\r\n/g, "\n")
    .split("\n");
  for (const [index, rawLine] of lines.entries()) {
    const line = rawLine.trim();
    if (!line) continue;
    const match = /^([^：:]+)[：:]\s*(.*)$/.exec(line);
    if (!match) {
      problems.push(`PR 正文第 ${index + 1} 行不是“字段：值”格式: ${truncate(line)}`);
      continue;
    }
    const key = match[1].trim();
    const value = match[2].trim();
    if (!REQUIRED_FIELDS.includes(key)) {
      problems.push(`PR 正文出现固定 7 行字段之外的多余行: ${truncate(line)}`);
      continue;
    }
    if (fields.has(key)) {
      problems.push(`PR 正文字段重复: ${key}`);
      continue;
    }
    fields.set(key, value);
  }
  for (const field of REQUIRED_FIELDS) {
    if (!fields.has(field)) {
      problems.push(`缺少必备字段: ${field}`);
      continue;
    }
    if (!fields.get(field)) problems.push(`必备字段值为空: ${field}`);
  }
  return { fields, problems };
}

function stripBackticks(value) {
  return String(value).replace(/`/g, "").trim();
}

function firstHexToken(value) {
  const match = /(?<![0-9a-f])[0-9a-f]{7,40}(?![0-9a-f])/i.exec(stripBackticks(value));
  return match ? match[0].toLowerCase() : null;
}

// ---------------------------------------------------------------------------
// Whitelist rules
// ---------------------------------------------------------------------------

// Frozen task-card whitelist path grammar: exact path, `path/**`, or `path/<dir>/*`
// (a `*` segment matches exactly one path segment).
function parseWhitelistPath(raw) {
  const value = String(raw).trim();
  if (!value || /\s/.test(value) || value.includes("`")) return null;
  if (value.startsWith("/") || value.startsWith("./") || value.includes("\\") || value.includes("..")) return null;
  const segments = value.split("/");
  if (segments.some((segment) => segment.length === 0)) return null;
  const last = segments[segments.length - 1];
  if (last === "**") {
    const prefixSegments = segments.slice(0, -1);
    if (prefixSegments.length === 0) return null;
    if (prefixSegments.some((segment) => segment.includes("*"))) return null;
    return { raw: value, kind: "dir", base: `${prefixSegments.join("/")}/` };
  }
  if (segments.includes("**")) return null;
  for (const segment of segments) {
    if (segment === "*") continue;
    if (segment.includes("*")) return null;
  }
  return { raw: value, kind: "glob", segments };
}

function ruleMatches(rule, file) {
  if (rule.kind === "dir") return file.startsWith(rule.base);
  if (rule.kind === "exact") return file === rule.target;
  if (rule.kind === "glob") {
    if (rule.regex) return rule.regex.test(file);
    const parts = file.split("/");
    if (parts.length !== rule.segments.length) return false;
    return rule.segments.every((segment, index) => segment === "*" || segment === parts[index]);
  }
  return false;
}

function splitTableRow(row) {
  const trimmed = row.trim();
  if (!trimmed.startsWith("|") || !trimmed.endsWith("|")) return null;
  return trimmed
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim());
}

// Frozen parse rule (task card §六.7 ③): only inline-code spans of column 1 count; anything but
// whitespace/separators outside the backticks fails the parse (fail-closed).
function parseTaskCardWhitelist(markdown, cardPath) {
  const rules = [];
  const problems = [];
  const lines = String(markdown)
    .replace(/\r\n/g, "\n")
    .split("\n");
  const headingIndex = lines.findIndex((line) => /^##\s+三、/.test(line.trim()) && line.includes("白名单"));
  if (headingIndex < 0) {
    return { rules, problems: [`任务卡 ${cardPath} 未找到“## 三、…允许修改路径白名单”章节`] };
  }
  let cursor = headingIndex + 1;
  while (cursor < lines.length && !/^\s*\|/.test(lines[cursor])) {
    if (/^#{2,3}\s+/.test(lines[cursor].trim())) break;
    cursor += 1;
  }
  if (cursor >= lines.length || !/^\s*\|/.test(lines[cursor])) {
    return { rules, problems: [`任务卡 ${cardPath} §三 下未找到白名单表格`] };
  }
  const tableLines = [];
  while (cursor < lines.length && /^\s*\|/.test(lines[cursor])) {
    tableLines.push(lines[cursor].trim());
    cursor += 1;
  }
  if (tableLines.length < 3) {
    return { rules, problems: [`任务卡 ${cardPath} §三 白名单表格行数不足（需表头+分隔+至少 1 行数据）`] };
  }
  if (!/^\|[\s:|-]+\|$/.test(tableLines[1])) {
    return { rules, problems: [`任务卡 ${cardPath} §三 白名单表格缺少合法分隔行`] };
  }
  for (let index = 2; index < tableLines.length; index += 1) {
    const rowNumber = index - 1; // data row number (1-based)
    const cells = splitTableRow(tableLines[index]);
    if (!cells || cells.length < 3) {
      problems.push(`任务卡 ${cardPath} 白名单表第 ${rowNumber} 数据行列数不足 3 列: ${truncate(tableLines[index])}`);
      continue;
    }
    const column1 = cells[0];
    const spans = [...column1.matchAll(/`([^`]*)`/g)].map((match) => match[1]);
    const residue = column1.replace(/`[^`]*`/g, "");
    if (/[^\s、,，;；]/.test(residue)) {
      problems.push(
        `任务卡 ${cardPath} 白名单表第 ${rowNumber} 数据行第 1 列在反引号外含非空白/分隔符内容（fail-closed 解析失败）: ${truncate(column1)}`,
      );
      continue;
    }
    if (spans.length === 0) {
      problems.push(`任务卡 ${cardPath} 白名单表第 ${rowNumber} 数据行第 1 列没有反引号路径: ${truncate(column1)}`);
      continue;
    }
    for (const span of spans) {
      const parsed = parseWhitelistPath(span);
      if (!parsed) {
        problems.push(
          `任务卡 ${cardPath} 白名单表第 ${rowNumber} 数据行路径格式非法（仅允许精确路径或 path/**、path/<dir>/*）: ${truncate(span)}`,
        );
        continue;
      }
      rules.push(parsed);
    }
  }
  if (rules.length === 0 && !problems.some((problem) => problem.includes("格式非法"))) {
    problems.push(`任务卡 ${cardPath} §三 白名单未解析到任何路径`);
  }
  return { rules, problems };
}

// Document PR: whitelist comes from the 产出路径 row of the release order. The prose is not frozen
// machine-readable, so backticked path-like tokens are converted to anchored globs (`…`, `{...}` and
// `*` become wildcards); a token without `/` is anchored at any depth (`**/token`). No parseable
// token => failure (fail-closed).
function parseReleaseOrderOutputPaths(markdown, releasePath) {
  const rules = [];
  const problems = [];
  const lines = String(markdown)
    .replace(/\r\n/g, "\n")
    .split("\n");
  const row = lines.map((line) => line.trim()).find((line) => /^\|\s*产出路径\s*\|/.test(line));
  if (!row) {
    return { rules, problems: [`放行令 ${releasePath} 未找到“产出路径”行`] };
  }
  const cells = splitTableRow(row);
  const cell = cells && cells.length >= 2 ? cells[1] : "";
  const tokens = [...cell.matchAll(/`([^`]*)`/g)].map((match) => match[1].trim()).filter(Boolean);
  for (const token of tokens) {
    if (/\s/.test(token) || token.includes("|")) continue;
    let normalized = token.replace(/\{[^}]*\}/g, "*").replace(/…/g, "*");
    const hasSlash = normalized.includes("/");
    const looksLikeFile = /\.[A-Za-z0-9]+$/.test(normalized) || normalized.includes("*");
    if (!hasSlash && !looksLikeFile) continue;
    if (normalized.endsWith("/")) normalized += "**";
    if (!hasSlash) normalized = `**/${normalized}`;
    // Reject anything that is not a plain path/glob token (e.g. branch placeholders with odd symbols).
    if (/[^\p{L}\p{N}_.\-/*]/u.test(normalized)) continue;
    rules.push({ raw: token, kind: "glob", glob: normalized, regex: globToRegExp(normalized) });
  }
  if (rules.length === 0) {
    problems.push(`放行令 ${releasePath} 的“产出路径”未解析到任何可机读路径`);
  }
  return { rules, problems };
}

function globToRegExp(glob) {
  let source = "^";
  let index = 0;
  while (index < glob.length) {
    if (glob.startsWith("**/", index)) {
      source += "(?:.*/)?";
      index += 3;
      continue;
    }
    if (glob.startsWith("**", index)) {
      source += ".*";
      index += 2;
      continue;
    }
    const char = glob[index];
    if (char === "*") {
      source += "[^/]*";
      index += 1;
      continue;
    }
    source += escapeRegExp(char);
    index += 1;
  }
  source += "$";
  return new RegExp(source);
}

// ---------------------------------------------------------------------------
// Gate evaluation
// ---------------------------------------------------------------------------

export function evaluateGate({ repo, baseRef, prBody, headSha }) {
  const report = [];
  const problems = [];
  const info = (message) => report.push(message);

  // 1. Base ref (PR base = main) must exist; fail-closed otherwise.
  const resolvedBase = git(repo, ["rev-parse", "--verify", "--quiet", `${baseRef}^{commit}`], { allowFail: true });
  const baseSha = resolvedBase ? resolvedBase.trim() : "";
  if (!baseSha) {
    problems.push(`取不到基线 ref ${baseRef}（PR base main 树不可用，需先 git fetch origin main:refs/remotes/origin/main）；gate fail-closed 失败`);
    return { problems, report, ok: false };
  }
  info(`base: ${baseRef} @ ${baseSha}`);

  const effectiveHead = String(headSha || "").trim().toLowerCase() || git(repo, ["rev-parse", "HEAD"]).trim();
  info(`head: ${effectiveHead}`);
  if (!/^[0-9a-f]{7,40}$/.test(effectiveHead)) {
    problems.push(`PR head SHA 非法: ${truncate(effectiveHead)}`);
  }

  // Base tree files (used for release order / approval / task card existence).
  const baseTreeRaw = git(repo, ["-c", "core.quotepath=false", "ls-tree", "-r", "--name-only", "-z", baseSha], { allowFail: true });
  if (baseTreeRaw === null) {
    problems.push(`无法读取基线 ${baseRef} 的文件树；gate fail-closed 失败`);
    return { problems, report, ok: false };
  }
  const baseFiles = baseTreeRaw.split("\0").filter((entry) => entry.length > 0);
  info(`base tree files: ${baseFiles.length}`);

  // 2. PR body: fixed 7 fields, all present and non-empty.
  if (prBody === undefined || prBody === null || String(prBody).trim() === "") {
    problems.push("未提供 PR 正文（GATE_PR_BODY / --body-file），无法校验固定 7 行字段");
  }
  const body = parsePrBody(prBody);
  for (const problem of body.problems) problems.push(problem);
  const fields = body.fields;

  // 3. Task card lookup in base tree -> development PR or document PR.
  let taskId = null;
  let cardPath = null;
  const taskField = fields.get("任务卡");
  if (taskField) {
    const match = /^([A-Za-z0-9][A-Za-z0-9_.-]*)/.exec(stripBackticks(taskField));
    taskId = match ? match[1] : null;
    if (!taskId) {
      problems.push(`任务卡字段无法解析出任务编号: ${truncate(taskField)}`);
    } else {
      const cardRegex = new RegExp(`^team/[^/]+/tasks/${escapeRegExp(taskId)}\\.md$`);
      const candidates = baseFiles.filter((file) => cardRegex.test(file));
      if (candidates.length > 1) {
        problems.push(`任务卡 ${taskId} 在基线 main 树中匹配到多个文件: ${candidates.join(", ")}`);
      } else if (candidates.length === 1) {
        cardPath = candidates[0];
      }
    }
  }
  const isDocPr = cardPath === null && taskId !== null;
  info(cardPath ? `mode: development PR (task card ${cardPath} from base tree)` : `mode: document PR (no task card file for ${taskId ?? "?"} in base tree)`);

  // 4. 放行令 field + file existence in base tree.
  let releaseOrder = null;
  const releaseField = fields.get("放行令");
  if (releaseField) {
    const value = stripBackticks(releaseField);
    const match = /^R(\d{2,})(?!\d)/.exec(value);
    if (match) {
      const number = `R${match[1]}`;
      const fileRegex = new RegExp(`^${escapeRegExp(DECISIONS_DIR)}.*放行令-${number}-[^/]*\\.md$`);
      const candidates = baseFiles.filter((file) => fileRegex.test(file));
      if (candidates.length === 0) {
        problems.push(`放行令 ${number} 文件在基线 main 树中不存在（期望 ${DECISIONS_DIR}*放行令-${number}-*.md）`);
        releaseOrder = { kind: "R", number, file: null };
      } else {
        releaseOrder = { kind: "R", number, file: candidates[0] };
        info(`放行令: ${number} -> ${candidates[0]} (exists in base tree)`);
      }
    } else if (/^W0\s*产出/.test(value)) {
      releaseOrder = { kind: "W0", number: null, file: null };
      info("放行令: W0 产出（W0 自执笔文档 PR，无独立放行令文件）");
    } else {
      problems.push(`放行令字段无法解析（应为 R{NN} 或 W0 文档 PR 的“W0 产出”）: ${truncate(value)}`);
    }
  }

  const findReleaseOrderFile = (number) => {
    const fileRegex = new RegExp(`^${escapeRegExp(DECISIONS_DIR)}.*放行令-${number}-[^/]*\\.md$`);
    return baseFiles.find((file) => fileRegex.test(file)) ?? null;
  };

  // 5. W0 批准文件: must exist in the base tree (or be a permitted pending/W0 form for doc PRs).
  const approvalField = fields.get("W0 批准文件");
  if (approvalField) {
    const value = stripBackticks(approvalField);
    const pathMatch = /^(team\/W0-项目经理\/decisions\/[^\s（(]+\.md)/.exec(value);
    if (pathMatch) {
      const approvalPath = pathMatch[1];
      if (!baseFiles.includes(approvalPath)) {
        problems.push(`W0 批准文件在基线 main 树中不存在: ${approvalPath}`);
      } else {
        info(`W0 批准文件: ${approvalPath} (exists in base tree)`);
      }
    } else if (/^W0\s*产出/.test(value)) {
      if (!isDocPr) {
        problems.push("开发 PR 的 W0 批准文件必须是基线 main 树中存在的批准文件路径，不得写“W0 产出”");
      } else {
        info("W0 批准文件: W0 产出（文档 PR）");
      }
    } else if (/^待\s*W0\s*审批/.test(value)) {
      if (!isDocPr) {
        problems.push("开发 PR 的 W0 批准文件不得为“待 W0 审批”状态，必须给出 W0 批准文件路径");
      } else {
        const pendingMatch = /放行令\s*(R\d{2,})/.exec(value);
        const number = pendingMatch ? pendingMatch[1] : releaseOrder && releaseOrder.kind === "R" ? releaseOrder.number : null;
        if (!number) {
          problems.push(`文档 PR 写“待 W0 审批”时须注明“依据放行令 Rxx”: ${truncate(value)}`);
        } else {
          const file = findReleaseOrderFile(number);
          if (!file) {
            problems.push(`文档 PR 批准前引用的放行令 ${number} 在基线 main 树中不存在`);
          } else {
            info(`W0 批准文件: 待 W0 审批（依据放行令 ${number} -> ${file}）`);
          }
        }
      }
    } else {
      problems.push(`W0 批准文件字段无法解析（需为 ${DECISIONS_DIR}*.md 路径；文档 PR 批准前可写“待 W0 审批（依据放行令 Rxx）”）: ${truncate(value)}`);
    }
  }

  // 6. 基准 commit / 固定 commit.
  const baseCommitField = fields.get("基准 commit");
  if (baseCommitField) {
    const token = firstHexToken(baseCommitField);
    if (!token) {
      problems.push(`基准 commit 无法解析出 commit SHA: ${truncate(baseCommitField)}`);
    } else {
      const exists = git(repo, ["cat-file", "-e", `${token}^{commit}`], { allowFail: true });
      if (exists === null) problems.push(`基准 commit ${token} 不是仓库中存在的 commit`);
      else info(`基准 commit: ${token} (exists)`);
    }
  }
  const fixedCommitField = fields.get("固定 commit");
  if (fixedCommitField) {
    const token = firstHexToken(fixedCommitField);
    if (!token) {
      problems.push(`固定 commit 无法解析出 commit SHA: ${truncate(fixedCommitField)}`);
    } else {
      const resolved = git(repo, ["rev-parse", "--verify", "--quiet", `${token}^{commit}`], { allowFail: true });
      if (!resolved) {
        problems.push(`固定 commit ${token} 不是仓库中存在的 commit`);
      } else if (!/^[0-9a-f]{7,40}$/.test(effectiveHead) || !effectiveHead.startsWith(token)) {
        problems.push(`固定 commit（${token}）与 PR head（${effectiveHead}）不一致：PR 正文必须写最终 HEAD 的完整 SHA`);
      } else {
        info(`固定 commit: ${token} (matches PR head ${effectiveHead})`);
      }
    }
  }

  // 7. 改动白名单核对 / 转交 self-declarations.
  const declarationField = fields.get("改动白名单核对");
  if (declarationField) {
    const value = stripBackticks(declarationField);
    if (!/^(是|否)/.test(value)) {
      problems.push(`改动白名单核对字段须以“是”或“否”开头: ${truncate(value)}`);
    } else if (value.startsWith("否")) {
      problems.push("改动白名单核对字段自报“否”（越界），gate 直接失败");
    }
  }
  const handoffField = fields.get("转交");
  if (handoffField) {
    const value = stripBackticks(handoffField);
    if (!/^→\s*\S+/.test(value)) {
      problems.push(`转交字段须为“→ {下一棒}（经用户转发）”格式: ${truncate(value)}`);
    }
  }

  // 8. Whitelist rules.
  let rules = [];
  if (cardPath) {
    const cardContent = git(repo, ["show", `${baseSha}:${cardPath}`], { allowFail: true });
    if (cardContent === null) {
      problems.push(`无法从基线 main 树读取任务卡 ${cardPath}`);
    } else {
      const parsed = parseTaskCardWhitelist(cardContent, cardPath);
      for (const problem of parsed.problems) problems.push(problem);
      rules = parsed.rules;
      const windowDir = cardPath.split("/").slice(0, 2).join("/");
      // 任务卡 §四 禁止路径: team/** (本窗口 feedback/notes 除外); 链路规则 §4.4 feedback 随 PR 同交.
      rules.push({ raw: `${windowDir}/feedback/${taskId}.md`, kind: "exact", target: `${windowDir}/feedback/${taskId}.md` });
      rules.push({ raw: `${windowDir}/notes/**`, kind: "dir", base: `${windowDir}/notes/` });
      info(`whitelist: task card ${cardPath} -> ${parsed.rules.length} rules (+ own feedback/notes: ${windowDir}/feedback/${taskId}.md, ${windowDir}/notes/**)`);
    }
  } else if (releaseOrder && releaseOrder.kind === "R" && releaseOrder.file) {
    const releaseContent = git(repo, ["show", `${baseSha}:${releaseOrder.file}`], { allowFail: true });
    if (releaseContent === null) {
      problems.push(`无法从基线 main 树读取放行令 ${releaseOrder.file}`);
    } else {
      const parsed = parseReleaseOrderOutputPaths(releaseContent, releaseOrder.file);
      for (const problem of parsed.problems) problems.push(problem);
      rules = parsed.rules;
      info(`whitelist: release order ${releaseOrder.file} 产出路径 -> ${parsed.rules.length} glob rules`);
    }
  } else if (releaseOrder && releaseOrder.kind === "W0") {
    rules = [
      { raw: "phases/**", kind: "dir", base: "phases/" },
      { raw: "team/W0-项目经理/**", kind: "dir", base: "team/W0-项目经理/" },
    ];
    info("whitelist: W0 产出 -> phases/**, team/W0-项目经理/**");
  } else {
    problems.push("无法确定改动白名单来源（任务卡缺失且放行令不可用）");
  }
  for (const rule of rules) {
    info(`  rule: ${rule.raw}${rule.kind === "glob" && rule.regex ? `  ~= ${rule.regex}` : ""}`);
  }

  // 9. Diff whitelist enforcement.
  const diffRaw = git(repo, ["-c", "core.quotepath=false", "diff", "--name-only", "-z", `${baseSha}...HEAD`], { allowFail: true });
  if (diffRaw === null) {
    problems.push(`无法计算 git diff ${baseSha}...HEAD（需完整历史 fetch-depth: 0）；gate fail-closed 失败`);
  } else {
    const changedFiles = diffRaw.split("\0").filter((entry) => entry.length > 0).sort();
    info(`changed files (${changedFiles.length}):`);
    for (const file of changedFiles) {
      const allowed = rules.some((rule) => ruleMatches(rule, file));
      if (allowed) {
        info(`  OK    ${file}`);
      } else {
        info(`  FAIL  ${file}  (不在白名单内)`);
        problems.push(`改动文件越界（不在白名单内）: ${file}`);
      }
    }
  }

  const ok = problems.length === 0;
  return { problems, report, ok };
}

function printResult(result) {
  console.log("[gate] Creator OS PR gate (fail-closed)");
  for (const line of result.report) console.log(`[gate] ${line}`);
  if (result.problems.length > 0) {
    console.log(`[gate] 问题清单（${result.problems.length} 项）：`);
    for (const problem of result.problems) console.log(`[gate]   - ${problem}`);
    console.log("[gate] RESULT: FAIL");
    return 1;
  }
  console.log("[gate] RESULT: PASS");
  return 0;
}

function parseArgs(argv) {
  const args = {
    repo: process.cwd(),
    baseRef: process.env.GATE_BASE_REF || DEFAULT_BASE_REF,
    body: undefined,
    bodyFile: null,
    selfTest: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--self-test") args.selfTest = true;
    else if (arg === "--repo") args.repo = path.resolve(argv[++i] ?? "");
    else if (arg === "--base-ref") args.baseRef = argv[++i] ?? "";
    else if (arg === "--body-file") args.bodyFile = path.resolve(argv[++i] ?? "");
    else if (arg === "--body") args.body = argv[++i] ?? "";
    else {
      console.error(`[gate] 未知参数: ${arg}`);
      process.exit(2);
    }
  }
  if (args.bodyFile) args.body = readFileSync(args.bodyFile, "utf8");
  else if (args.body === undefined) args.body = process.env.GATE_PR_BODY ?? process.env.PR_BODY ?? "";
  return args;
}

// ---------------------------------------------------------------------------
// Self-test fixtures (real git repositories created under the OS temp dir)
// ---------------------------------------------------------------------------

function writeFixtureFile(root, rel, content) {
  const full = path.join(root, ...rel.split("/"));
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, content, "utf8");
}

function initFixtureRepo(files) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "gate-selftest-"));
  git(dir, ["init", "-q"]);
  git(dir, ["checkout", "-q", "-b", "main"]);
  git(dir, ["config", "user.email", "selftest@example.invalid"]);
  git(dir, ["config", "user.name", "gate-selftest"]);
  for (const [rel, content] of Object.entries(files)) writeFixtureFile(dir, rel, content);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", "base"]);
  git(dir, ["update-ref", "refs/remotes/origin/main", "HEAD"]);
  return dir;
}

function commitFixtureFiles(dir, files, message) {
  for (const [rel, content] of Object.entries(files)) {
    if (content === null) rmSync(path.join(dir, ...rel.split("/")), { force: true });
    else writeFixtureFile(dir, rel, content);
  }
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", message]);
  return git(dir, ["rev-parse", "HEAD"]).trim();
}

const W0_DIR = "team/W0-项目经理/decisions";
const CARD_DIR = "team/W1-平台底座工程师/tasks";

const CARD_OK = `# 任务包 P0S1-T-001：gate 自测任务卡

| 冻结头 | 内容 |
|-|-|
| 状态 | 已批准 |

## 三、允许修改路径白名单（精确路径，不含“等”；第 1 列仅反引号路径，供 gate 解析）

| 路径 | 允许操作 | 说明 |
|-|-|-|
| \`.github/workflows/**\` | 新增/修改 | 说明列里出现 \`反引号\` 与中文不影响解析 |
| \`scripts/**\` | 新增/修改 | 脚本 |
| \`package.json\` | 修改 | 仅新增脚本入口 |
| \`README.md\` | 修改 | 文档 |

## 四、明确非目标与禁止路径

- 不改 \`docs/**\`
`;

const CARD_BAD_COL1_CHINESE = CARD_OK.replace("| `scripts/**` | 新增/修改 | 脚本 |", "| `scripts/**`（脚本） | 新增/修改 | 脚本 |");

const CARD_BAD_COL1_NO_CODE = CARD_OK.replace("| `scripts/**` | 新增/修改 | 脚本 |", "| scripts/** | 新增/修改 | 脚本 |");

const CARD_BAD_PATH_FORM = CARD_OK.replace("| `scripts/**` | 新增/修改 | 脚本 |", "| `scripts/*/x*` | 新增/修改 | 脚本 |");

const RELEASE_R97 = `# 放行令 R97 · 对象 W9 · 文档自测

| 项 | 内容 |
|-|-|
| 编号 | R97 |
| 对象窗口 | W9 |
| 产出路径 | 仅 \`team/W0-项目经理/decisions/\` 下文件与 \`team/W9-项目秘书-任务调度与提示词工程师/board/STATUS.md\` |
`;

const RELEASE_R98 = `# 放行令 R98 · 对象 W1 · 自测

| 项 | 内容 |
|-|-|
| 编号 | R98 |
| 产出路径 | 分支 \`w1/P0S1-T-001\`：PR 改动落在任务卡内；\`team/W1-平台底座工程师/feedback/P0S1-T-001.md\` |
`;

const APPROVAL_R98 = `# 审批 R98 · 自测

| 状态 | 版本 | 审批 | 日期 |
|-|-|-|-|
| 已批准 | v1.0 | W0：批准 | 2026-12-31 |
`;

function baseFixture(extra = {}) {
  return {
    [`${CARD_DIR}/P0S1-T-001.md`]: CARD_OK,
    [`${W0_DIR}/2026-12-31-放行令-R98-W1-自测.md`]: RELEASE_R98,
    [`${W0_DIR}/2026-12-31-放行令-R97-W9-文档自测.md`]: RELEASE_R97,
    [`${W0_DIR}/2026-12-31-审批-R98-自测.md`]: APPROVAL_R98,
    "README.md": "# fixture\n",
    "docs/README.md": "docs\n",
    ...extra,
  };
}

function devBody({ baseSha, headSha, overrides = {}, omit = [], extraLines = [] }) {
  const values = {
    放行令: "R98",
    任务卡: "P0S1-T-001",
    "W0 批准文件": "team/W0-项目经理/decisions/2026-12-31-审批-R98-自测.md",
    "基准 commit": baseSha,
    "固定 commit": headSha,
    改动白名单核对: "是（全部落在任务卡白名单内）",
    转交: "→ W9（经用户转发）",
    ...overrides,
  };
  const lines = [];
  for (const field of REQUIRED_FIELDS) {
    if (omit.includes(field)) continue;
    lines.push(`${field}：${values[field]}`);
  }
  lines.push(...extraLines);
  return lines.join("\n");
}

function runGateChild(dir, body, baseRef = "refs/remotes/origin/main") {
  const bodyFile = path.join(dir, ".gate-body.txt");
  writeFileSync(bodyFile, body ?? "", "utf8");
  const env = { ...process.env };
  delete env.GATE_PR_BODY;
  delete env.PR_BODY;
  delete env.GATE_PR_HEAD_SHA;
  try {
    const stdout = execFileSync(
      process.execPath,
      [fileURLToPath(import.meta.url), "--repo", dir, "--base-ref", baseRef, "--body-file", bodyFile],
      { encoding: "utf8", env, maxBuffer: 32 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] },
    );
    return { exitCode: 0, output: stdout };
  } catch (error) {
    return {
      exitCode: typeof error.status === "number" ? error.status : 1,
      output: `${error.stdout ?? ""}${error.stderr ?? ""}`,
    };
  }
}

function runSelfTest() {
  const cases = [];
  const add = (name, expectZero, build, expectedSubstrings = []) => cases.push({ name, expectZero, build, expectedSubstrings });

  // Positive: compliant development PR.
  add(
    "positive: dev PR body 7 lines + release order/approval in base tree + all changes in whitelist",
    true,
    () => {
      const dir = initFixtureRepo(baseFixture());
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      const headSha = commitFixtureFiles(
        dir,
        {
          "scripts/check-demo.mjs": "// demo\n",
          "package.json": "{}\n",
          "README.md": "# fixture updated\n",
          "team/W1-平台底座工程师/feedback/P0S1-T-001.md": "feedback\n",
          "team/W1-平台底座工程师/notes/n.md": "notes\n",
        },
        "pr changes",
      );
      return { dir, body: devBody({ baseSha, headSha }) };
    },
    ["RESULT: PASS"],
  );

  // Negative: missing field.
  add(
    "negative: PR body missing 转交 field",
    false,
    () => {
      const dir = initFixtureRepo(baseFixture());
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      const headSha = commitFixtureFiles(dir, { "scripts/a.mjs": "// a\n" }, "change");
      return { dir, body: devBody({ baseSha, headSha, omit: ["转交"] }) };
    },
    ["缺少必备字段: 转交"],
  );

  // Negative: empty field value.
  add(
    "negative: PR body empty 放行令 value",
    false,
    () => {
      const dir = initFixtureRepo(baseFixture());
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      const headSha = commitFixtureFiles(dir, { "scripts/a.mjs": "// a\n" }, "change");
      return { dir, body: devBody({ baseSha, headSha, overrides: { 放行令: "" } }) };
    },
    ["必备字段值为空: 放行令"],
  );

  // Negative: extra non-standard line in PR body.
  add(
    "negative: PR body has an extra line outside the fixed 7 fields",
    false,
    () => {
      const dir = initFixtureRepo(baseFixture());
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      const headSha = commitFixtureFiles(dir, { "scripts/a.mjs": "// a\n" }, "change");
      return { dir, body: devBody({ baseSha, headSha, extraLines: ["备注：顺手改了别的东西"] }) };
    },
    ["固定 7 行字段之外的多余行"],
  );

  // Negative: release order file does not exist in base tree.
  add(
    "negative: 放行令 R77 not present in base tree",
    false,
    () => {
      const dir = initFixtureRepo(baseFixture());
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      const headSha = commitFixtureFiles(dir, { "scripts/a.mjs": "// a\n" }, "change");
      return { dir, body: devBody({ baseSha, headSha, overrides: { 放行令: "R77" } }) };
    },
    ["放行令 R77 文件在基线 main 树中不存在"],
  );

  // Negative: approval file does not exist in base tree.
  add(
    "negative: W0 批准文件 path not present in base tree",
    false,
    () => {
      const dir = initFixtureRepo(baseFixture());
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      const headSha = commitFixtureFiles(dir, { "scripts/a.mjs": "// a\n" }, "change");
      return {
        dir,
        body: devBody({
          baseSha,
          headSha,
          overrides: { "W0 批准文件": "team/W0-项目经理/decisions/2026-12-31-审批-R77-不存在.md" },
        }),
      };
    },
    ["W0 批准文件在基线 main 树中不存在"],
  );

  // Negative: approval file only exists inside the PR itself (must not self-certify).
  add(
    "negative: approval file added only by the PR itself (base tree has no such file)",
    false,
    () => {
      const dir = initFixtureRepo(baseFixture());
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      const headSha = commitFixtureFiles(
        dir,
        {
          "scripts/a.mjs": "// a\n",
          "team/W0-项目经理/decisions/2026-12-31-审批-R98-PR自证.md": "# fake approval\n",
        },
        "self certify",
      );
      return {
        dir,
        body: devBody({
          baseSha,
          headSha,
          overrides: { "W0 批准文件": "team/W0-项目经理/decisions/2026-12-31-审批-R98-PR自证.md" },
        }),
      };
    },
    ["W0 批准文件在基线 main 树中不存在", "改动文件越界"],
  );

  // Negative: out-of-bounds change.
  add(
    "negative: diff contains file outside whitelist (docs/evil.md)",
    false,
    () => {
      const dir = initFixtureRepo(baseFixture());
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      const headSha = commitFixtureFiles(dir, { "scripts/a.mjs": "// a\n", "docs/evil.md": "evil\n" }, "out of bounds");
      return { dir, body: devBody({ baseSha, headSha }) };
    },
    ["改动文件越界（不在白名单内）: docs/evil.md"],
  );

  // Negative: whitelist column 1 contains Chinese text outside backticks.
  add(
    "negative: task card whitelist column 1 has Chinese text outside backticks",
    false,
    () => {
      const dir = initFixtureRepo(baseFixture({ [`${CARD_DIR}/P0S1-T-002.md`]: CARD_BAD_COL1_CHINESE }));
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      const headSha = commitFixtureFiles(dir, { "scripts/a.mjs": "// a\n" }, "change");
      return { dir, body: devBody({ baseSha, headSha, overrides: { 任务卡: "P0S1-T-002" } }) };
    },
    ["反引号外含非空白/分隔符内容"],
  );

  // Negative: whitelist column 1 has no backticked path.
  add(
    "negative: task card whitelist column 1 has no backtick path",
    false,
    () => {
      const dir = initFixtureRepo(baseFixture({ [`${CARD_DIR}/P0S1-T-003.md`]: CARD_BAD_COL1_NO_CODE }));
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      const headSha = commitFixtureFiles(dir, { "scripts/a.mjs": "// a\n" }, "change");
      return { dir, body: devBody({ baseSha, headSha, overrides: { 任务卡: "P0S1-T-003" } }) };
    },
    ["反引号外含非空白/分隔符内容"],
  );

  // Negative: whitelist path uses a non-frozen wildcard form.
  add(
    "negative: task card whitelist path uses illegal wildcard form (scripts/*/x*)",
    false,
    () => {
      const dir = initFixtureRepo(baseFixture({ [`${CARD_DIR}/P0S1-T-004.md`]: CARD_BAD_PATH_FORM }));
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      const headSha = commitFixtureFiles(dir, { "scripts/a.mjs": "// a\n" }, "change");
      return { dir, body: devBody({ baseSha, headSha, overrides: { 任务卡: "P0S1-T-004" } }) };
    },
    ["路径格式非法"],
  );

  // Negative: 固定 commit does not match PR head.
  add(
    "negative: 固定 commit does not match PR head SHA",
    false,
    () => {
      const dir = initFixtureRepo(baseFixture());
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      commitFixtureFiles(dir, { "scripts/a.mjs": "// a\n" }, "change");
      return { dir, body: devBody({ baseSha, headSha: baseSha }) };
    },
    ["与 PR head", "不一致"],
  );

  // Negative: self-declared out-of-bounds.
  add(
    "negative: 改动白名单核对 self-declares 否",
    false,
    () => {
      const dir = initFixtureRepo(baseFixture());
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      const headSha = commitFixtureFiles(dir, { "scripts/a.mjs": "// a\n" }, "change");
      return { dir, body: devBody({ baseSha, headSha, overrides: { 改动白名单核对: "否（越界）" } }) };
    },
    ["自报“否”"],
  );

  // Negative: baseline ref missing (fail-closed).
  add(
    "negative: origin/main baseline ref missing => fail-closed",
    false,
    () => {
      const dir = initFixtureRepo(baseFixture());
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      const headSha = commitFixtureFiles(dir, { "scripts/a.mjs": "// a\n" }, "change");
      git(dir, ["update-ref", "-d", "refs/remotes/origin/main"]);
      return { dir, body: devBody({ baseSha, headSha }) };
    },
    ["取不到基线 ref"],
  );

  // Positive: document PR with 待 W0 审批（依据放行令 Rxx）.
  add(
    "positive: doc PR pending W0 approval with 依据放行令 R97 and outputs inside 产出路径",
    true,
    () => {
      const dir = initFixtureRepo(baseFixture());
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      const headSha = commitFixtureFiles(
        dir,
        {
          "team/W0-项目经理/decisions/2026-12-31-新记录.md": "# record\n",
          "team/W9-项目秘书-任务调度与提示词工程师/board/STATUS.md": "# status\n",
        },
        "doc changes",
      );
      const body = [
        "放行令：R97",
        "任务卡：W9-文档自测主题",
        "W0 批准文件：待 W0 审批（依据放行令 R97）",
        `基准 commit：${baseSha}`,
        `固定 commit：${headSha}`,
        "改动白名单核对：是（全部在放行令产出路径内）",
        "转交：→ W0（经用户转发）",
      ].join("\n");
      return { dir, body };
    },
    ["mode: document PR", "RESULT: PASS"],
  );

  // Negative: document PR pending approval referencing a missing release order.
  add(
    "negative: doc PR pending approval references missing 放行令 R77",
    false,
    () => {
      const dir = initFixtureRepo(baseFixture());
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      const headSha = commitFixtureFiles(dir, { "team/W0-项目经理/decisions/2026-12-31-新记录.md": "# r\n" }, "doc");
      const body = [
        "放行令：R97",
        "任务卡：W9-文档自测主题",
        "W0 批准文件：待 W0 审批（依据放行令 R77）",
        `基准 commit：${baseSha}`,
        `固定 commit：${headSha}`,
        "改动白名单核对：是（全部在放行令产出路径内）",
        "转交：→ W0（经用户转发）",
      ].join("\n");
      return { dir, body };
    },
    ["放行令 R77 在基线 main 树中不存在"],
  );

  // Negative: document PR changes a file outside 产出路径.
  add(
    "negative: doc PR changes file outside 产出路径",
    false,
    () => {
      const dir = initFixtureRepo(baseFixture());
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      const headSha = commitFixtureFiles(
        dir,
        { "team/W0-项目经理/decisions/2026-12-31-新记录.md": "# r\n", "contracts/P0-S1-契约冻结表.md": "tamper\n" },
        "doc out of bounds",
      );
      const body = [
        "放行令：R97",
        "任务卡：W9-文档自测主题",
        "W0 批准文件：待 W0 审批（依据放行令 R97）",
        `基准 commit：${baseSha}`,
        `固定 commit：${headSha}`,
        "改动白名单核对：是（全部在放行令产出路径内）",
        "转交：→ W0（经用户转发）",
      ].join("\n");
      return { dir, body };
    },
    ["改动文件越界（不在白名单内）: contracts/P0-S1-契约冻结表.md"],
  );

  // Positive: real repository task card tables all parse (regression against the actual cards on origin/main).
  add(
    "positive: real origin/main task cards (all P0S1-* cards) whitelist tables parse cleanly",
    true,
    () => {
      const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
      const dir = mkdtempSync(path.join(os.tmpdir(), "gate-realtree-"));
      // Use a copy of the real repo's base tree so the fixture never touches the working repo.
      git(repoRoot, ["clone", "-q", "--no-hardlinks", repoRoot, dir]);
      git(dir, ["checkout", "-q", "-B", "main", "origin/main"]);
      git(dir, ["update-ref", "refs/remotes/origin/main", "HEAD"]);
      // Reset the dummy remote-tracking refs so the clone only simulates the base tree.
      const baseSha = git(dir, ["rev-parse", "HEAD"]).trim();
      // Task card P0S1-W1-002 itself + its own PR files (branch w1/P0S1-W1-002).
      const cardPath = "team/W1-平台底座工程师/tasks/P0S1-W1-002.md";
      const cardExists = git(dir, ["cat-file", "-e", `HEAD:${cardPath}`], { allowFail: true }) !== null;
      if (!cardExists) {
        rmSync(dir, { recursive: true, force: true });
        return null;
      }
      const approvalPath = "team/W0-项目经理/decisions/2026-12-31-审批-R02-P0-S1契约v0.4与21卡.md";
      const releaseFile = baseFilesOf(dir).find((file) => /^team\/W0-项目经理\/decisions\/.*放行令-R08-[^/]*\.md$/.test(file));
      const headSha = commitFixtureFiles(
        dir,
        {
          "scripts/__selftest_dummy__.mjs": "// selftest\n",
          "team/W1-平台底座工程师/feedback/P0S1-W1-002.md": "feedback\n",
        },
        "real-tree selftest changes",
      );
      const body = [
        `放行令：R08`,
        "任务卡：P0S1-W1-002",
        `W0 批准文件：${approvalPath}`,
        `基准 commit：${baseSha}`,
        `固定 commit：${headSha}`,
        "改动白名单核对：是（全部在白名单内）",
        "转交：→ W9（经用户转发）",
      ].join("\n");
      if (!releaseFile) return { dir, body: body.replace("R08", "R99") };
      return { dir, body };
    },
    ["mode: development PR (task card team/W1-平台底座工程师/tasks/P0S1-W1-002.md", "RESULT: PASS"],
  );

  const results = [];
  for (const testCase of cases) {
    const fixture = testCase.build();
    if (fixture === null) {
      results.push({ name: testCase.name, skipped: true });
      continue;
    }
    const { exitCode, output } = runGateChild(fixture.dir, fixture.body);
    rmSync(fixture.dir, { recursive: true, force: true });
    const passed = testCase.expectZero ? exitCode === 0 : exitCode !== 0;
    const missingSubstrings = testCase.expectedSubstrings.filter((needle) => !output.includes(needle));
    const caseOk = passed && missingSubstrings.length === 0;
    results.push({ name: testCase.name, exitCode, expectZero: testCase.expectZero, caseOk, missingSubstrings, output });
  }

  console.log("[gate] self-test results:");
  let allOk = true;
  for (const result of results) {
    if (result.skipped) {
      console.log(`[gate]   SKIP  ${result.name}`);
      continue;
    }
    const expected = result.expectZero ? "exit 0" : "exit != 0";
    const status = result.caseOk ? "PASS" : "FAIL";
    if (!result.caseOk) allOk = false;
    console.log(
      `[gate]   ${status}  ${result.name} (expected ${expected}, actual exit ${result.exitCode}${
        result.missingSubstrings.length > 0 ? `, missing output: ${result.missingSubstrings.join(" | ")}` : ""
      })`,
    );
    if (!result.caseOk) {
      console.log(
        String(result.output)
          .split(/\r?\n/)
          .filter((line) => line.length > 0)
          .map((line) => `      ${line}`)
          .join("\n"),
      );
    }
  }
  const executed = results.filter((result) => !result.skipped).length;
  console.log(`[gate] SELF-TEST RESULT: ${allOk ? "PASS" : "FAIL"} (${executed} cases executed)`);
  return allOk ? 0 : 1;
}

function baseFilesOf(dir) {
  const raw = git(dir, ["-c", "core.quotepath=false", "ls-tree", "-r", "--name-only", "-z", "HEAD"], { allowFail: true }) ?? "";
  return raw.split("\0").filter((entry) => entry.length > 0);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.selfTest) {
    process.exit(runSelfTest());
  }
  let result;
  try {
    result = evaluateGate({
      repo: args.repo,
      baseRef: args.baseRef,
      prBody: args.body,
      headSha: process.env.GATE_PR_HEAD_SHA || "",
    });
  } catch (error) {
    console.log("[gate] FATAL  " + (error && error.message ? error.message : String(error)));
    console.log("[gate] RESULT: FAIL");
    process.exit(1);
  }
  process.exit(printResult(result));
}

main();
