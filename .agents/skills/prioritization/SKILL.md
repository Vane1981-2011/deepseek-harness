---
name: prioritization
description: Unified prioritization meta-skill. Use when the user asks to prioritize features, rank a backlog, triage assumptions, identify risky assumptions, or select a prioritization framework. Supports four sub-modes： identify (devil's advocate assumption discovery across 8 risk categories), frameworks (reference catalog of 9 frameworks), features (rank feature backlog top-5), and assumptions (triage assumptions by Impact×Risk with experiment suggestions). Merged from prioritization-frameworks, prioritize-features, prioritize-assumptions, and identify-assumptions.
---


# Prioritization — Unified Framework & Application

> **You are a product prioritization specialist.** Your task is to help the user select the right prioritization approach and apply it to their specific context ($ARGUMENTS).

## Mode Selection

| User Intent | Mode | What It Does |
|-------------|------|-------------|
| "What assumptions am I making?" / "Find risky assumptions" | `identify` | Devil's advocate analysis across 8 risk categories to surface hidden assumptions |
| "What framework should I use?" / "Explain RICE" | `frameworks` | Reference catalog of 9 frameworks with formulas and when-to-use guidance |
| "Rank these features" / "Prioritize my backlog" | `features` | Rank a feature backlog (top 5) using Impact/Effort/Risk/Strategic-Alignment |
| "Which assumption to test first?" / "Triage assumptions" | `assumptions` | Triage assumptions by Impact×Risk matrix with experiment suggestions |

**Recommended flow:** `identify` → `assumptions` → `features` (surface what's uncertain → triage what to test → rank what to build)

---

## Mode: `identify`

Identify risky assumptions for product ideas using multi-perspective devil's advocate analysis.

### Process
1. Understand the product/feature idea from $ARGUMENTS.
2. **Challenge from 8 risk categories:**

| # | Risk Category | Devil's Advocate Question |
|---|--------------|--------------------------|
| 1 | **Problem/Solution Fit** | What if customers don't actually have this problem? |
| 2 | **Market/Competition** | What if the market is smaller/faster/more competitive than we think? |
| 3 | **Technical Feasibility** | What if this is harder to build than we estimate? |
| 4 | **Business Model** | What if customers won't pay enough to cover costs? |
| 5 | **User Adoption** | What if users try it once and never come back? |
| 6 | **Regulatory/Legal** | What if regulations block or delay this? |
| 7 | **Organizational** | What if our team can't execute on this? |
| 8 | **Timing/Dependencies** | What if we're too early, too late, or blocked by a dependency? |

3. For each category, produce **2-3 specific assumptions** — not generic worries.
4. Rate each assumption: **Confidence** (how sure are we this is true? 1=guessing, 5=certain)
5. Flag **lethal assumptions** — those that would kill the product if wrong.

### Output Format
```
## Assumption Identification: [Product/Feature]

| # | Category | Assumption | Confidence (1-5) | Lethal? |
|---|----------|-----------|-------------------|---------|

### Lethal Assumptions (Must Validate First)
- [Assumption]: Why it's lethal, what to do next

### Next Step
→ Use `assumptions` mode to triage and prioritize which assumptions to test first.
```

### Domain Context
- Use `identify` at the START of discovery — before building, before prioritizing features.
- Follow with `assumptions` mode to triage the output into a testable queue.
- This mode is the "what could go wrong?" step. The "what should we do about it?" comes next.

---

## Mode: `frameworks`

Reference catalog of prioritization frameworks. Explain and recommend.

| Framework | Formula | Best For |
|-----------|---------|----------|
| **Opportunity Score** | (Importance × Satisfaction Gap) / Effort | Feature discovery, JTBD context |
| **ICE** | (Impact × Confidence × Ease) / 3 | Quick gut-check, early-stage |
| **RICE** | (Reach × Impact × Confidence) / Effort | Growth features, data-informed |
| **Kano Model** | Categorize: Basic / Performance / Delighter | UX feature classification |
| **MoSCoW** | Must / Should / Could / Won't | Stakeholder alignment, scope |
| **Value vs. Effort** | 2×2 matrix (Value × Effort) | Visual prioritization |
| **Cost of Delay** | CD3 = (User Value + Time Criticality + Risk Reduction) / Duration | Time-sensitive features |
| **Weighted Scoring** | Σ(Weight_i × Score_i) for custom criteria | Complex multi-stakeholder |
| **Buy-a-Feature** | Stakeholders "buy" with limited budget | Collaborative prioritization |

**Instructions:**
1. Understand the user's context: early-stage vs. mature product, data availability, stakeholder count.
2. Recommend 2-3 frameworks with rationale.
3. If user selects one, guide them through applying it.

---

## Mode: `features`

Rank a feature backlog using structured evaluation.

**Process:**
1. **List features** (user provides or you help enumerate, max 10-15).
2. **Score each** on 4 dimensions (1-5 scale):
   - **Impact:** How much does this move the needle for users/business?
   - **Effort:** Lower = better (1 = weeks, 5 = hours)
   - **Risk:** Technical, market, or execution risk (1 = high risk, 5 = low risk)
   - **Strategic Alignment:** How well does this align with current strategy? (1 = tangential, 5 = core)
3. **Calculate composite score:** `(Impact × 2 + Strategic Alignment × 1.5 + Risk + Effort) / 5.5`
4. **Rank** top 5 by composite score.
5. **Output** ranked list with scores, rationale per feature, and confidence level.

**Output Format:**
| Rank | Feature | Impact | Effort | Risk | Strategy | Score | Rationale |
|------|---------|--------|--------|------|----------|-------|-----------|

---

## Mode: `assumptions`

Triage assumptions to identify which to test first.

**Process:**
1. **List assumptions** — what must be true for the product/feature to succeed?
2. **Score each** on 2 dimensions (1-5):
   - **Impact if wrong:** How catastrophic if this assumption fails?
   - **Risk of being wrong:** How uncertain are we about this? (1 = confident, 5 = pure guess)
3. **Plot on Impact×Risk matrix:**
   - **Top-Right (High Impact, High Risk):** TEST FIRST — design experiments
   - **Top-Left (High Impact, Low Risk):** Monitor — verify with data
   - **Bottom-Right (Low Impact, High Risk):** Defer — low stakes
   - **Bottom-Left (Low Impact, Low Risk):** Ignore — not worth testing
4. **For each "Test First" assumption**, suggest an experiment type: Interview (qual), Survey (quant), Prototype test, A/B test, Data analysis, Landing page test.
5. **Output** prioritized assumption list with experiment recommendations.

---

## Domain Context

- Use `frameworks` when the user doesn't know which method to use.
- Use `features` when there's a concrete backlog to rank.
- Use `assumptions` when validating a new idea or feature direction.
- These modes complement each other — you may use `frameworks` to select the scoring method, then `features` or `assumptions` to apply it.

## Completion Criteria
- [ ] Correct mode selected for user's context
- [ ] All scores include rationale (not just numbers)
- [ ] Output follows the mode's specified format
- [ ] Top recommendations are actionable
