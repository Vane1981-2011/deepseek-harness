# Agent Note: Python Code Runtime Backend

Status: implemented

English | [中文](2026-08-14-python-code-runtime.zh.md)

## Problem

The code-execution seam (`dsh-code-runtime`) documented `language: 'python'` as a target and reserved the Python-side bootstrap slots in its portable-identifier contract, but only the TypeScript worker-thread backend was published. The financial, security, and investment skills (`financial-data-access`, `security-pentest`, `investment-risk-engine`) run standalone Python — akshare queries, strix scans, quantstats analysis — and had no way to execute that code, receive its output, or let it call back into host functions.

## Decision

Add `packages/code-runtime/code-runtime-python`, a Python backend for the seam (`language: 'python'`, `isolation: 'process'`). Each `run` spawns a fresh `python3` process with an embedded bootstrap that reads the program and namespace declarations from a per-run boot file, execs the program as an async function body (so top-level `await`/`return` and `asyncio.gather` match the Code Mode `run_code` Python flavor), and streams one JSON-lines record per event on stdout — `log` for `print` output, `call` for a bridged binding invocation, `done` for the settlement — with replies on stdin.

The bootstrap installs a stdout shim that routes `print` into `log` records, so the only traffic on the real stdout is protocol records. Each `CodeBindingNamespace` becomes a Python global whose declared functions are async single-argument methods: `await tools.name(args)` serializes its argument, posts a `call` record, and awaits the matching `reply`, which a stdin reader thread dispatches to a per-id future on the event loop, so independent calls overlap under `asyncio.gather`. The host looks the function up by own-property name (never walking the prototype chain), invokes it, snapshots the resolution as lossless JSON, and replies; a throw, a non-JSON resolution, or an unknown name becomes a raised Python exception. A namespace's `errorClass` becomes a real Python exception class under `errorClass.name`, whose instances carry the failing member name on `errorClass.memberNameProperty`.

The completion value is the program's `return` value, round-tripped through `json.dumps`/`json.loads` to validate lossless JSON; an exception becomes kind `'exception'` with the traceback. The host resolves wall-clock `timeoutMs`, the request abort, and `maxOutputBytes` overflow as `result.error`, kills in-flight children on disposal, and rejects malformed binding globals with the seam's portable-identifier rules. The package is built in the host program (`tsconfig.host.json`) but mounted only where a Python interpreter is part of the deployment, like the worker-thread backend.

## Alternatives considered

**Reuse the worker-thread output ledger and JSON helpers.** Their byte-accounting and structured-clone wire format serve the worker's postMessage boundary; a subprocess backend needs only a raw byte cap over the log stream, which is simpler and locally owned.

**Use the `subprocess` capability seam.** The backend spawns its own interpreter process with model-code-specific termination, capture, and binding-bridge semantics; routing through the general subprocess service would spread that logic and its teardown ordering across two owners.

**Keep the binding bridge out of v1.** The primary consumers run standalone code, but the seam contract requires bridging host bindings and the portable-identifier slots were already reserved for it; omitting it would leave the backend a partial implementation of the Service Definition.

## Consequences

Standalone Python execution and host-binding bridging are available wherever `python3` is on PATH. A measured compute budget and a heap cap remain deferred; a program that prints data (e.g. `df.to_json()`) is the supported shape for pure-data runs.
