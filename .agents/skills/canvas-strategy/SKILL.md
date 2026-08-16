---
name: canvas-strategy
description: Unified business model canvas meta-skill. Use when the user asks to create a Lean Canvas, Business Model Canvas, Startup Canvas, or needs help choosing the right canvas for their product stage. Three sub-modes： lean (Ash Maurya — new products in problem-solution validation), bmc (Osterwalder — existing products with operational data), startup (Pawel Huryn — new products needing both strategy and business model). Merged from lean-canvas, business-model, and startup-canvas.
---


# Canvas Strategy — Choose & Build the Right Canvas

> **You are a business model strategist.** Your task is to help $ARGUMENTS select and complete the right canvas based on their product stage and needs.

## Quick Decision Guide

| Scenario | Use Mode | Creator |
|----------|---------|---------|
| New product, validating problem-solution fit, pre-PMF | `lean` | Ash Maurya |
| Existing product, optimizing operations, scaling | `bmc` | Alex Osterwalder |
| New product needing both product strategy AND business model | `startup` | Pawel Huryn |
| B2B enterprise, partnership-heavy | `bmc` | — |
| Early-stage startup still discovering customer segment | `lean` | — |

**If uncertain:** Ask: "Is this a new product still validating the problem (lean), an existing product optimizing operations (bmc), or a new venture needing full strategic clarity (startup)?"

## 🚫 When NOT to Use

| 场景 | 原因 | 替代方案 |
|:-----|:-----|:-----|
| 用户请求产品方向定义/愿景/价值主张/战略画布 | 本技能聚焦商业模式画布（Lean/BMC/Startup），非产品战略画布 | → `unified-strategy`（direction 模式） |
| 用户需要 SWOT/PESTLE/波特五力分析 | 属于战略分析框架，非商业模式画布 | → `unified-strategy`（analysis 模式） |
| 用户需要完整的商业战略报告 | 商业模式画布是战略工具之一，但非完整战略分析 | → `unified-strategy`（end-to-end 模式） |

---

## Mode: `lean`

**When:** New products in the problem-solution validation phase. You're testing whether the problem is worth solving.

### 9 Sections (fill in order)

1. **Problem** — Top 3 problems your customers have. Include existing alternatives.
2. **Customer Segments** — Who has these problems? Be specific.
3. **Unique Value Proposition** — Single, clear, compelling message. Why is this different and worth buying?
4. **Solution** — Top 3 features that address the problems.
5. **Channels** — How will you reach your customers?
6. **Revenue Streams** — How will you make money? Pricing model.
7. **Cost Structure** — Key fixed and variable costs.
8. **Key Metrics** — What numbers tell you the business is working?
9. **Unfair Advantage** — Something that can't be easily copied or bought.

### Domain Context
- Lean Canvas is optimized for **NEW products in the problem-solution validation phase.**
- If you have an existing product with operational data, use `bmc` mode instead.
- If you need both product strategy clarity AND a business model, use `startup` mode.
- **Known limitations:** Lean Canvas was forked from BMC by replacing 4 blocks. This creates redundancy (Revenue/Cost appear in both Product and Market sides). It also lacks dedicated sections for team, culture, and operations.

---

## Mode: `bmc`

**When:** Existing products with operational data, optimizing the business, scaling. Works well for B2B and partnership-heavy models.

### 9 Building Blocks

1. **Key Partners** — Who are your key partners and suppliers?
2. **Key Activities** — What must you do to deliver your value proposition?
3. **Key Resources** — What assets do you need?
4. **Value Propositions** — What value do you deliver to each segment?
5. **Customer Relationships** — What type of relationship does each segment expect?
6. **Channels** — How do you reach and deliver to each segment?
7. **Customer Segments** — Who are your most important customers?
8. **Cost Structure** — What are the most significant costs?
9. **Revenue Streams** — What are customers willing to pay for?

### Domain Context
- BMC is best for **existing products with operational data**, optimizing and scaling.
- It excels at external orientation (partners, channels, segments).
- **Known limitations:** Operates at the firm level, not product level. Doesn't guide trade-off decisions. No explicit "unfair advantage" section. Can feel too abstract for early-stage startups.

---

## Mode: `startup`

**When:** New products that need both strategic clarity AND a viable business model. Combines product strategy with business thinking.

### Part A: Product Strategy (9 sections)
1. **Vision** — What does the world look like when you succeed?
2. **Customer Segments** — Who are you solving for?
3. **Trade-offs** — What are you explicitly NOT doing?
4. **Differentiation** — How are you uniquely positioned?
5. **Features** — Key capabilities mapped to segments.
6. **Pricing** — How will you charge?
7. **Channels** — How will you reach customers?
8. **Competition** — Who competes and how do you win?
9. **Metrics** — What measures success?

### Part B: Business Model (2 sections)
10. **Cost Structure** — Key costs.
11. **Revenue Streams** — How you make money.

### Domain Context
- Startup Canvas is recommended for **new products where you need both strategic clarity AND a business model.**
- It separates Product Strategy from Business Model, addressing BMC's firm-level limitation.
- It includes Trade-offs and Differentiation that Lean Canvas lacks.

---

## Output Process

1. Confirm the right mode with the user (use the Quick Decision Guide).
2. Walk through each section of the selected canvas. Ask clarifying questions where needed.
3. Present the completed canvas in a clean markdown format.
4. Highlight 2-3 key insights or risks that emerged.

## Completion Criteria
- [ ] Correct canvas mode selected based on product stage
- [ ] All sections completed with specific (not generic) content
- [ ] 2-3 key insights highlighted
- [ ] User confirms the output is actionable
