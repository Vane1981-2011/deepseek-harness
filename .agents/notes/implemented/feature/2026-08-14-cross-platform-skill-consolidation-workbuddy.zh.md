# Agent Note: 跨平台技能合并（WorkBuddy）

Status: implemented

[English](2026-08-14-cross-platform-skill-consolidation-workbuddy.md) | 中文

## 问题

zcode 迁移把技能生态的 zcode 副本带入了仓库，但 WorkBuddy 平台（`~/.workbuddy/skills/`）携带着同一批技能的、已分叉的第二份副本。两份副本已经漂移：同一技能名对应不同的版本、完整度与质量门禁等级，仓库无法判断哪份是权威。

## 决策

枚举两份名称集，求出精确同名交集与语义近似匹配，逐对读取双方，按完整度、版本与质量门禁等级保留更优者。四个明显胜出方——WorkBuddy 副本显著更丰富——替换了较弱的仓库副本：

| 仓库名（保留） | WorkBuddy 来源 | 前 → 后（行数） | 理由 |
|---|---|---|---|
| `weread-skills` | `weread-skills` | 107 → 406 | 新增 Obsidian 笔记生成与 Cookie 刷新（v3.0.0） |
| `tax-risk-indicators` | `tax-risk-early-warning-engine` | 485 → 594 | 15 个建安预警指标、三区阈值、JSON 输出（enhanced） |
| `picture-book-creator` | `picture-book-pipeline` | 265 → 529 | 7 种作品类型、4 种角色系统、5 种版面模式（v3.5.0, enhanced） |
| `video-production-suite` | `video-production-pipeline` | 128 → 881 | Remotion 流水线 + 认识→模仿→创新→超越方法论（v4.0.0, enhanced） |

每个场景都保留仓库技能名，使既有交叉引用保持有效；仅升级正文与描述。剥离 WorkBuddy 副本的平台耦合——`zcode:` frontmatter 字段、结尾的「executor 角色 / zcode-embedding-standard」附录、以及 `~/.workbuddy/…` 路径引用——使升级后的技能不再指向任何 WorkBuddy 专属资源。

其余重叠对保留仓库副本：`first-principles-reasoning`（仓库 v3.6 胜过 WorkBuddy v2.0.0），`cangjie-skill`、`contract-risk-scanner`、`investment-risk-engine`、`creative-origin-engine` 彼此仅差几行、无明显胜者。`industry-analysis-assistant` 无 WorkBuddy 对应物，`unified-risk-engine` 已包含 WorkBuddy 的 `risk-assessment-matrix`。

## 已考虑的替代方案

**改用 WorkBuddy 名称。** 重命名会破坏仓库自身的交叉引用（`unified-risk-engine`、`contract-risk-scanner`、`audit-engineer-agent` 都指名了被替换技能）；保留仓库名以较小代价（与 WorkBuddy 源名称略有出入）换取兼容性。

**导入每个 WorkBuddy 独有技能。** 本次请求范围限定为比较相同技能；WorkBuddy 独有技能（code-review-enhanced、ast-refactor-engine、predictive-bug-detection 等）是另一次迁移决策，而非同技能比较。

## 后果

四个技能的正文显著更丰富，目录规模不变、交叉引用不破。仓库仍是唯一权威副本；升级后的正文不含任何 WorkBuddy 专属耦合。
