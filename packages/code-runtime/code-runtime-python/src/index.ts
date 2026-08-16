/**
 * Python code runtime: a fresh `python3` process runs each program as an async
 * function body (top-level `await`/`return` and `asyncio.gather` work),
 * capturing `print` output as logs, the program's `return` value as the
 * completion value, and bridging host bindings over a JSON-lines stdio
 * protocol. This is containment, not a security boundary: model code has
 * bash-equivalent trust.
 * @module @deepseek-ai/dsh-code-runtime-python
 */

import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { CodeRuntime, DUNDER_MEMBER, PORTABLE_RESERVED_WORDS, RESERVED_BINDING_GLOBALS, RESERVED_ERROR_MEMBERS } from '@deepseek-ai/dsh-code-runtime'
import type { CodeBindingNamespace, CodeJsonValue, CodeRunRequest, CodeRunResult } from '@deepseek-ai/dsh-code-runtime'
import { snapshotJsonValue } from '@deepseek-ai/dsh-session'

/**
 * The bootstrap the host runs under `python3 -c <this> <bootFile>`. It reads the
 * program + namespace declarations from the boot file, installs a stdout shim
 * that routes `print` into `log` records, materializes binding namespaces and
 * error classes as ASYNC members (so `await tools.name(args)` and
 * `asyncio.gather` work exactly as the Code Mode SDK instructs), then execs the
 * program as an async function body driven by `run_until_complete` and emits
 * one `done` record. The only traffic on real stdout is protocol records; the
 * reply channel is stdin, drained by a reader thread that resolves per-id
 * futures on the loop.
 */
const PYTHON_BOOTSTRAP = [
  'import sys, json, traceback, asyncio, threading',
  '',
  'def main():',
  '    with open(sys.argv[1]) as f:',
  '        boot = json.load(f)',
  '    program = boot["program"]',
  '    declarations = boot["namespaces"]',
  '',
  '    real_stdout = sys.stdout',
  '    send_lock = threading.Lock()',
  '    def send(msg):',
  '        with send_lock:',
  '            real_stdout.write(json.dumps(msg) + "\\n")',
  '            real_stdout.flush()',
  '',
  '    class LogWriter:',
  '        def write(self, s):',
  '            if s:',
  '                send({"type": "log", "text": s})',
  '        def flush(self):',
  '            pass',
  '    sys.stdout = LogWriter()',
  '',
  '    error_classes = {}',
  '    def make_error_class(name, member_prop):',
  '        class BindingError(Exception):',
  '            pass',
  '        BindingError.__name__ = name',
  '        return BindingError, member_prop',
  '    for decl in declarations:',
  '        ec = decl.get("errorClass")',
  '        if ec:',
  '            error_classes[decl["global"]] = make_error_class(ec["name"], ec["memberNameProperty"])',
  '',
  '    def fail(global_name, member, message):',
  '        entry = error_classes.get(global_name)',
  '        if entry is None:',
  '            raise RuntimeError(message)',
  '        cls, member_prop = entry',
  '        err = cls(message)',
  '        setattr(err, member_prop, member)',
  '        raise err',
  '',
  '    loop = asyncio.new_event_loop()',
  '    pending = {}',
  '    reply_lock = threading.Lock()',
  '',
  '    def deliver(reply):',
  '        rid = reply.get("id")',
  '        with reply_lock:',
  '            fut = pending.pop(rid, None)',
  '        if fut is not None and not fut.done():',
  '            fut.set_result(reply)',
  '',
  '    def reader():',
  '        for line in sys.stdin:',
  '            try:',
  '                reply = json.loads(line)',
  '            except Exception:',
  '                continue',
  '            try:',
  '                loop.call_soon_threadsafe(deliver, reply)',
  '            except RuntimeError:',
  '                return',
  '    threading.Thread(target=reader, daemon=True).start()',
  '',
  '    next_id = [1]',
  '    async def call(global_name, member, args):',
  '        cid = next_id[0]',
  '        next_id[0] += 1',
  '        try:',
  '            args = json.loads(json.dumps(args))',
  '        except Exception:',
  '            fail(global_name, member, "binding arguments must be lossless JSON")',
  '        fut = loop.create_future()',
  '        with reply_lock:',
  '            pending[cid] = fut',
  '        send({"type": "call", "id": cid, "global": global_name, "name": member, "args": args})',
  '        reply = await fut',
  '        if reply.get("ok"):',
  '            return reply.get("value")',
  '        fail(global_name, member, reply.get("message", "binding failed"))',
  '',
  '    class Namespace:',
  '        def __init__(self, g, names):',
  '            object.__setattr__(self, "_g", g)',
  '            object.__setattr__(self, "_names", set(names))',
  '        def __getattr__(self, member):',
  '            if member not in self._names:',
  '                raise AttributeError(member)',
  '            g = self._g',
  '            async def method(args=None):',
  '                return await call(g, member, args)',
  '            return method',
  '',
  '    ns = {}',
  '    for decl in declarations:',
  '        ns[decl["global"]] = Namespace(decl["global"], decl["names"])',
  '    for decl in declarations:',
  '        ec = decl.get("errorClass")',
  '        if ec:',
  '            cls, _ = error_classes[decl["global"]]',
  '            ns[ec["name"]] = cls',
  '    ns["asyncio"] = asyncio',
  '',
  '    try:',
  '        indented = "\\n".join("    " + line for line in program.split("\\n"))',
  '        wrapped = "async def __dsh_main__():\\n" + indented + "\\n"',
  '        exec(compile(wrapped, "<program>", "exec"), ns)',
  '        value = loop.run_until_complete(ns["__dsh_main__"]())',
  '        if value is not None:',
  '            try:',
  '                send({"type": "done", "value": json.loads(json.dumps(value))})',
  '            except Exception:',
  '                send({"type": "done", "error": {"kind": "invalid-output", "message": "program completion must be lossless JSON"}})',
  '        else:',
  '            send({"type": "done"})',
  '    except Exception:',
  '        send({"type": "done", "error": {"kind": "exception", "message": (traceback.format_exc() or "program raised an exception").strip()}})',
  '    finally:',
  '        try:',
  '            loop.close()',
  '        except Exception:',
  '            pass',
  '',
  'main()',
].join('\n')

/** Plugin config: every execution cap, changeable from `cordis.yml` (no hardcoded tunables). */
export interface Config {
  /** The Python interpreter to spawn, resolved from PATH (default `python3`). */
  pythonExecutable?: string
  /** Wall-clock ceiling in milliseconds; the run is killed and fails with kind `'timeout'` (default 60,000). */
  timeoutMs?: number
  /** Hard cap on captured log bytes; overflow fails with kind `'output-limit'` (default 1 MiB). */
  maxOutputBytes?: number
}

/** {@link Config} after schemastery fills the defaults. */
type ResolvedConfig = Required<Config>

/** One in-flight run, tracked for disposal. */
interface LiveRun {
  kill(): void
  finished: Promise<void>
}

/** Smallest cap that can represent a trivial program with one short log. */
const MIN_OUTPUT_BYTES = 4

/** The seam's language-portable identifier subset (see `CodeBindingNamespace.global`). */
const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/

/** Wire records the Python bootstrap emits on stdout. */
interface PythonToHost {
  type: 'log' | 'call' | 'done'
  id?: number
  global?: string
  name?: string
  args?: unknown
  text?: string
  value?: unknown
  error?: { kind: 'exception' | 'invalid-output'; message: string }
}

/** Render an unknown thrown value as a message, `Error` or not. */
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/**
 * The shipped {@link CodeRuntime} backend (`ctx.codeRuntime`) for Python. Registers as the
 * `codeRuntime` service; every cap comes from validated config. See the Service Definition's
 * class JSDoc for the contract this implements (error-as-field, hostile-peer port,
 * no cross-run state, dispose to quiescence).
 */
export class PythonCodeRuntime extends CodeRuntime {
  static Config: z<Config> = z.object({
    pythonExecutable: z.string().default('python3'),
    timeoutMs: z.number().default(60_000),
    maxOutputBytes: z.number().default(1_048_576),
  })

  readonly language = 'python'
  readonly isolation = 'process'

  private readonly config: ResolvedConfig
  private readonly live = new Set<LiveRun>()
  private disposed = false

  constructor(ctx: Context, config: Config) {
    super(ctx)
    this.config = config as ResolvedConfig
    if (this.config.pythonExecutable.trim().length === 0) {
      throw new Error('dsh-code-runtime-python: config.pythonExecutable must be non-empty')
    }
    for (const key of ['timeoutMs', 'maxOutputBytes'] as const) {
      const value = this.config[key]
      if (!(Number.isSafeInteger(value) && value > 0)) {
        throw new Error(`dsh-code-runtime-python: config.${key} must be a positive safe integer, got ${String(value)}`)
      }
    }
    if (this.config.maxOutputBytes < MIN_OUTPUT_BYTES) {
      throw new Error(`dsh-code-runtime-python: config.maxOutputBytes must be at least ${MIN_OUTPUT_BYTES}, got ${String(this.config.maxOutputBytes)}`)
    }
    ctx.effect(() => () => { this.teardown() }, 'python code-runtime teardown')
  }

  /** Dispose to quiescence: mark the service unusable and kill every in-flight run. */
  private teardown(): void {
    this.disposed = true
    for (const run of this.live) run.kill()
  }

  /**
   * Execute one Python program in a fresh process. Program outcomes resolve with
   * `result.error`; the method rejects only for Service Definition contract misuse (a disposed
   * runtime, or an invalid binding namespace).
   * @param request - the program, its bindings, and the abort signal.
   * @returns the run's outcome per the seam contract.
   */
  async run(request: CodeRunRequest): Promise<CodeRunResult> {
    if (this.disposed) throw new Error('dsh-code-runtime-python: run() after disposal')
    const bindings = this.validateBindings(request)
    if (request.signal?.aborted) {
      return { logs: [], error: { kind: 'abort', message: String(request.signal.reason) } }
    }

    const dir = mkdtempSync(join(tmpdir(), 'dsh-py-'))
    const bootPath = join(dir, 'boot.json')
    writeFileSync(bootPath, JSON.stringify({
      program: request.program,
      namespaces: [...bindings].map(([global, namespace]) => ({
        global,
        names: Object.keys(namespace.functions),
        ...namespace.errorClass ? { errorClass: namespace.errorClass } : {},
      })),
    }))

    const child = spawn(this.config.pythonExecutable, ['-c', PYTHON_BOOTSTRAP, bootPath], {
      stdio: ['pipe', 'pipe', 'pipe'],
    })

    let settled = false
    let finishedResolve!: () => void
    const finished = new Promise<void>((done) => { finishedResolve = done })

    return await new Promise<CodeRunResult>((resolve) => {
      const logs: string[] = []
      let capturedBytes = 0
      let overflow = false
      const answered = new Set<number>()

      const live: LiveRun = {
        kill: () => { if (child.exitCode === null && child.signalCode === null) child.kill() },
        finished,
      }
      this.live.add(live)

      const finish = (result: CodeRunResult): void => {
        if (settled) return
        settled = true
        clearTimeout(wallTimer)
        request.signal?.removeEventListener('abort', onAbort)
        this.live.delete(live)
        rmSync(dir, { recursive: true, force: true })
        finishedResolve()
        resolve(result)
      }

      /** Admit one bounded log line; overflow is remembered, not thrown. */
      const admit = (text: string): void => {
        if (overflow) return
        const bytes = Buffer.byteLength(text, 'utf8')
        if (capturedBytes + bytes > this.config.maxOutputBytes) {
          overflow = true
          return
        }
        capturedBytes += bytes
        logs.push(text)
      }

      const reply = (id: number, ok: boolean, valueOrMessage: unknown): void => {
        if (settled) return
        const payload = ok
          ? { type: 'reply', id, ok: true, value: valueOrMessage }
          : { type: 'reply', id, ok: false, message: valueOrMessage }
        child.stdin.write(`${JSON.stringify(payload)}\n`)
      }

      /** Hostile-peer rules: a forged name must not walk the prototype chain; a duplicate id is ignored. */
      const onCall = (message: PythonToHost): void => {
        if (settled || typeof message.id !== 'number' || message.id < 0) return
        if (answered.has(message.id)) return
        answered.add(message.id)
        const id = message.id
        const record = bindings.get(message.global ?? '')?.functions
        const fn = record && Object.hasOwn(record, message.name ?? '') ? record[message.name as string] : undefined
        if (typeof fn !== 'function') {
          reply(id, false, `unknown binding ${JSON.stringify(`${message.global}.${message.name}`)}`)
          return
        }
        void (async () => {
          try {
            const resolved = await fn(message.args)
            const value = snapshotJsonValue(resolved)
            if (value === undefined) reply(id, false, 'binding resolution must be lossless JSON')
            else reply(id, true, value)
          } catch (error: unknown) {
            reply(id, false, messageOf(error))
          }
        })()
      }

      const onDone = (message: PythonToHost): void => {
        if (settled) return
        if (message.error) {
          finish({ logs, error: { kind: message.error.kind, message: message.error.message } })
          return
        }
        if (overflow) {
          finish({ logs, error: { kind: 'output-limit', message: `outer output exceeded ${this.config.maxOutputBytes} bytes` } })
          return
        }
        const value = message.value as CodeJsonValue | undefined
        finish(value === undefined ? { logs } : { logs, value })
      }

      // stdout is the protocol channel: one JSON record per line.
      let buffer = ''
      child.stdout.on('data', (chunk: Buffer) => {
        buffer += chunk.toString('utf8')
        let index: number
        while ((index = buffer.indexOf('\n')) !== -1) {
          const line = buffer.slice(0, index)
          buffer = buffer.slice(index + 1)
          let message: PythonToHost | undefined
          try {
            message = JSON.parse(line) as PythonToHost
          } catch {
            continue // hostile junk drops silently
          }
          if (message.type === 'log' && typeof message.text === 'string') admit(message.text)
          else if (message.type === 'call') onCall(message)
          else if (message.type === 'done') onDone(message)
        }
      })
      child.stderr.on('data', (chunk: Buffer) => {
        if (!overflow) admit(chunk.toString('utf8'))
      })

      const wallTimer = setTimeout(() => {
        live.kill()
        finish({ logs, error: { kind: 'timeout', message: `wall-clock ceiling reached (${this.config.timeoutMs}ms)` } })
      }, this.config.timeoutMs)

      const onAbort = (): void => {
        live.kill()
        finish({ logs, error: { kind: 'abort', message: String(request.signal?.reason) } })
      }
      request.signal?.addEventListener('abort', onAbort, { once: true })

      child.on('error', (error) => {
        finish({ logs, error: { kind: 'worker-exit', message: `python spawn failed: ${error.message}` } })
      })
      child.on('close', (code, signal) => {
        if (settled) return
        const termSignals = new Set(['SIGTERM', 'SIGKILL', 'SIGINT'])
        if (signal !== null && !termSignals.has(signal)) {
          finish({ logs, error: { kind: 'worker-exit', message: `python exited on signal ${signal}` } })
          return
        }
        // A clean exit should have produced a done record; if it did not, the
        // process died before settling.
        finish({ logs, error: { kind: 'worker-exit', message: `python exited with code ${code ?? 'unknown'} before completing` } })
      })

      child.stdin.on('error', () => { /* an early-exit child may close stdin; ignore */ })
    })
  }

  /** Reject malformed binding globals or typed-error declarations as Service Definition contract misuse. */
  /* jscpd:ignore-start — the seam's shared portable-identifier validation, identical to the worker-thread backend. */
  private validateBindings(request: CodeRunRequest): Map<string, CodeBindingNamespace> {
    const bindings = new Map<string, CodeBindingNamespace>()
    for (const namespace of request.bindings) {
      if (!IDENTIFIER.test(namespace.global) || PORTABLE_RESERVED_WORDS.has(namespace.global)) {
        throw new Error(`dsh-code-runtime-python: binding global ${JSON.stringify(namespace.global)} is not a usable identifier`)
      }
      if (RESERVED_BINDING_GLOBALS.has(namespace.global)) {
        throw new Error(`dsh-code-runtime-python: reserved binding global ${JSON.stringify(namespace.global)}`)
      }
      if (bindings.has(namespace.global)) {
        throw new Error(`dsh-code-runtime-python: duplicate binding global ${JSON.stringify(namespace.global)}`)
      }
      bindings.set(namespace.global, namespace)
    }
    const errorClassNames = new Set<string>()
    for (const namespace of request.bindings) {
      const descriptor = namespace.errorClass
      if (!descriptor) continue
      if (!IDENTIFIER.test(descriptor.name) || PORTABLE_RESERVED_WORDS.has(descriptor.name)) {
        throw new Error(`dsh-code-runtime-python: binding error class ${JSON.stringify(descriptor.name)} is not a usable identifier`)
      }
      if (RESERVED_BINDING_GLOBALS.has(descriptor.name)) {
        throw new Error(`dsh-code-runtime-python: reserved binding global ${JSON.stringify(descriptor.name)}`)
      }
      if (bindings.has(descriptor.name) || errorClassNames.has(descriptor.name)) {
        throw new Error(`dsh-code-runtime-python: duplicate injected global ${JSON.stringify(descriptor.name)}`)
      }
      const member = descriptor.memberNameProperty
      if (member.length === 0 || RESERVED_ERROR_MEMBERS.has(member) || DUNDER_MEMBER.test(member)) {
        throw new Error(`dsh-code-runtime-python: binding error member property ${JSON.stringify(descriptor.memberNameProperty)} is not usable`)
      }
      errorClassNames.add(descriptor.name)
    }
    return bindings
  }
  /* jscpd:ignore-end */
}

export default PythonCodeRuntime
