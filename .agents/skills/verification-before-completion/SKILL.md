---
name: verification-before-completion
description: Use when about to claim work is complete, fixed, or passing, before committing or creating a PR, so every success claim has fresh verification evidence
---

# Verification Before Completion

Evidence before claims, always. Violating the letter of this rule is violating the spirit of this rule.

## The Iron Law

```
NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE
```

If you have not run the verification command in this message, you cannot claim it passes.

## The Gate Function

```
BEFORE claiming any status or expressing satisfaction:

1. IDENTIFY: What command proves this claim?
2. RUN: Execute the FULL command (fresh, complete)
3. READ: Full output, check the exit code, count failures
4. VERIFY: Does the output confirm the claim?
   - If NO: State the actual status with evidence
   - If YES: State the claim WITH evidence
5. ONLY THEN: Make the claim

Skip any step = lying, not verifying
```

## Common Failures

| Claim | Requires | Not sufficient |
|---|---|---|
| Tests pass | Test command output: 0 failures | Previous run, "should pass" |
| Linter clean | Linter output: 0 errors | Partial check, extrapolation |
| Build succeeds | Build command: exit 0 | Linter passing, logs look good |
| Bug fixed | Test the original symptom: passes | Code changed, assumed fixed |
| Regression test works | Red-green cycle verified | Test passes once |
| Agent completed | VCS diff shows changes | Agent reports "success" |
| Requirements met | Line-by-line checklist | Tests passing |

## Red Flags — STOP

- Using "should", "probably", "seems to"
- Expressing satisfaction before verification ("Great!", "Done!", "Perfect!")
- About to commit, push, or open a PR without verification
- Trusting an agent's success report
- Relying on partial verification
- Thinking "just this once"
- Any wording implying success without having run the verification

## Rationalization Prevention

| Excuse | Reality |
|---|---|
| "Should work now" | Run the verification |
| "I'm confident" | Confidence ≠ evidence |
| "Just this once" | No exceptions |
| "Linter passed" | Linter ≠ compiler |
| "Agent said success" | Verify independently |
| "Partial check is enough" | Partial proves nothing |
| "Different words so the rule doesn't apply" | Spirit over letter |

## Key Patterns

**Tests:** ✅ [run test command] [see 34/34 pass] "All tests pass" — ❌ "Should pass now" / "Looks correct".

**Regression tests (TDD red-green):** ✅ write → run (pass) → revert the fix → run (must fail) → restore → run (pass) — ❌ "I've written a regression test" without red-green verification.

**Build:** ✅ [run build] [see exit 0] "Build passes" — ❌ "Linter passed" (the linter does not check compilation).

**Requirements:** ✅ re-read the plan → build a checklist → verify each → report gaps or completion — ❌ "Tests pass, phase complete".

**Agent delegation:** ✅ agent reports success → check the VCS diff → verify changes → report actual state — ❌ trust the agent report.

## When to Apply

Always before: any variation of a success or completion claim, any expression of satisfaction, any positive statement about work state, committing, PR creation, task completion, moving to the next task, or delegating to agents. The rule applies to exact phrases, paraphrases, synonyms, implications of success, and any communication suggesting completion or correctness.
