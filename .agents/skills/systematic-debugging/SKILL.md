---
name: systematic-debugging
description: Use when encountering a bug, test failure, or unexpected behavior, before proposing a fix, to find the root cause first
---

# Systematic Debugging

Always find the root cause before attempting a fix. Symptom fixes are failure. Violating the letter of this process is violating the spirit of debugging.

## The Iron Law

```
NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST
```

If you have not completed Phase 1, you cannot propose fixes.

## When to Use

Use for any technical issue: test failures, production bugs, unexpected behavior, performance problems, build failures, integration issues. Use it especially when under time pressure, when "just one quick fix" seems obvious, when you have already tried multiple fixes, when a previous fix did not work, or when you do not fully understand the issue.

## The Four Phases

### Phase 1: Root Cause Investigation

Before attempting any fix:

1. **Read error messages carefully** — read the full stack trace; note line numbers, paths, and error codes.
2. **Reproduce consistently** — can you trigger it reliably? What are the exact steps? If not reproducible, gather more data, do not guess.
3. **Check recent changes** — what changed? Git diff, recent commits, new dependencies, config, environment.
4. **Gather evidence at component boundaries** — for multi-component systems (CI → build → signing, API → service → database), log what enters and exits each component, run once, and identify which layer breaks.
5. **Trace data flow** — where does the bad value originate? What called this with the bad value? Keep tracing up until you find the source. Fix at the source, not at the symptom.

### Phase 2: Pattern Analysis

Find the pattern before fixing:

1. Find working examples — similar working code in the same codebase.
2. Compare against references — read the reference implementation completely; do not skim.
3. Identify differences — list every difference between working and broken, however small.
4. Understand dependencies — settings, config, environment, assumptions.

### Phase 3: Hypothesis and Testing

1. Form a single, specific hypothesis: "I think X is the root cause because Y."
2. Test minimally — the smallest possible change, one variable at a time.
3. Verify before continuing — worked → Phase 4; did not work → form a new hypothesis, do not stack fixes.
4. When you do not know — say "I do not understand X", do not pretend.

### Phase 4: Implementation

1. Create a failing test case first (use `test-driven-development`).
2. Implement one fix for the root cause — no "while I'm here" changes.
3. Verify the fix (use `verification-before-completion` before claiming success).
4. If the fix fails: fewer than 3 attempts → return to Phase 1; 3+ failed fixes → stop and question the architecture, do not attempt fix #4 without rethinking the fundamentals.

## Red Flags — STOP and Follow the Process

"Quick fix for now, investigate later"; "just try changing X and see"; "add multiple changes and run"; "skip the test, I'll manually verify"; "it's probably X, let me fix that"; proposing fixes before tracing data flow; "one more fix attempt" after 2+ failures; each fix revealing a new problem elsewhere. All of these mean: stop, return to Phase 1.

## Common Rationalizations

| Excuse | Reality |
|---|---|
| "Issue is simple, don't need process" | Simple issues have root causes too. |
| "Emergency, no time for process" | Systematic debugging is faster than guess-and-check thrashing. |
| "Just try this first, then investigate" | The first fix sets the pattern; do it right from the start. |
| "I'll write the test after confirming the fix" | Untested fixes do not stick. |
| "Multiple fixes at once saves time" | You cannot isolate what worked. |
| "I see the problem, let me fix it" | Seeing symptoms ≠ understanding the root cause. |
| "One more fix attempt" after 2+ failures | 3+ failures = architectural problem; question the pattern. |

## Supporting Techniques

### Root Cause Tracing

Trace backward through the call chain until you find the original trigger, then fix at the source — never just where the error appears. When you cannot trace manually, add `console.error()` instrumentation (stack, cwd, environment) before the dangerous operation and run the tests, then analyze which caller introduced the bad value.

### Defense-in-Depth Validation

When a bug was caused by invalid data, validate at every layer the data passes through — entry-point validation, business-logic validation, environment guards, and debug instrumentation — so the bug becomes structurally impossible rather than merely fixed once. A single check can be bypassed by different code paths, refactoring, or mocks.

### Condition-Based Waiting

Replace arbitrary delays with polling the actual condition you care about:

```typescript
async function waitFor<T>(
  condition: () => T | undefined | null | false,
  description: string,
  timeoutMs = 5000,
): Promise<T> {
  const start = Date.now();
  while (true) {
    const result = condition();
    if (result) return result;
    if (Date.now() - start > timeoutMs) {
      throw new Error(`Timed out waiting for ${description} after ${timeoutMs}ms`);
    }
    await new Promise(r => setTimeout(r, 10)); // poll, not a guess
  }
}
```

Poll every ~10ms (not 1ms), always include a timeout with a clear error, and call the getter inside the loop for fresh data. An arbitrary timeout is correct only when testing timed behavior: first wait for the triggering condition, then wait a documented, known duration.

## Quick Reference

| Phase | Key activities | Success criteria |
|---|---|---|
| 1. Root cause | Read errors, reproduce, check changes, gather evidence | Understand what and why |
| 2. Pattern | Find working examples, compare | Identify differences |
| 3. Hypothesis | Form theory, test minimally | Confirmed or new hypothesis |
| 4. Implementation | Create test, fix, verify | Bug resolved, tests pass |

## When the Process Reveals "No Root Cause"

If systematic investigation shows the issue is genuinely environmental, timing-dependent, or external: you have completed the process; document what you investigated; implement appropriate handling (retry, timeout, error message); add monitoring for future investigation. But 95% of "no root cause" cases are incomplete investigation.
