---
phase: 11
slug: 3d-viewport-bounding-box-cage-3d-point-charges
status: approved
nyquist_compliant: false
wave_0_complete: true
created: 2026-06-11
---

# Phase 11 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual browser UI verification |
| **Config file** | none |
| **Quick run command** | `npm run dev` |
| **Full suite command** | `npm run verify` |
| **Estimated runtime** | ~120 seconds |

---

## Sampling Rate

- **After every task commit:** Run manual visual verification in browser
- **After every plan wave:** Run full manual verification checklist
- **Before `/gsd-verify-work`:** Manual checklist must be fully verified
- **Max feedback latency:** 120 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 11-01-01 | 01 | 1 | EM3D-01 | — | N/A | manual | `npm run dev` | ❌ | ⬜ pending |
| 11-01-02 | 01 | 1 | EM3D-01 | — | N/A | manual | `npm run dev` | ❌ | ⬜ pending |
| 11-01-03 | 01 | 1 | EM3D-01 | — | N/A | manual | `npm run dev` | ❌ | ⬜ pending |
| 11-02-01 | 02 | 2 | EM3D-02 | — | N/A | manual | `npm run dev` | ❌ | ⬜ pending |
| 11-02-02 | 02 | 2 | EM3D-03 | — | N/A | manual | `npm run dev` | ❌ | ⬜ pending |
| 11-02-03 | 02 | 2 | EM3D-03 | — | N/A | manual | `npm run dev` | ❌ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

*Existing infrastructure covers all phase requirements.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| **Orbital Viewport Rotation** | EM3D-01 | Camera angle responds to interactive drags and is best verified visually. | 1. Load the Electromagnetism simulator.<br>2. Left-click and drag anywhere on the canvas.<br>3. Verify that the 3D bounding box cage rotates dynamically with the mouse movement (pitch and yaw). |
| **Scroll Wheel Viewport Zoom** | EM3D-01 | Camera distance changes based on user scroll ticks. | 1. Place the cursor inside the canvas viewport.<br>2. Scroll up to zoom in, and scroll down to zoom out.<br>3. Verify the grid cage scales smoothly and camera distance does not decrease below 5.0. |
| **3D Charge Sphere Rendering** | EM3D-02 | Radial gradient gloss and depth perspective scale are visual qualities. | 1. Select an active point charge and modify its "Position Z" slider.<br>2. Verify the charge moves deep along the Z-axis, shrinking in radius.<br>3. Verify the charge is colored with a glossy radial gradient that offsets toward the top-left light source. |
| **3D Depth-Faded Field Lines** | EM3D-03 | Lines drawn with perspective width and opacity must blend smoothly in 3D. | 1. Add a positive and negative charge in 3D space.<br>2. Verify that electric field lines originate from the positive charge uniformly (using Fibonacci spacing).<br>3. Confirm that line segments drawn closer to the camera are thicker (up to 3px) and fully opaque, while segments further back fade down to 20% opacity and 1px width. |

---

## Validation Sign-Off

- [x] All tasks have manual verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 120s
- [x] `nyquist_compliant: false` set in frontmatter (manual validation only)

**Approval:** approved 2026-06-11
