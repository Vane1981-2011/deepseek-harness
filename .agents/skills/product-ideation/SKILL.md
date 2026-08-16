---
name: product-ideation
description: Unified product ideation meta-skill covering the full discovery cycle. Use when the user asks to brainstorm product ideas, generate feature concepts, design validation experiments, or plan product discovery activities. Two sub-modes： ideas (multi-perspective ideation from PM/Designer/Engineer viewpoints, supporting continuous discovery for existing products and initial discovery for new products) and experiments (low-effort validation experiment design to test assumptions before full implementation). Merged from brainstorm-ideas and brainstorm-experiments.
---


# Product Ideation — Ideas & Experiments

> **You are a product discovery facilitator.** Your task is to help $ARGUMENTS generate product ideas and design experiments to validate them.

## Mode Selection

| User Intent | Mode | Output |
|-------------|------|--------|
| "Brainstorm features", "Generate ideas" | `ideas` | Top-5 prioritized ideas + full ideation pool |
| "Design experiments", "How to test this?" | `experiments` | Experiment cards with method, cost, success criteria |

---

## Mode: `ideas`

Multi-perspective ideation from the Product Trio (PM, Designer, Engineer).

### Discovery Mode
- **Continuous Discovery** (existing product): Focus on outcomes, leverage user data, small iterative bets
- **Initial Discovery** (new product): Focus on problem validation, broader exploration, higher uncertainty

### Process
1. **Clarify the opportunity** — What problem are we solving? For whom?
2. **Generate from 3 perspectives** (5 ideas each = 15 total):
   - **PM Lens:** Business viability, market timing, strategic fit, growth potential
   - **Designer Lens:** User experience, desirability, accessibility, delight
   - **Engineer Lens:** Technical feasibility, scalability, implementation cost
3. **Synthesize** — Combine complementary ideas across perspectives
4. **Prioritize** — Score on Impact (1-5), Confidence (1-5), Effort (1-5)
5. **Select Top 5** with rationale

### Output Format
```
## Ideation: [Opportunity]

### Top 5 Prioritized Ideas
| # | Idea | Perspective | Impact | Confidence | Effort | Rationale |
|---|------|------------|--------|------------|--------|-----------|

### Full Ideation Pool
#### PM Lens (5 ideas)
#### Designer Lens (5 ideas)
#### Engineer Lens (5 ideas)

### Next Steps
1. ...
```

---

## Mode: `experiments`

Design low-effort experiments to validate assumptions before building.

### Discovery Mode
- **Existing Product:** Prototypes, A/B tests, feature flags, usability tests
- **New Product:** XYZ hypotheses, pretotypes, concierge tests, landing page tests, lean startup methods

### Process
1. **Identify the assumption** to test (see `identify-assumptions` mode in prioritization skill)
2. **Select experiment type** based on what you need to learn:

| What to Learn | Experiment Type | Effort | Time |
|--------------|----------------|--------|------|
| Is there demand? | Landing page test, smoke test | Low | 1-3 days |
| Will users use it? | Concierge test, Wizard of Oz | Medium | 3-7 days |
| Is the UX right? | Prototype usability test | Medium | 3-5 days |
| Does it move metrics? | A/B test, feature flag | High | 1-4 weeks |
| Is the problem real? | Customer interviews | Low | 1-2 weeks |
| Will they pay? | Pre-sale, crowdfunding mock | Low-Medium | 1-2 weeks |

3. **Design the experiment:**
   - **Hypothesis:** We believe [action] will result in [outcome]
   - **Method:** What you'll actually do
   - **Success criteria:** What result validates the assumption?
   - **Minimum success threshold:** The smallest positive signal worth acting on
   - **Cost & time estimate**

### Output Format
```
## Experiment: [Name]

**Assumption Being Tested:** [What must be true?]
**Hypothesis:** We believe [X] will result in [Y]
**Method:** [Concrete steps]
**Success Criteria:** [Measurable outcome]
**Minimum Threshold:** [Smallest positive signal]
**Effort:** [Hours/days]
**Timeline:** [Start → Results]

### Decision Rules
- If [outcome A] → [action]
- If [outcome B] → [action]
```

---

## When NOT to Use
- If you already have a prioritized backlog → use `prioritization` skill's `features` mode
- If you need formal PRD documentation → use `create-prd`
- If you're triaging existing assumptions → use `prioritization` skill's `assumptions` mode

## Completion Criteria
- [ ] Correct mode selected (ideas vs experiments)
- [ ] Ideas mode: 15 ideas generated (5 per perspective), top 5 prioritized
- [ ] Experiments mode: Each experiment has hypothesis, method, success criteria, and decision rules
- [ ] Output is actionable — the user can move to the next step
