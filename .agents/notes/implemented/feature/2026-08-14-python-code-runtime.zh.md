# Agent Note: Python 代码运行时后端

Status: implemented

[English](2026-08-14-python-code-runtime.md) | 中文

## 问题

代码执行缝（`dsh-code-runtime`）把 `language: 'python'` 记录为目标，并在其 portable-identifier 契约中预留了 Python 侧 bootstrap 槽位，但只发布了 TypeScript 的 worker-thread 后端。财务、安全、投资类技能（`financial-data-access`、`security-pentest`、`investment-risk-engine`）运行的是独立 Python——akshare 查询、strix 扫描、quantstats 分析——却没有办法执行这些代码、接收其输出，或让它回调宿主函数。

## 决策

新增 `packages/code-runtime/code-runtime-python`，作为该缝的 Python 后端（`language: 'python'`，`isolation: 'process'`）。每次 `run` spawn 一个全新的 `python3` 进程，其内嵌 bootstrap 从每次运行独立的 boot 文件读取程序与命名空间声明、把程序作为异步函数体 exec（因此顶层 `await`／`return` 与 `asyncio.gather` 与 Code Mode `run_code` 的 Python flavor 一致），并在 stdout 上逐条流式发出 JSON-lines 记录——`log` 对应 `print` 输出、`call` 对应一次桥接的 binding 调用、`done` 对应结算——回复则在 stdin 上。

bootstrap 安装一个 stdout shim，把 `print` 路由为 `log` 记录，使真实 stdout 上只有协议记录。每个 `CodeBindingNamespace` 成为一个 Python 全局量，其声明的函数是异步单参数方法：`await tools.name(args)` 序列化参数、发出 `call` 记录，并等待匹配的 `reply`——由 stdin 读取线程把回复分派到事件循环上按 id 的 future，因此独立调用可在 `asyncio.gather` 下重叠。宿主按自有属性名查找函数（绝不走原型链）、调用它、把解析结果快照为无损 JSON 并回复；抛错、解析为非 JSON 或未知名称会成为被抛出的 Python 异常。命名空间的 `errorClass` 成为一个真实的 Python 异常类（名称为 `errorClass.name`），其实例在 `errorClass.memberNameProperty` 上携带失败成员名。

完成值是程序的 `return` 值，经 `json.dumps`／`json.loads` 往返校验无损 JSON；异常成为 kind `'exception'` 加回溯。宿主把墙钟 `timeoutMs`、请求中止与 `maxOutputBytes` 溢出解析为 `result.error`，释放时杀掉在途子进程，并用该缝的 portable-identifier 规则拒绝非法 binding 全局量。该包在宿主程序中构建（`tsconfig.host.json`），但仅在与 worker-thread 后端同样地、在部署含 Python 解释器时才挂载。

## 已考虑的替代方案

**复用 worker-thread 的输出账本与 JSON 助手。** 它们的字节计量与结构化克隆线格式服务于 worker 的 postMessage 边界；子进程后端只需对日志流做原始字节上限，这更简单且本地归属。

**使用 `subprocess` 能力缝。** 后端自行 spawn 解释器进程，并带有针对模型代码的终止、捕获与 binding 桥接语义；经由通用 subprocess 服务会把该逻辑及其拆除顺序分散到两个所有者。

**把 binding 桥接排除在 v1 之外。** 主要消费者运行的是独立代码，但该缝契约要求桥接宿主 bindings，且 portable-identifier 槽位早已为其预留；省略它会让后端成为服务定义的部分实现。

## 后果

只要 `python3` 在 PATH 上，独立 Python 执行与宿主 binding 桥接就都可用。测量计算预算与堆上限仍暂缓；打印数据的程序（如 `df.to_json()`）是纯数据运行的受支持形态。
