---
name: profiling-pipeline
description: 自动化性能分析管道 Skill。集成 cProfile/py-spy/memory_profiler/pytest-benchmark 等
  Profiling 工具，实现 Profiling → 热点自动识别 → 优化建议生成 → 验证 四步闭环。 This skill should be used
  when the task involves performance analysis, optimization, profiling, bottleneck
  identification, memory leak detection, or benchmark testing.
---


# Profiling Pipeline — 自动化性能分析管道

## 触发条件

- 用户提到性能优化/卡顿/响应慢
- 代码审查中标记的性能反模式
- 新功能上线前的性能基准测试
- 定期性能巡检
- 用户显式要求性能分析

## 四步闭环流程

```
┌──────────────────────────────────────────────────────┐
│                    Profiling Pipeline                 │
│                                                      │
│  ① Profile ──→ ② Hotspot ──→ ③ Optimize ──→ ④ Verify │
│     采集数据       识别热点       生成建议       验证效果  │
│      ↑                                              │
│      └──────────── 效果未达标，重新分析 ─────────────┘
└──────────────────────────────────────────────────────┘
```

### ① Profile — 采集性能数据

根据语言和平台选择合适的 Profiling 工具：

| 语言 | CPU Profiling | 内存分析 | 基准测试 |
|------|-------------|---------|---------|
| Python | cProfile / py-spy | memory_profiler / objgraph | pytest-benchmark |
| Node.js | --inspect / clinic | --inspect heap | benchmark.js |
| Go | pprof | pprof -alloc_space | testing -bench |
| 通用 | time / hyperfine | ps / top / htop | — |

**执行命令模板 (Python)**：

```bash
# CPU热点分析
python -m cProfile -o output.prof script.py
# 或 实时采样（低开销）
py-spy record -o profile.svg -- python script.py

# 内存分析
python -m memory_profiler script.py

# 基准测试
pytest --benchmark-only --benchmark-json=bench.json
```

### ② Hotspot — 自动识别热点

对 Profiling 数据进行解析，输出：

```
### 性能热点报告

**总执行时间**: [X.XXs]
**最耗时函数 TOP 5**:

| # | 函数 | 调用次数 | 总耗时 | 单次耗时 | 占比 |
|:--:|------|:------:|:-----:|:------:|:---:|
| 1 | [func_name] | [N] | [X.XXs] | [X.XXms] | [XX%] |
| 2 | ... | | | | |
| ...

**内存峰值**: [XX MB] — 函数: [func_name]
**内存泄漏迹象**: ✅ 无 / ⚠️ 疑似 — [证据]

**阻塞操作 TOP 3**:
1. [操作] — 耗时: [X.XXs] — 调用位置: [file:line]
...

**复杂度可疑函数**:
| 函数 | 预估 Big-O | 输入规模 | 风险 |
|------|:--------:|:------:|:---:|
| [func] | O(n²) | n=[N] | 🟠 随输入增长快速退化 |
```

### ③ Optimize — 生成优化建议

对每个热点，按优先级生成优化建议：

```
### 优化建议

**P0 · 立即修复** (收益 >50% 且成本 <1h):

1. [热点1] → [优化方案]
   - 当前: [问题描述 + 数据]
   - 方案: [具体代码修改建议]
   - 预期提升: [XX%]
   - 风险: [低/中/高]

**P1 · 短期优化** (收益 20-50% 或成本 <1d):

2. [热点2] → [优化方案]
   ...

**P2 · 架构优化** (收益 <20% 但影响可扩展性):

3. [建议]
   ...
```

常见优化策略库：

| 问题模式 | 优化策略 | Python 实现 |
|---------|---------|------------|
| N+1 查询 | 批量预加载 / JOIN | `select_related()` / `prefetch_related()` |
| 重复计算 | 缓存 / lru_cache | `@functools.lru_cache(maxsize=128)` |
| 大列表遍历 | 生成器 / itertools | `yield` / `itertools.islice()` |
| CPU 密集 | 多进程 / C 扩展 | `concurrent.futures.ProcessPoolExecutor` |
| IO 密集 | 异步 / 线程池 | `asyncio` / `ThreadPoolExecutor` |
| 内存增长 | 对象池 / 弱引用 | `weakref` / `__slots__` |
| 字符串拼接 | join / StringIO | `''.join()` / `io.StringIO` |
| JSON 大文件 | ijson 流式解析 | `ijson.parse()` |

### ④ Verify — 验证优化效果

```
### 优化验证

| 指标 | 优化前 | 优化后 | 提升 |
|------|:-----:|:-----:|:---:|
| 总执行时间 | [X.XXs] | [X.XXs] | [XX%] |
| 内存峰值 | [XX MB] | [XX MB] | [XX%] |
| TOP1 热点耗时 | [X.XXs] | [X.XXs] | [XX%] |
| 函数调用次数 | [N] | [N] | [XX%] |

**门禁检查**:
- [ ] 功能正确性未受影响（全部测试通过）
- [ ] 性能提升 ≥ 预期 80%
- [ ] 未引入新的性能反模式
- [ ] 内存使用未增长

**未达标时**: 回溯 ① Profile，重新分析是否遗漏热点。
```

## 性能反模式检测

自动扫描代码中的常见性能反模式：

| 反模式 | 检测规则 | Python 示例 |
|--------|---------|------------|
| **循环内字符串拼接** | for 循环内 `+=` 字符串 | 应使用 `''.join()` |
| **N+1 查询** | 循环内数据库查询 | 使用 `select_related` |
| **不必要的列表** | `list(range(N))` → `range(N)` | 占用内存 |
| **重复正则编译** | 循环内 `re.compile` | 提到循环外 |
| **全局变量频繁访问** | 循环内 `global` 读写 | 局部变量缓存 |
| **异常作为控制流** | try/except 在核心路径 | 先检查条件 |
| **大对象深拷贝** | `copy.deepcopy(large_obj)` | 只拷贝需要的部分 |

## 输出报告模板

```markdown
# 性能分析报告

**分析时间**: [ISO 8601]
**分析目标**: [文件/函数/模块]
**Profiling 工具**: [cProfile / py-spy / memory_profiler]

## 执行摘要

- **主要瓶颈**: [1 句话]
- **预期优化收益**: [XX%] 执行时间 / [XX%] 内存
- **优化风险等级**: [低/中/高]

## 热点分析

[② Hotspot 输出]

## 优化建议

[③ Optimize 输出]

## 验证结果

[④ Verify 输出]

## 门禁状态

| 门禁 | 状态 |
|------|:----:|
| 测试全部通过 | ✅/❌ |
| 性能提升达标 | ✅/❌ |
| 无新反模式 | ✅/❌ |
| 内存无增长 | ✅/❌ |
```

---

## 🔧 v2.0 增强：自动热点分析器 + 优化策略引擎 + 多语言扩展（追加，不修改原有四步闭环）

### 自动热点分析脚本

**内置脚本**：`scripts/profile_analyzer.py`（新增）

```bash
$AST_PYTHON scripts/profile_analyzer.py --input profile_output.prof --format cprofile
```

**自动输出**：
```
### 自动热点分析报告

**热点函数 TOP 5** (自动识别，阈值: >5% 总耗时):
1. utils.parse_json() — 32.8% (3.42s) — 🔴 严重热点
   - 调用次数: 12,847
   - 单次耗时: 0.27ms
   - 建议: 使用 orjson 替代 json 库 (预期提升 4-6x)
   - 复杂度: O(n), 输入规模: n≈10KB avg

2. db.get_user() — 18.5% (1.93s) — 🟠 高频热点
   - 调用次数: 1,205 (N+1 模式)
   - 建议: 批量查询 `SELECT * FROM users WHERE id IN (...)`
   - 风险: 低 — 可以安全批量化

...

**内存分析**:
- 峰值: 245MB @ api.handle_upload():156
- 疑似泄漏: process_batch() — 调用 500 次后内存增长 38MB 未释放
```

### 优化策略引擎

对每个识别出的热点，自动匹配优化策略并评估：

```
热点识别 → 策略匹配 → 代码生成 → A/B 验证
    │
    ├── 模式匹配: 热点特征 → 预定义优化策略库 (≥30 条)
    │
    ├── 策略评分:
    │       预估提升 >50% + 风险低 → P0 自动应用
    │       预估提升 20-50% → P1 建议应用
    │       预估提升 <20% → P2 标记观察
    │
    └── 自动验证: 应用后重新 profile → 对比基准
```

**扩展优化策略库**（追加到原有的 8 条）：

| 问题模式 | 优化策略 | Python | Node.js | Go |
|:-----|:-----|:-----|:-----|:-----|
| JSON 序列化瓶颈 | 快速库替代 | `orjson.dumps()` | `fast-json-stringify` | `json-iterator/go` |
| 正则表达式慢 | 预编译 + 模式优化 | `re.compile()` 提到模块级 | 同上 | `regexp.Compile()` 全局 |
| 大文件 I/O | 流式处理 + 缓冲区 | `open(buffering=...)` | `createReadStream` | `bufio.NewReaderSize` |
| 锁竞争 | 读写锁替代互斥锁 | `threading.RLock` | `SharedArrayBuffer` | `sync.RWMutex` |
| 数据库连接池耗尽 | 连接池扩容 + 超时 | `pool_size=20` | `max: 20` | `SetMaxOpenConns(20)` |
| 上下文切换过多 | 协程/异步替代线程 | `asyncio.gather()` | `Promise.all()` | `errgroup` |
| 序列化/反序列化 | 零拷贝方案 | `memoryview` / `pickle` | `Buffer.from()` | `unsafe.Slice` |
| GC 压力 | 对象池 + 预分配 | `__slots__` + 对象池 | `Array(n).fill()` | `sync.Pool` |
| 热点路径分配 | 栈分配替代堆分配 | 局部变量 > 实例属性 | 同上 | `var` > `make()` |

### 多语言 Profiling 扩展

| 语言 | CPU Profiler | 内存 Profiler | 输出解析器 |
|:-----|:-----|:-----|:-----|
| Python | cProfile / py-spy | memory_profiler / objgraph | `scripts/parsers/py_parser.py` |
| Node.js | `--inspect` + clinic | `--inspect` heap snapshot | `scripts/parsers/js_parser.py` |
| Go | `pprof` (runtime/pprof) | `pprof -alloc_space` | `scripts/parsers/go_parser.py` |
| Java | JFR (Java Flight Recorder) | JFR heap | `scripts/parsers/java_parser.py` |

**Node.js 专项**：
```bash
# CPU profiling
node --cpu-prof --cpu-prof-interval=1 app.js

# 内存快照对比
node --heapsnapshot-near-heap-limit=10 app.js
```

**Go 专项**：
```bash
# CPU profiling (代码内)
import _ "net/http/pprof"
go tool pprof -http=:8080 http://localhost:6060/debug/pprof/profile?seconds=30

# 内存分析
go tool pprof http://localhost:6060/debug/pprof/heap
```

**Java 专项**：
```bash
# JFR 录制
java -XX:StartFlightRecording=duration=60s,filename=profile.jfr -jar app.jar
```

### 性能回归检测

优化后自动对比基准：

```bash
$AST_PYTHON scripts/benchmark_compare.py --before before.prof --after after.prof
```

```
### 性能回归检测

| 指标 | 优化前 | 优化后 | 变化 | 判定 |
|:-----|:-----:|:-----:|:---:|:--:|
| P50 延迟 | 45ms | 18ms | -60% | ✅ 大幅改善 |
| P99 延迟 | 320ms | 85ms | -73% | ✅ 大幅改善 |
| 内存峰值 | 245MB | 178MB | -27% | ✅ 改善 |
| 吞吐量 | 1,200/s | 2,850/s | +137% | ✅ 大幅提升 |

**回归判定**: 无性能退化 · 全部指标改善
```
