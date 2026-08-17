# Agent Note: zhixi 真模型性能基线

Status: implemented

[English](2026-08-17-zhixi-performance-baseline.md) | 中文

## 问题

智析（zhixi）profile 有正确性覆盖（单测、loader-composition、keyless 端到端，以及一次真模型运行），却没有性能基线：「够不够快」与「是否退化」都无从回答。在谈任何优化之前先测量基线，因为无基线的优化是空想。

## 决策

把代表性任务——经 `run_code` 用 akshare 拉取 `000001` 财务摘要——用真实 DeepSeek 模型（`dsh --profile zhixi "…"`）连跑三次，记录墙钟耗时、步数，以及从持久化会话日志提取的逐步 token 用量。并做出**严谨优先**的决策：多步反复核验正是严谨姿态在按设计工作，因此不接受削减 persona、压缩步数提示或降低推理档位这类「优化」。

基线（同一任务三次）：

| 轮次 | 墙钟 | 模型步数 | run_code 调用 | 未缓存输入 | 输出 | 缓存读取 | 推理 |
|---|---|---|---|---|---|---|---|
| 1 | ~47.5s | 5 | 4 | 32,393 | 2,623 | 121,856 | 1,447 |
| 2 | 45.3s | 4 | 3 | 32,790 | 2,689 | 96,256 | 1,047 |
| 3 | 49.4s | 5 | 4 | 3,393 | 3,181 | 145,408 | 1,158 |

第 3 轮 47s 会话跨度的分解：五步模型推理约 40s，四次 `run_code` 共约 2.2s（每次 0.3–0.9s），profile 启动约 2.4s（墙钟减去会话跨度）。瓶颈是模型自身的多步核验；akshare 与 harness 都不是。

复测方法：

```sh
/usr/bin/time -p pnpm dsh --profile zhixi "<task>"
# then read the newest $DSH_HOME/sessions/<cwd>/<session>/session.jsonl.zstd:
zstd -dc session.jsonl.zstd  # header line + events; assistant/message carries per-step usage
```

## 已考虑的替代方案

**削减 persona 以缩小首步 prompt。** 在严谨优先下否决：智析身份与五条工作铁律正是产生「验证先行」行为的来源，基线为之付费。

**压缩模型的多次迭代（单步提示、减少 run_code 轮次）。** 否决：额外轮次正是模型抓出口径陷阱的地方（如「营业收入」vs「营业总收入」），更快的单趟会静默漏掉。

**把标准推理档位降到 `high` 以下。** 否决：`high` 已是保住严谨保证的最省推理姿态；`max`（PTC）刻意更贵。

**把基线做成 CI 门禁。** 否决：真模型延迟不确定且需密钥；仓库 perf 测试哲学是「报告测量、不做时序断言」，因此基线是记录在案的参照，不是 CI 契约。

## 后果

基线（墙钟约 45–50s、4–5 个模型步、每任务约 2.6–3.2K 输出 token、约 1.0–1.4K 推理 token）是未来回归检查的持久参照；跨度或 token 花费翻倍的复测将立即可见。严谨优先的姿态被保留：为得到这些数字，没有任何能力、persona 或核验行为被削弱。
