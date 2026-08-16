---
name: self-upgrade
description: 触发： 用户说"继续升级改造""每周升级""自我改造""升级技能""Clone+拆解"。 与 skill-optimizer 的区别： skill-optimizer 优化已有 Skill 文件，self-upgrade 从 GitHub 项目中学习新模式并升级本站代码。 不适用： 纯信息查询 · 单文件小修改 · 已有明确方案的简单任务 · 用户说"不要自动升级"
---


# Self-Upgrade · 系统自进化技能

## R · 原文引用

> "一个系统最重要的能力不是它今天能做什么，而是它明天能否比今天做得更好。" —— 第一性原理推演
>
> 来源: n8n 插件注册模式 + optim-agent OSS 治理 + AGENTS.md §17 代码优先

## I · 自述重写

本技能实现系统的**自主能力扩展**：检测当前技能缺口 → 搜索 GitHub 上的优质项目填补缺口 → Clone + AST 拆解 → 提取可复用模式 → 生成升级提案 → 经用户审批后执行代码修改。

核心理念：不是"等用户告诉我学什么"，而是"系统自己发现该学什么，然后把方案摆到用户面前"。

三层自动化架构：
- **L1 全自动**: 缺口检测 + 搜索 + Clone + 拆解 + 提案生成（无需用户）
- **L2 半自动**: 代码修改生成（需用户审批）
- **L3 需人工**: 模式价值判断 · 架构决策 · 破坏性变更确认

## A1 · 来源案例

本技能的模式来源于已验证实践：

1. **n8n-io/n8n**: Monorepo 包分层 + 插件注册模式 → 已迁移为 `PatternRegistry` 类
2. **Optim-Agent/optim-agent**: 低圈复杂度 + OSS 治理完备性 → 已迁移为内置模式
3. **514-labs/dnsglobe**: 依赖最小化策略 → 已迁移为内置模式
4. **github-trend-analyzer 自身**: V2 搜索策略 + M1 OAuth + M4 Dashboard → 自我升级的第一次实践

## A2 · 触发场景 ★

### 应触发 (should_trigger)
1. 用户说"继续升级改造" / "每周升级" / "自我改造"
2. 用户说"升级技能" / "能力提升" / "Clone+拆解"
3. 用户说"自动进化" / "学习新项目"
4. 新对话窗口中，用户询问"上周有什么可以学的"
5. 系统启动时检测到 PatternRegistry 中某分类模式 < 2 个

### 不应触发 (should_not_trigger)
1. 用户只想"查看报告"（已有报告，不需要升级）
2. 用户明确说"不要自动升级" / "跳过升级"
3. 纯 bug 修复任务（用 systematic-debugging）
4. 单文件小修改（不需要完整升级流程）

## E · 可执行步骤

### Phase 1: 缺口检测（全自动）
```
1. 扫描 PatternRegistry → 统计各分类模式数 → 标记 < 3 的分类为"缺口"
2. 扫描本站代码 (ruff + AST) → 找到圈复杂度 >15 的函数 → 标记为"质量缺口"
3. 输出: 缺口报告 (优先级排序)
```

### Phase 2: 目标发现（全自动）
```
1. 根据缺口关键词 → GitHub topic 搜索 (topic:framework/library/cli/ai 等)
2. 过滤: Stars > 100 · 近 30 天有活动 · 非 awesome-list
3. 去重: 排除已 Clone 的项目
4. 输出: 候选项目列表 (Top 5, 含 Stars、语言、匹配模式数)
```

### Phase 3: Clone + 拆解（全自动）
```
1. git clone --depth 1 候选项目 → study-repos/
2. 运行 python3 code_deconstruct.py → 生成拆解报告
3. 输出: 每个项目的架构报告 + 代码质量指标
```

### Phase 4: 提案生成（全自动 → 待审批）
```
1. 从拆解报告中提取新模式 → 对比现有 PatternRegistry 去重
2. 生成迁移计划 (具体到文件/函数的修改)
3. 评估影响范围 (只读分析, 不做破坏性修改)
4. 输出: 升级提案 (含代码 diff · 风险评估 · 回滚方案)
```

### Phase 5: 执行（需审批）
```
1. 用户审批提案 → approve / reject / modify
2. 执行代码修改 → 运行全量测试
3. 更新 CHANGELOG + PatternRegistry
4. 提交变更 (git commit)
```

## B · 边界 ★

### 何时不适用
1. **磁盘空间 < 5GB**: 停止 Clone，仅做搜索+分析
2. **GitHub API 速率耗尽**: 降级为纯本地分析模式
3. **连续 3 次提案被拒绝**: 暂停自动提案，切换为手动模式
4. **修改涉及 AGENTS.md §0 元规则**: 强制人工审核，不允许自动修改
5. **项目 Clone 后无法解析** (非 Python/Rust/TS): 自动跳过
6. **单个 PR 修改超过 500 行**: 拆分多个小 PR

### 已知失败场景
- **模式重复**: 新 Clone 的项目没有提供新模式 → 记录"本次无增量模式"
- **质量过差**: Clone 的项目代码质量低于本站 → 标记为"反例学习"
- **依赖冲突**: 项目需要特殊环境才能运行 → 仅做静态分析

### 防止过度升级
- 每次升级必须有明确的"能力缺口"作为依据
- 不接受"这个项目很火所以我们学它" → 必须有具体的模式映射
- 升级后必须通过全量测试 + lint 零告警

### 与邻近 Skill 区分
- **skill-optimizer**: 优化已有 .md Skill 文件的触发条件和内容
- **self-upgrade**: 从 GitHub 项目学习新模式，升级本站 **Python 代码**
- **code_deconstruct**: 静态分析工具（被 self-upgrade 调用）
- **superpowers:subagent-driven-development**: 新功能开发流程
