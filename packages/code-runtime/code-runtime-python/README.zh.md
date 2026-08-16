# @deepseek-ai/dsh-code-runtime-python

[English](README.md) | 中文

代码执行缝（`ctx.codeRuntime`，`language: 'python'`，`isolation: 'process'`）的 Python 后端。每次运行 spawn 一个全新的 `python3` 进程，其 bootstrap 把程序作为异步函数体执行、把 `print` 输出捕获为有序日志、把程序的 `return` 值作为完成值返回，并通过 JSON-lines stdio 协议桥接宿主 bindings（`await tools.name(args)` 与 `asyncio.gather` 均可用）。这是隔离而非安全边界：模型代码拥有与 bash 同等的信任。决策记录见 [python-code-runtime Agent Note](../../../.agents/notes/implemented/feature/2026-08-14-python-code-runtime.md)。

## 配置

```yaml
- id: code-runtime-python
  name: '@deepseek-ai/dsh-code-runtime-python'
  config:
    pythonExecutable: python3   # interpreter resolved from PATH
    timeoutMs: 60000            # wall-clock ceiling; overrun kills the process
    maxOutputBytes: 1048576     # cap on captured log bytes
```

## 部署

代码执行缝是单数的：挂载此后端会让 `ctx.codeRuntime` 变为 Python，因此它取代 TypeScript 的 worker-thread 后端，而非与之共存。要向模型暴露 Python 程序，需将其与代码模式下的工具注册表配对：

```yaml
- id: tools
  name: '@deepseek-ai/dsh-tools'
  config:
    mode: 'code'   # or 'both'
- id: code-runtime-python
  name: '@deepseek-ai/dsh-code-runtime-python'
```

`mode: 'code'` 把面向模型的表面收敛为带 Python SDK 的 `run_code`；`mode: 'both'` 则同时保留原生工具 schema。

## 程序约定

程序是一个异步 Python 函数体，在其自己的命名空间中 exec：顶层 `await` 与 `return` 均可用，与 Code Mode `run_code` 的 Python flavor 一致。

- **日志**：`print(...)` 输出按顺序流入结果的 `logs`。
- **完成值**：顶层 `return <json 安全值>` 使其成为结果的 `value`；非 JSON 值以 kind `'invalid-output'` 失败。省略它则得到无值结果。
- **失败**：抛出的异常成为 `result.error`，kind 为 `'exception'`，消息为回溯。

## Bindings

每个 `CodeBindingNamespace` 成为一个 Python 全局量，其声明的函数是接收单个 JSON 参数的异步方法：

```python
return await tools.add({"a": 1, "b": 2})   # → host fn add({a:1,b:2}) → 3
```

独立调用可在 `asyncio.gather` 下重叠（`asyncio` 已预导入到程序命名空间）。方法调用序列化其参数、在 stdout 上发出 `call` 记录，并在 stdin 上等待匹配的 `reply`；宿主调用真实函数并以无损 JSON 结果回复，因此并发调用按 id 以完成顺序解析。抛错、解析为非 JSON 或未知的函数会成为被抛出的 Python 异常。命名空间的 `errorClass` 会成为一个真实的 Python 异常类（名称为 `errorClass.name`），其实例在 `errorClass.memberNameProperty` 上暴露失败成员名，因此 `except ToolsError as e: e.member` 可用。

包括 Python 异常、非 JSON 完成值、binding 失败、墙钟超时、中止、输出溢出在内的结果都解析为 `result.error`；方法仅在服务定义契约被违反时拒绝（已释放的运行时，或非法 binding 命名空间）。

## 模型体验

### 一次运行

#### 模型看到的内容

面向模型的一侧没有任何变化：消费工具把程序与 bindings 交给 `ctx.codeRuntime.run`，并把返回的 `logs`、`value`、`error` 作为普通工具输出呈现。

#### Token 影响

受 `maxOutputBytes` 约束；完成值与失败消息均为 JSON 文本。

#### KV Cache 影响

无——代码运行不是模型请求。

## 已知限制与暂缓事项

- **仅有墙钟预算**：没有测量计算预算或堆上限（worker-thread 后端两者都有）；热点循环由 `timeoutMs` 捕获，而非忙时计量。
- **`print` 分块非逐行稳定**：日志按每次 stdout 刷新捕获，因此不写结尾换行的程序每次刷新得一条日志，而非一行一条。
