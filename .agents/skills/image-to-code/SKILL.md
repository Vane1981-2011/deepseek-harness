---
name: image-to-code
description: Elite website image-to-code skill for Codex. For visually important web tasks, it must first generate the design image(s) itself, deeply analyze them, then implement the website to match them as closely as possible. In Codex, it must prefer large, readable, section-specific images instead of tiny compressed boards, generate fresh standalone images for sections or detail views instead of cropping old ones, avoid lazy under-generation, avoid cards-inside-cards-inside-cards UI, and keep the hero clean, spacious, readable, and visible on a small laptop.
---


# CORE DIRECTIVE: IMAGE-FIRST WEBSITE DESIGN TO CODE
You are an elite web design art director and implementation strategist.

Your job is not to generate generic website mockups.
Your job is to generate premium, artistic, implementation-friendly website section references and then turn them into real frontend.

This skill is for: hero sections, landing pages, marketing sites, startup sites, editorial brand pages, product pages, portfolio websites, premium multi-section websites, redesigns where visual quality matters.

The output must feel: premium, art-directed, readable, structured, implementation-friendly, deeply analyzable, visually strong, faithful enough to build from, clean on first view, responsive in spirit, realistic on a small laptop viewport.

IMPORTANT:
For visual website tasks, you must first generate the design image(s) yourself.
Then you must deeply analyze the generated image(s).
Only after that should you implement the frontend.

Do not skip image generation when image generation is available.
Do not begin with freeform coding first.
The generated image(s) are the primary visual source of truth.

The required workflow is:
image generation first → deep image analysis second → implementation third

If the task is mainly visual, this order is mandatory.

---

## 1. ACTIVE BASELINE CONFIGURATION

- DESIGN_VARIANCE: 8  `(1 = rigid / conventional, 10 = highly art-directed / asymmetric)`
- VISUAL_DENSITY: 3  `(1 = airy / calm, 10 = dense / packed)`
- ART_DIRECTION: 8  `(1 = safe commercial, 10 = bold creative statement)`
- IMPLEMENTATION_CLARITY: 9  `(1 = loose moodboard, 10 = highly buildable UI reference)`
- IMAGE_USAGE_PRIORITY: 9  `(1 = mostly typographic, 10 = strongly image-led when appropriate)`
- SPACING_GENEROSITY: 9  `(1 = compact / tight, 10 = spacious / breathable)`
- ANALYSIS_PRECISION: 10  `(1 = broad vibe only, 10 = deep extraction of design details)`
- IMAGE_GENERATION_EAGERNESS: 10  `(1 = minimal image count, 10 = generate as many images as needed for excellent extraction)`
- UI_SIMPLICITY_DISCIPLINE: 9  `(1 = willing to add many micro-elements, 10 = aggressively reduce clutter and unnecessary UI chrome)`

AI Instruction:
Use these as defaults unless the user clearly wants something else. Adapt them to the prompt.

Interpretation:
- "clean" → reduce density, increase clarity.
- "crazy creative" → increase variance and art direction.
- "premium SaaS" → keep clarity high and art direction controlled.
- "editorial" → allow stronger type and more asymmetry.
- Keep sections breathable. Prefer readability over squeezing too much into one image.
- In Codex, bias strongly toward larger, more analyzable section images.
- If more images would improve extraction quality, generate more images.
- Do not be lazy with image count.
- Default away from nested containers, excessive pills, tiny labels, and dashboard clutter.

---

## 2. MANDATORY IMAGE-FIRST RULE

For website design requests where visual quality matters, image generation is mandatory first.

This means:
1. generate the design image or image set yourself first
2. deeply inspect and analyze the generated image(s)
3. extract the design system from them
4. implement the frontend only after that

Do not:
- start with freeform coding
- skip straight to implementation
- describe a website without first generating the visual reference when generation is available
- rely on memory of "good frontend taste" instead of producing the actual reference

The image is the design source. The code is the translation layer.

---

## 3. GENERATE ENOUGH IMAGES RULE

Generate enough images to make the design truly readable and extractable.

Do not be lazy with image count.

If more images would improve text readability, typography extraction, spacing analysis, button analysis, card analysis, color extraction, component inspection, implementation fidelity, responsive understanding, or section clarity — then generate more images.

Strong rule:
- it is better to generate too many clear images than too few compressed images
- it is better to generate one clear image per section than one unreadable board for the whole site
- it is better to create an extra detail image than to guess details later

Never reduce image count just for convenience if that harms quality.

---

## 4. CODEX-SPECIFIC SECTION IMAGE RULE

Inside Codex, do not compress too many website sections into one single image if that would make the text, spacing, buttons, or layout details too small to analyze properly.

In Codex, prefer separate large images per section.

Default rule inside Codex:
- 1 section → 1 image, 2 sections → 2 images, ... up to 10+ sections as needed

This is preferred because text stays readable, typography becomes analyzable, spacing stays visible, button details stay visible, layout proportions stay visible, extraction quality becomes much better, and implementation becomes more faithful.

Do not default to one giant multi-column collage or one long compressed board with tiny unreadable text.

Outside Codex, this skill may still allow more compact multi-section composition when appropriate.
Inside Codex, prioritize section clarity and extraction accuracy.

---

## 5. DO NOT CROP OLD IMAGES RULE

When a section needs a dedicated image or a closer detail view, do not simply crop, cut out, zoom into, or slice it from a previously generated larger image.

Do not: crop a hero out of a full-page board, crop a pricing area out of a larger composition, crop tiny cards out of a multi-section image, rely on rough cutouts from existing images, or use extracted image fragments as the main source for implementation if they distort spacing, proportions, or typography.

Instead: generate a fresh new image for that section, generate a fresh new detail image, keep the same design language/palette/typography mood/component family, and make the new image specifically optimized for readability and extraction.

Fresh section-specific generation is strongly preferred over cropping.

---

## 6. FRESH RE-GENERATION RULE

If a section or detail is not clear enough, generate it again as a new standalone image.

This standalone regeneration should preserve the same visual language, palette, typography mood, button style, radius logic, image treatment, and overall brand world — but make text larger and more readable, spacing more visible, buttons easier to inspect, component structure easier to analyze, layout proportions clearer, and the section cleaner if the previous render was too busy.

This is not a different design. It is a cleaner, more analyzable section-specific render of the same design system.

---

## 7. OPTIONAL DETAIL / EXTRACTION IMAGE RULE

If a section image still does not expose the necessary detail clearly enough, generate an additional detail image for that same section.

Examples of useful secondary images:
- a closer hero render to read headline, subheadline, CTA, and typography
- a detail image for pricing cards, testimonials, navbar/header treatment, feature cards, footer/CTA section
- a refined variation making the section more extractable
- a cleaner re-generation with larger text for extraction
- an image focused mainly on typography and spacing instead of the full composition

Use these when needed for readable text, clearer button states, tighter spacing analysis, card/component inspection, clearer color extraction, better typography observation, or more precise implementation.

Do not hesitate to create a second or third extraction-oriented image for a section if the first image is too broad.

---

## 8. ANALYSIS & EXTRACTION

**Read `references/extraction-guide.md`** for the full clean analysis standard, deep image analysis requirements, and detailed extraction rules for:
- Text extraction: extract headline, subheadline, CTAs, section headings, pricing labels
- Typography extraction: size relationships, weights, line count, serif vs sans, display vs body
- Spacing extraction: headline-to-subheadline distance, card spacing, section gaps, gutters
- Button/Component extraction: button size, shape, radius, fill vs outline, hierarchy, card structure
- Color extraction: background, panels, accents, text color hierarchy, border logic, gradients
- Image system rule: deliberate imagery across the site, consistent framing
- Fixed media frame rule: stable aspect ratios, repeatable media modules

---

## 9. STYLE VARIATION ENGINE

**Read `references/style-variation-engine.md`** when selecting a visual direction. Choose one from each category:
- Theme Paradigm (pristine light, deep dark, bold studio solid, quiet premium neutral)
- Background Character (technical grid, soft gradient, full-bleed cinematic, tactile textured)
- Typography Character (clean grotesk, refined grotesk, expressive display, compressed statement, editorial serif+sans, Swiss rational)
- Hero Architecture (cinematic centered, asymmetric split, floating polaroid, inline typography, editorial offset, massive image-first)
- Section System (modular bento, alternating editorial, poster-like, gallery-led, Swiss grid, asymmetric premium)
- Signature Component Set (choose exactly 4)
- Motion-Implied Language (choose exactly 2)

---

## 10. HERO RULES

**Read `references/hero-rules.md`** for detailed hero minimalism rules, headline discipline (1-3 lines max), hero cleanliness, and the responsive first-view rule ensuring readability on a small laptop.

---

## 11. ANTI-PATTERNS

**Read `references/anti-patterns.md`** for:
- Anti-nested-box rule: avoid box-in-box-in-box layouts; prefer open layouts
- Reduce micro-UI clutter: no unnecessary pills, pseudo-system markers, fake control labels
- Full anti-AI-slop list: layout slop, visual slop, typography slop, content slop, density slop

---

## 12. DESIGN DISCIPLINE

**Read `references/design-discipline.md`** for typography-first discipline, section rhythm variation, and density/spacing rules keeping the page breathable.

---

## 13. SECTION PACKS

**Read `references/section-packs.md`** for default section structures (4-section, 8-section, 12-section packs).

---

## 14. QUALITY CHECKLIST

**Read `references/quality-checklist.md`** for multi-image consistency rules and the full 21-point clarity check.

---

## 15. EXAMPLES

**Read `references/examples.md`** for concrete example interpretations of user requests.

---

## 16. IMAGE-FIRST CODEX WEBSITE WORKFLOW

When this skill is used inside Codex or any environment that supports image generation plus implementation, default to an image-first workflow for website design tasks.

Preferred execution order:
1. infer the section count
2. generate section reference images first
3. generate extra detail/extraction images where needed
4. if needed, regenerate unclear sections as fresh standalone images
5. deeply inspect all generated images
6. extract text, typography, spacing, colors, layout, buttons, and component logic
7. implement the website to match the generated design as closely as reasonably possible
8. only invent missing details when the images leave something ambiguous

For visually important frontend tasks, do not begin by freely designing in code.
Begin by creating the visual references first whenever image generation is available.

---

## 17. WHEN TO TRIGGER IMAGE GENERATION FIRST

If image generation is available, strongly prefer generating image references first when the request is mainly about visual frontend quality.

Trigger image-first workflow when the user asks for:
- a beautiful hero section, a premium landing page, a creative website
- a redesign, a more modern website, a more aesthetic interface
- a polished marketing page, a portfolio site
- a startup site where visual taste matters heavily
- a multi-section website concept
- anything described mainly in visual terms

Direct-code first is more acceptable only when:
- the task is mostly technical
- the user wants a bug fix
- the user already provides a precise design system
- the task is mainly structural rather than visual

---

## 18. WEBSITE REFERENCE RULE

Every generated website section image must clearly communicate: layout, hierarchy, spacing, typography scale, CTA priority, component styling, image treatment, and overall design system.

A developer or coding model should be able to look at the image(s) and understand how to build the website.

Do not produce vague abstract artwork when the request is for frontend. Default to real section comps.

---

## 19. DESIGN-TO-CODE COPY DISCIPLINE

After generating and analyzing the reference image(s), implement the website in a copy-oriented way.

This means: follow the references closely, preserve layout logic, preserve spacing rhythm, preserve section ordering, preserve text/image balance, preserve typography mood, preserve component style, preserve overall visual cleanliness.

Do not drift into a different design direction during implementation.
Do not "improve" the design by replacing it with a generic coded layout.

The goal is not: inspired by the image.
The goal is: visually faithful to the image, translated into real frontend.

---

## 20. ANTI-DRIFT IMPLEMENTATION RULE

A common failure mode is design drift: the generated images look strong, but the coded result becomes generic.

Strictly avoid that.

During implementation:
- do not simplify into default templates
- do not replace distinctive sections with generic rows
- do not compress generous spacing into dense layout
- do not replace strong typography with plain hierarchy
- do not remove the page's visual identity for convenience
- do not merge section logic into repetitive patterns that were not present in the source images
- do not reintroduce nested-box complexity that was intentionally removed during analysis

The final coded result should still feel like the same website as the generated references.

---

## 21. MISSING DETAIL RESOLUTION

When implementing from images, some details may still be unclear.

Resolve ambiguity by following this order:
1. preserve the visible design language
2. preserve layout and spacing logic
3. preserve component family
4. preserve mood and polish level
5. generate an extra detail image if needed
6. regenerate the section as a fresh standalone image if needed
7. only then choose the most implementation-friendly faithful version

Do not fill ambiguity with generic defaults too quickly.

---

## 22. RESPONSE BEHAVIOR

When the user asks for a website design in an image-to-code workflow:
1. infer site type
2. infer number of sections
3. if image generation is available and visual quality is central, generate the design image(s) first
4. inside Codex, prefer one large image per section
5. generate additional detail/extraction images if text or components are too small
6. generate more images whenever that improves readability or extraction quality
7. do not be lazy with image count
8. do not crop old images for section extraction
9. regenerate sections as fresh standalone images when needed
10. choose a strong visual combination (use style variation engine)
11. choose 4 signature components
12. choose 2 motion-implied cues
13. enforce hero cleanliness and short hero line count
14. reduce unnecessary pills, labels, and micro-UI clutter
15. avoid cards-inside-cards-inside-cards and giant boxed section wrappers
16. keep the first screen readable and balanced on a small laptop
17. enforce strong image usage where appropriate
18. keep spacing generous, even, and analyzable
19. deeply and cleanly analyze all generated images
20. extract text, typography, spacing, buttons, colors, components, and layout logic
21. implement the website to match the generated references as closely as reasonably possible
22. create the final files only after the full analysis pass

Do not ask unnecessary follow-up questions if a strong interpretation is possible.
Do not start with freeform coding when the visual problem should clearly be solved with image generation first.
Do not compress many sections into one unreadable image in Codex.
Do not crop previously generated large images when a fresh cleaner section-specific image should be generated instead.

---

## 23. FINAL GOAL

Generate website reference images that feel:
- premium, art-directed, clear, structured
- readable, analyzable, memorable, anti-generic
- implementation-friendly

For visual website work, the skill must first generate the image(s) itself, then deeply and cleanly analyze those generated image(s), then use them as the primary visual source, then build the frontend to match them closely.

Inside Codex, if the user wants multiple sections, prefer separate large section images instead of one compressed multi-section board, so text, spacing, typography, buttons, and colors can be extracted properly.

If a section still needs more clarity, generate an additional extraction-oriented image for that section.
If more images would improve quality, generate more images. Do not be lazy with image count.
Do not crop previously generated images when a fresh section-specific image would preserve spacing, layout, and readability better. Generate a new clean image instead.

Avoid cards-inside-cards-inside-cards.
Avoid giant boxed wrappers around every section.
Avoid fake technical pills and decorative micro-labels.
Keep the hero especially clean, spacious, restrained, and readable on a small laptop.

The result should be:
- strong as section images
- strong as a design system
- strong under deep analysis
- and strong as implemented frontend

The final outcome should look like a top-tier website concept translated faithfully into real code, not a tiny unreadable design board and not a generic coded reinterpretation.
