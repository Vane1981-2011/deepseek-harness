---
name: test-driven-development
description: Use when implementing a feature or bugfix, before writing implementation code, so a failing test defines the behavior first
---

# Test-Driven Development

Write the test first, watch it fail, write minimal code to pass, then refactor. If you did not watch the test fail, you do not know it tests the right thing. Violating the letter of these rules is violating their spirit.

## When to Use

Always: new features, bug fixes, refactors, behavior changes.

Exceptions (ask the user first): throwaway prototypes, generated code, config files. Thinking "skip TDD just this once" is rationalization.

## The Iron Law

```
NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST
```

Code written before its test gets deleted — not kept as "reference", not "adapted" while writing tests. Implement fresh from the tests.

## Red-Green-Refactor

1. **RED** — write one minimal failing test that names one behavior. Exercise real code, not mocks, unless the real dependency is slow or external. Derive the expected value by hand (a literal or hand-checked fixture), never with the code under test.
2. **Verify RED** — run it and watch it fail for the right reason (the feature is missing), not a typo. `pnpm --silent run test -- <path>`. A test that passes on the first run is testing existing behavior; fix the test.
3. **GREEN** — write the simplest code that passes. No extra options, no speculative generality, no refactoring other code.
4. **Verify GREEN** — run it and confirm it passes and nothing else broke.
5. **REFACTOR** — only after green: remove duplication, improve names, extract helpers. Keep tests green; add no behavior.
6. **Repeat** — next failing test for the next behavior.

Read [writing-good-tests.md](writing-good-tests.md) before writing or changing any test.

## Common Rationalizations

| Excuse | Reality |
|---|---|
| "Too simple to test" | Simple code breaks; the test takes 30 seconds. |
| "I'll test after" | Tests written after pass immediately, which proves nothing: they are biased by the code already written. |
| "Tests after achieve the same goals" | Tests-after answer "what does this do?"; tests-first answer "what should this do?". |
| "Already manually tested" | Manual testing is ad-hoc; automated tests re-run identically every time. |
| "Deleting the code is wasteful" | Sunk cost; keeping code you cannot trust is the waste. |
| "Keep as reference, write tests first" | You will adapt it — that is testing after. Delete means delete. |
| "Test hard = design unclear" | Hard to test is hard to use; simplify the interface. |
| "TDD will slow me down" | TDD catches bugs before commit and lets you refactor without fear. |

## Red Flags — STOP and Start Over

Code before test; test after implementation; a test that passes immediately; "tests added later"; "just this once"; "already manually tested"; "tests after achieve the same purpose"; "keep as reference"; "already spent X hours"; "TDD is dogmatic, I'm pragmatic". All of these mean: delete the code and start over with TDD.

## When Stuck

| Problem | Solution |
|---|---|
| Don't know how to test | Write the wished-for API and the assertion first. |
| Test too complicated | The design is too complicated; simplify the interface. |
| Must mock everything | The code is too coupled; use dependency injection. |
| Test setup huge | Extract helpers; still complex means the design is complex. |

## Verification Checklist

- [ ] Every new function/method has a test
- [ ] Watched each test fail for the expected reason before implementing
- [ ] Wrote minimal code to pass each test
- [ ] All tests pass with no errors or warnings
- [ ] Tests exercise real code (mocks only when unavoidable)
- [ ] Edge cases and errors are covered

## Final Rule

```
Production code → a test exists and it failed first
Otherwise → not TDD
```

No exceptions without the user's permission.
