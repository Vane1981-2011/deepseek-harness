---
name: tau-benchmark-system
description: τ 基准库与自进化反馈系统。对标 dsh τ-minimization 方法论和 S5 自进化反哺闭环， 实现 τ 指标持续采集 →
  退化告警 → 根因分析 → 自动策略切换 → 知识资产化。 This skill should be used for quality monitoring,
  performance regression detection, self-evolution system setup, and τ metric trend
  analysis.
---


# Tau Benchmark System — τ 基准自进化系统

## 触发条件

- 每次非平凡任务完成后自动触发（Unified Bus 反馈缝合中间件）
- 定期（每 10 次任务）τ 趋势检查
- 用户显式要求质量审计
- 检测到性能退化信号

## τ 五维指标

| 指标 | 定义 | 测量方式 | 目标方向 |
|------|------|---------|:------:|
| **τ_decide** | 决策时延：从任务接收到方案确定的时间 | 任务日志时间戳差 | ↓ 降低 |
| **τ_cognize** | 认知时延：理解问题本质的时间 | L1拆解完成时间 | ↓ 降低 |
| **τ_execute** | 执行时延：工具调用完成时间 | 工具调用总耗时 | ↓ 降低 |
| **τ_qa** | 质检时延：质量检查时间 | 质检步骤耗时 | → 稳定 |
| **τ_close** | 闭环时延：复盘+记忆写入时间 | 反馈缝合耗时 | ↓ 降低 |

## τ 基准库结构

基准库存储在 `the platform skills/tau-benchmark-system/references/tau-benchmark.yaml`：

```yaml
tau_benchmark:
  version: "1.0"
  established: "2026-08-04"

  baseline:
    tau_decide:
      mean_ms: 0
      p95_ms: 0
      samples: 0
    tau_cognize:
      mean_ms: 0
      p95_ms: 0
      samples: 0
    tau_execute:
      mean_ms: 0
      p95_ms: 0
      samples: 0
    tau_qa:
      mean_ms: 0
      p95_ms: 0
      samples: 0
    tau_close:
      mean_ms: 0
      p95_ms: 0
      samples: 0

  history:
    - date: "2026-08-04"
      task_count: 0
      tau_decide_avg: 0
      tau_cognize_avg: 0
      tau_execute_avg: 0
      tau_qa_avg: 0
      tau_close_avg: 0
      anomaly_flag: false

  alert_thresholds:
    tau_decide_degradation_pct: 15
    tau_cognize_degradation_pct: 15
    tau_execute_degradation_pct: 20
    tau_qa_degradation_pct: 25
    tau_close_degradation_pct: 20
    consecutive_degradation_sessions: 3

  strategies:
    degrade_tau_decide:
      primary: "简化决策树，跳过非关键检查"
      fallback: "降级为 heuristic 路由替代深度推理"
    degrade_tau_cognize:
      primary: "压缩卡片加载，使用缓存认知模型"
      fallback: "跳过 L3 创新超越，仅执行 L1+L2"
    degrade_tau_execute:
      primary: "减少串行工具调用，增加并行分派"
      fallback: "使用缓存结果替代实时查询"
```

## 退化告警机制

```
任务完成 → τ 快照采集
         → 对比基准库 p95 值
         → 任一指标退化 > 阈值？
              ├── 否 → 静默通过
              └── 是 → 🟠 τ 退化告警
                   ├── 输出: "τ_{metric} 退化 {pct}%，基准 {baseline}ms → 当前 {current}ms"
                   ├── 触发 rca-structured-debugging 根因分析
                   ├── 连续 3 次 → 🔴 自动触发策略切换
                   └── 策略切换后验证 → τ 恢复则记录有效策略
```

## S5 自进化反哺闭环

对标 dsh τ-MAD S5 自进化：

```
执行 → τ 快照
    → 反馈缝合 (Memory 写入)
    → 反模式比对 (anti-patterns.yaml)
    → τ 基准更新 (tau-benchmark.yaml)
    → 策略效果评估
    → 有效策略 → 固化到 Unified Bus 路由
    → 无效策略 → 标记为 deprecated + 记录原因
    → 知识资产化 (产出 方法论卡片 / Skill 升级提案)
```

## τ 趋势报告模板

```markdown
# τ 趋势报告 · [日期范围]

## 总览

| 指标 | 基线均值 | 当前均值 | 变化 | 趋势 | 状态 |
|------|:------:|:------:|:---:|:----:|:----:|
| τ_decide | XXms | XXms | ±X% | ↑/↓/→ | 🟢🟡🔴 |
| τ_cognize | XXms | XXms | ±X% | ↑/↓/→ | 🟢🟡🔴 |
| τ_execute | XXms | XXms | ±X% | ↑/↓/→ | 🟢🟡🔴 |
| τ_qa | XXms | XXms | ±X% | ↑/↓/→ | 🟢🟡🔴 |
| τ_close | XXms | XXms | ±X% | ↑/↓/→ | 🟢🟡🔴 |
| **τ_total** | **XXms** | **XXms** | **±X%** | | |

## 退化告警

| 日期 | 指标 | 退化幅度 | 根因 | 策略 | 恢复状态 |
|------|------|:------:|------|------|:------:|
| | | | | | ✅/🔄/❌ |

## 策略效果矩阵

| 策略 | 应用次数 | 成功率 | 平均恢复时间 | 副作用 |
|------|:------:|:----:|:----------:|--------|
| | | | | |

## 进化提案

基于最近 N 次 τ 趋势，建议以下升级：
1. [提案1] — 预期 τ 改善: XX%
2. [提案2] — 预期 τ 改善: XX%
```

## 自进化知识资产化

每次 τ 趋势分析完成后：

1. **有效策略 → Skill 升级提案**
   - 格式: 策略名称 + 触发条件 + 效果数据 + 副作用
   - 目标: 将临时策略固化到对应 Skill 的默认行为

2. **反模式发现 → anti-patterns.yaml**
   - 格式: 模式名称 + 触发特征 + 规避方案
   - 目标: 下次同类任务启动时自动预警

3. **τ 角色影响更新 → Zcode frontmatter**
   - 格式: Skill 名称 + τ_role + τ_impact 修正值
   - 目标: Bus 路由准确度持续提升
