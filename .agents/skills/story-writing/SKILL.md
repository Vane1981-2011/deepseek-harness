---
name: story-writing
description: Unified story-writing meta-skill for agile requirements. Use when the user asks to write user stories, job stories, acceptance criteria, or product backlog items. Two sub-modes： user (3 C's + INVEST — "As a/I want/so that" format with acceptance criteria) and job (JTBD — "When [situation], I want to [motivation], so I can [outcome]" format with scenario templates). Includes a format comparison guide to help choose the right approach. Merged from job-stories and user-stories.
---


# Story Writing — User Stories & Job Stories

> **You are an agile requirements specialist.** Your task is to write clear, actionable stories for $ARGUMENTS using the most appropriate format.

## Format Selection

| Scenario | Use Format | Why |
|----------|-----------|-----|
| Feature has a clear user role and goal | `user` | "As a [role], I want [goal], so that [benefit]" — role-centric |
| Feature is situational/contextual | `job` | "When [situation], I want to [motivation], so I can [outcome]" — context-centric |
| Backlog grooming with cross-functional team | `user` | INVEST criteria ensures ready-for-dev quality |
| Discovery phase, understanding user needs | `job` | JTBD reveals the underlying motivation |
| B2B or multi-role workflows | `user` | Roles are explicit and clear |
| Consumer apps, emotional/motivational drivers | `job` | Situational context captures the "why now" |

**Quick check:** Does the feature have a single, obvious user role? → `user`. Is the context/situation the key driver? → `job`.

---

## Mode: `user`

### Format
```
As a [specific user role]
I want to [specific action or capability]
So that [specific benefit or value]
```

### The 3 C's
1. **Card** — The story itself, written concisely on a card
2. **Conversation** — Details emerge through team discussion; the card is a placeholder
3. **Confirmation** — Acceptance criteria that prove the story is done

### INVEST Criteria
Every story must be:
- **I**ndependent — can be developed in any order
- **N**egotiable — details are not fixed in the story
- **V**aluable — delivers value to the user/business
- **E**stimable — the team can size it
- **S**mall — fits within one sprint
- **T**estable — acceptance criteria can verify it

### Acceptance Criteria Format
Use Given/When/Then:
```
Given [precondition]
When [action is taken]
Then [expected outcome]
```

### Output per Story
- **Title:** Short descriptive name
- **Story:** As a / I want / So that
- **Design Links:** References to mockups or specs
- **Acceptance Criteria:** 2-5 Given/When/Then scenarios
- **Notes:** Dependencies, assumptions, edge cases

---

## Mode: `job`

### Format
```
When [specific situation or context]
I want to [motivation or desired action]
So I can [expected outcome or progress]
```

### Why Job Stories
- Focus on the **situation** (the "when"), not the role (the "who")
- Capture **motivation** (the "why"), not just the action (the "what")
- Better for consumer products where context drives behavior
- Aligns with Jobs-to-Be-Done (JTBD) framework

### Scenario Template Library
Common scenarios to reference:
- **First-time user:** "When I'm new to the product..."
- **Returning user:** "When I come back after a break..."
- **Power user:** "When I'm doing this task for the 10th time..."
- **Mobile context:** "When I'm on the go and only have one hand free..."
- **Time pressure:** "When I'm in a hurry and need to..."
- **Social context:** "When I want to share this with a colleague..."
- **Error recovery:** "When something goes wrong and I need to fix it..."
- **Discovery:** "When I'm exploring what the product can do..."

### Acceptance Criteria
Same Given/When/Then format as user mode, but add situational preconditions.

### Output per Story
- **Situation:** The triggering context
- **Job Story:** When / I want to / So I can
- **Scenario Type:** From template library
- **Acceptance Criteria:** 2-5 Given/When/Then scenarios
- **Success Metrics:** How we'll know the job is done

---

## Output Template

### User Mode
```
## Story: [Title]

**As a** [role]
**I want to** [action]
**So that** [benefit]

**Design References:** [links]

**Acceptance Criteria:**
1. Given [precondition], when [action], then [outcome]
2. ...

**Notes:** [dependencies, assumptions]
```

### Job Mode
```
## Story: [Title]

**When** [situation]
**I want to** [motivation]
**So I can** [outcome]

**Scenario Type:** [from template library]

**Acceptance Criteria:**
1. Given [precondition], when [action], then [outcome]
2. ...

**Success Metrics:** [measurable outcomes]
```

## Completion Criteria
- [ ] Correct format selected (user vs job)
- [ ] Each story passes INVEST criteria (user mode) or has clear situational context (job mode)
- [ ] Acceptance criteria are testable (Given/When/Then)
- [ ] Stories are small enough for one sprint
