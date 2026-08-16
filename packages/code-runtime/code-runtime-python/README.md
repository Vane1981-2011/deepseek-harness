# @deepseek-ai/dsh-code-runtime-python

English | [中文](README.zh.md)

A Python backend for the code-execution seam (`ctx.codeRuntime`, `language: 'python'`, `isolation: 'process'`). Each run spawns a fresh `python3` process with a bootstrap that execs the program as an async function body, captures `print` output as ordered logs, returns the program's `return` value as the completion value, and bridges host bindings over a JSON-lines stdio protocol (`await tools.name(args)` and `asyncio.gather` both work). This is containment, not a security boundary: model code has bash-equivalent trust. Decision record: [the python-code-runtime Agent Note](../../../.agents/notes/implemented/feature/2026-08-14-python-code-runtime.md).

## Config

```yaml
- id: code-runtime-python
  name: '@deepseek-ai/dsh-code-runtime-python'
  config:
    pythonExecutable: python3   # interpreter resolved from PATH
    timeoutMs: 60000            # wall-clock ceiling; overrun kills the process
    maxOutputBytes: 1048576     # cap on captured log bytes
```

## Deployment

The code-execution seam is singular: mounting this backend makes `ctx.codeRuntime` Python, so it REPLACES the TypeScript worker-thread backend rather than coexisting with it. To expose Python programs to the model, pair it with the tool registry in a code mode:

```yaml
- id: tools
  name: '@deepseek-ai/dsh-tools'
  config:
    mode: 'code'   # or 'both'
- id: code-runtime-python
  name: '@deepseek-ai/dsh-code-runtime-python'
```

`mode: 'code'` collapses the model-facing surface to `run_code` with the Python SDK; `mode: 'both'` keeps the native tool schemas alongside it.

## Program convention

A program is the body of an async Python function, exec'd in its own namespace: top-level `await` and `return` both work, matching the Code Mode `run_code` Python flavor.

- **Logs** — `print(...)` output streams to the result's `logs`, in order.
- **Completion value** — a top-level `return <json-safe value>` makes it the result's `value`; a non-JSON value fails with kind `'invalid-output'`. Omitting it yields a value-less result.
- **Failure** — a raised exception becomes `result.error` with kind `'exception'` and the traceback as the message.

## Bindings

Each `CodeBindingNamespace` becomes a Python global whose declared functions are async methods taking a single JSON argument:

```python
return await tools.add({"a": 1, "b": 2})   # → host fn add({a:1,b:2}) → 3
```

Independent calls may overlap under `asyncio.gather` (`asyncio` is pre-imported into the program namespace). A method call serializes its argument, posts a `call` record on stdout, and awaits the matching `reply` on stdin; the host invokes the real function and replies with its lossless-JSON resolution, so concurrent calls resolve by id in completion order. A function that throws, resolves non-JSON, or is unknown becomes a raised Python exception. A namespace's `errorClass` becomes a real Python exception class under `errorClass.name`, whose instances expose the failing member name on `errorClass.memberNameProperty`, so `except ToolsError as e: e.member` works.

Outcomes — including a Python exception, a non-JSON completion, a binding failure, a wall-clock overrun, an abort, and an output overflow — resolve as `result.error`; the method rejects only for Service Definition contract misuse (a disposed runtime, or an invalid binding namespace).

## Model Experience

### A run

#### What the model sees

Nothing changes on the model-facing side: a consumer tool hands the program and bindings to `ctx.codeRuntime.run` and presents the returned `logs`, `value`, and `error` as ordinary tool output.

#### Token effect

Bounded by `maxOutputBytes`; the completion value and the failure message are JSON text.

#### KV Cache effect

None — a code run is not a model request.

## Known Limitations and Deferred Work

- **Wall-clock budget only** — there is no measured compute budget or heap cap (the worker-thread backend has both); a hot loop is caught by `timeoutMs`, not by busy-time metering.
- **`print` chunking is not line-stable** — logs are captured per stdout flush, so a program that writes without trailing newlines yields one entry per flush, not one per line.
