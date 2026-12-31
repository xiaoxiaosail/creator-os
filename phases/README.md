# phases/ 阶段目录说明

本目录存放**阶段维度**的文档：全阶段路线图与各阶段任务书。由 **W0 项目经理执笔**，用户确认后由 W0 冻结；其他窗口只读。

## 命名规则

| 文件 | 说明 |
|-|-|
| `ROADMAP-v{major}.md` | 全阶段路线图（当前占位 `ROADMAP-v1.md`，待 W0 提交） |
| `P{阶段}-S{子阶段}.md` | 阶段任务书，例如 `P0-S1.md` |
| `_TEMPLATE.md` | 阶段任务书模板入口，正文以 [`templates/phase.md`](../templates/phase.md) 为单一来源 |

## 冻结规则

1. 阶段任务书按 [`templates/phase.md`](../templates/phase.md) 编写，顶部必须填写冻结头：`状态 / 版本 / 基线 commit / 审批 / 日期`。
2. **W0 执笔、用户确认、W0 冻结**；冻结后为只读基线，其他窗口与开发/审核不得修改。
3. 冻结后的阶段任务书如需调整范围、验收或依赖，走 [`templates/change-request.md`](../templates/change-request.md) 变更单，经 **W0 批准**后由 W0 原位更新并升版本号。
4. 阶段任务书是 W9 拆任务卡的直接依据；W9 不得新增需求或放宽验收标准。
