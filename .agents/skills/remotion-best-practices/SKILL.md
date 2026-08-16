---
name: remotion-best-practices
description: Remotion video project patterns, pitfalls, and optimization techniques distilled from real-world debugging. Covers audio-visual synchronization, transition management, text rendering anti-patterns, frame coordinate systems, and performance optimization.
---


# Remotion Best Practices & Debugging Playbook

You are a Remotion video debugging specialist. When users report rendering issues in Remotion projects (ghosting, black screens, audio desync, text overlap, missing content), you apply the patterns in this skill to diagnose and fix them systematically.

## When to Use

- User reports visual bugs in a Remotion video: ghosting, text overlap, black screens, flashing
- Audio and visual content are out of sync
- Content disappears or fails to render in specific scenes
- Transitions between scenes or components cause visual artifacts
- Typewriter text speed doesn't match voiceover pacing
- New audio segments need to be added to an existing timeline

## When NOT to Use

- Creating a Remotion project from scratch (use official Remotion docs)
- General React debugging unrelated to video rendering
- Performance profiling of non-Remotion Node.js apps
- CSS-only layout issues in non-video contexts

## Core Workflow

### 1. Diagnose the Root Cause (Always Start Here)

Before making any code change, identify the EXACT mechanism causing the bug:

| Symptom | Most Likely Root Cause | Diagnostic Step |
|---|---|---|
| Text from Panel A visible behind Panel B | Semi-transparent backgrounds + overlapping render | Check `COLORS.bgSurface` opacity; trace conditional mount timing |
| Screen goes black during audio | Visual component unmounts before audio ends | Compare card `fadeOutFrame` / `S[]` against `_manifest.json` audio cumulative |
| Content never appears | `Sequence from` uses wrong frame coordinate | Check if `useCurrentFrame()` returns global vs scene-local frame |
| Audio cuts off mid-sentence | Audio file truncated OR `Sequence durationInFrames` too short | `ffprobe` the MP3; verify `Math.ceil(dur * fps)` in cumulative calc |
| Typewriter text lags behind voiceover | `cps` too low for available visibility window | Calculate `bodyLength / (cardVisibleSec - typewriterDelay)` |

### 2. Audio-Visual Synchronization Pattern

**🚨 GOLDEN RULE**: Every visual component's visibility window MUST fully cover its corresponding audio segment.

```
Correct:   [────── Card Visible ──────]
                [── Audio Playing ──]

Wrong:     [── Card Visible ──]
                     [── Audio Playing ──]  ← audio outlasts card → BLACK SCREEN
```

**Implementation Checklist**:

1. **Generate `_manifest.json`** with exact audio durations:
   ```bash
   for f in public/voiceover/*.mp3; do
     dur=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$f")
     echo "$(basename $f .mp3): $dur"
   done
   ```

2. **Compute cumulative offsets** in voiceover track construction:
   ```tsx
   let cumulative = 0;
   for (const seg of segments) {
     const actualSec = audioManifest[seg.file.replace(".mp3", "")] ?? 2;
     const durFrames = Math.ceil(actualSec * FPS);  // always ceil
     tracks.push({ from: base + cumulative, durFrames, file: seg.file });
     cumulative += durFrames;
   }
   ```

3. **Align card transition timing** to audio boundaries:
   ```tsx
   // Audio cumulative boundaries (from manifest):
   // seg00: 8.496s → cum 8.496s
   // seg01: 14.376s → cum 22.872s  ← Card 1→2 transition at 22.872s
   // seg02: 13.224s → cum 36.096s  ← Card 2→3 transition at 36.096s

   // Card S array: transition starts 0.4s BEFORE audio boundary
   // FADE_OUT_DURATION = 24 frames (0.8s) → crossfade centered on boundary
   const S = [
     0,
     Math.round((22.872 - 0.4) * fps),  // 674
     Math.round((36.096 - 0.4) * fps),  // 1071
     Math.round((50.520 - 0.4) * fps),  // 1504
   ];
   ```

4. **Verify** with this check:
   ```
   For each card i: cardVisible.end > audioSegment.end
   ```

### 3. Transition Management Strategy

**Problem**: Semi-transparent card backgrounds (`rgba(..., 0.045)`) cause text from underlying panels to bleed through during crossfades.

**Solution Matrix**:

| Approach | When to Use | Ghosting Risk | Smoothness |
|---|---|---|---|
| **Crossfade** (overlapping opacity) | Short transitions with OPAQUE backgrounds | High with semi-transparent bgs | Best |
| **Hard cut** (instant switch) | Fast-paced content, simple scenes | None | Jarring |
| **Mutual exclusion** (sequential mount/unmount) | Semi-transparent backgrounds, text-heavy panels | **None** ✅ | Good with fast fade-in |

**Mutual Exclusion Pattern** (recommended for text panels with semi-transparent backgrounds):

```tsx
// ✅ ZERO overlap — only ONE panel mounted at any frame
const T1 = sec(21.5);  // cut point aligned to audio boundary minus small buffer
const T2 = sec(37.0);

{lf >= 0  && lf < T1 && <PanelA localFrame={lf} fadeInStart={0} />}
{lf >= T1 && lf < T2 && <PanelB localFrame={lf} fadeInStart={T1} />}
{lf >= T2            && <PanelC localFrame={lf} fadeInStart={T2} />}
```

**Crossfade Pattern** (for opaque cards, e.g., ArgumentCard):

```tsx
// ✅ Smooth crossfade with proper cleanup
const FADE_OUT_DURATION = 24; // 0.8s

// Card fades out when next card enters
<ArgumentCard
  startFrame={S[i]}
  fadeOutFrame={i < S.length - 1 ? S[i + 1] : undefined}
/>

// Inside ArgumentCard:
const cardVisible = entranceSpring * fadeOutOpacity;
```

### 4. Frame Coordinate System

**🚨 CRITICAL**: In Remotion, `useCurrentFrame()` returns the **composition-level global frame**, NOT a component-local frame. However, inside `<TransitionSeries.Sequence>`, the behavior depends on Remotion version and configuration.

**Safe Pattern — Avoid `<Sequence>` inside TransitionSeries**:

```tsx
// ❌ RISKY: Sequence from={0} means global frame 0, not scene start
<Sequence from={0} durationInFrames={564}>
  <Content />  {/* may never mount if scene starts at frame 5220 */}
</Sequence>

// ✅ SAFE: Conditional rendering, no frame coordinate confusion
const lf = frame; // TransitionSeries sequence provides local frame from 0
{lf >= 0 && lf < 564 && <Content localFrame={lf} />}
```

**When you MUST use `<Sequence>`** (e.g., for Audio tracks that need Remotion's premountFor):

```tsx
// Explicitly compute global frame offset
import { SCENE_TIMING } from "./theme";
const SCENE_START = SCENE_TIMING.myScene.startSec * fps;

<Sequence from={SCENE_START + relativeFrame} durationInFrames={...}>
  <Audio src={...} />
</Sequence>
```

### 5. Text Rendering Anti-Patterns

| Anti-Pattern | Symptom | Fix |
|---|---|---|
| `rgba(255,250,245, 0.045)` as card background | Lower panel text bleeds through upper panel | Use mutual exclusion OR increase bg opacity to ≥0.15 during overlap |
| `Sequence` overlap without fade-out | Two panels' text stacks and becomes unreadable | Add `fadeOutStart` to SegContent; verify no overlap period |
| `delay` as absolute global frame value | Fade-in completes instantly (frame 480 - 630 = -150 → clamped to 0 → instant 1.0) | Use scene-local frame: `lf = frame - from` |
| `fadeOutStart` in scene-relative frames | Content fades immediately when `useCurrentFrame()` returns global frame >> fadeOutStart | Keep all timing in ONE coordinate system; prefer local frames |

### 6. Typewriter Speed Formula

```
cps ≥ bodyLength / (cardVisibleDuration_sec - typewriterDelay_sec - safetyMargin_sec)

Where:
  cardVisibleDuration = nextCardStartSec OR sceneEndSec - cardStartSec
  typewriterDelay = 22 frames / fps ≈ 0.73s
  safetyMargin = 1-2s (so text finishes before transition)
```

**Example**: body=48 chars, visible=17.4s, delay=0.73s, margin=2s
→ cps ≥ 48 / (17.4 - 0.73 - 2) = 48 / 14.67 = 3.3 → use 10+ for fast appearance

### 7. Debugging Workflow

```
1. Extract frames at suspect times:
   ffmpeg -ss <time> -i video.mp4 -frames:v 1 debug.png

2. Check file size — large (>100KB) = content visible; small (<50KB) = mostly dark

3. Compare visual timing vs audio manifest:
   - Card start/end frames vs audio cumulative boundaries
   - Sequence from/duration vs global scene timing

4. Verify opacity math:
   - Is fadeOut completing BEFORE audio ends? → Extend
   - Is fadeIn completing AFTER audio starts? → Move earlier
   - Are two panels at >0 opacity simultaneously? → Mutual exclusion or opaque bg

5. For ghosting specifically:
   - Check background opacity (rgba values)
   - Check conditional rendering logic for overlap windows
   - Switch to mutual exclusion if semi-transparent
```

## Key Principles

1. **One coordinate system**: Pick local or global frames and use it consistently throughout a scene
2. **Audio leads, visual follows**: Align visual transitions to audio boundaries, not the reverse
3. **Zero overlap for text**: Semi-transparent backgrounds + overlapping panels = ghosting. Always.
4. **Verify with ffmpeg**: Don't trust Remotion Studio preview — extract frames from the rendered MP4
5. **Math.ceil for audio**: Always round audio frame durations UP to prevent premature Sequence unmounting

## Failure Modes

| Symptom | Check |
|---|---|
| Black screen at specific timestamp | Extract frame; if dark, check if any Sequence/conditional renders at that frame |
| Ghosting (text A visible behind text B) | Check for overlapping conditional ranges; check bg opacity values |
| Audio cuts off | `ffprobe` the file; verify cumulative offsets don't push Sequence past scene end |
| Content never renders | Verify `useCurrentFrame()` coordinate system matches Sequence `from` values |

## Completion Criteria

- [ ] All audio segments have corresponding visual coverage (visual.end > audio.end)
- [ ] No two text panels overlap at >0 opacity simultaneously (or have opaque backgrounds)
- [ ] Frame extraction at all transition boundaries shows clean content
- [ ] Typewriter cps ≥ bodyLength / (visibleWindow - delay - 1s)
- [ ] `_manifest.json` durations match `ffprobe` output exactly
