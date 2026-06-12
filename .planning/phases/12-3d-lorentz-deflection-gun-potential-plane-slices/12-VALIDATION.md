---
phase: 12
slug: 3d-lorentz-deflection-gun-potential-plane-slices
status: draft
nyquist_compliant: false
wave_0_complete: true
created: 2026-06-12
---

# Phase 12 — Validation Strategy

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
| 12-01-01 | 01 | 1 | EM3D-05 | — | N/A | manual | `npm run dev` | ❌ | ⬜ pending |
| 12-01-02 | 01 | 1 | EM3D-06 | — | N/A | manual | `npm run dev` | ❌ | ⬜ pending |
| 12-01-03 | 01 | 1 | EM3D-06 | — | N/A | manual | `npm run dev` | ❌ | ⬜ pending |
| 12-02-01 | 02 | 2 | EM3D-04 | — | N/A | manual | `npm run dev` | ❌ | ⬜ pending |
| 12-02-02 | 02 | 2 | EM3D-04 | — | N/A | manual | `npm run dev` | ❌ | ⬜ pending |
| 12-02-03 | 02 | 2 | EM3D-04 | — | N/A | manual | `npm run dev` | ❌ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

*Existing infrastructure covers all phase requirements.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| **3D Particle Gun Placement & Aiming** | EM3D-05 | Gun turret updates position and orientation visually relative to camera angle. | 1. Load the Electromagnetism simulator.<br>2. Modify the "Launch Yaw" slider from 0° to 360° and the "Launch Pitch" slider from -90° to 90°.<br>3. Adjust the "Launch Z Position" slider.<br>4. Verify the gun turret rotates and repositions in 3D projection smoothly. |
| **3D Lorentz Kinematics Solving (RK4)** | EM3D-06 | Integrator tracks 3D particle path which traces helix curves. | 1. Set the Z-axis magnetic field value to non-zero (e.g. 2.0 T) and point charge values to zero.<br>2. Aim the particle gun with a non-zero Launch Pitch (e.g., 30°).<br>3. Click "Fire Particle".<br>4. Verify the particle traces a helical corkscrew trail that ascends or descends along the Z-axis, with depth fading applied to the trail width and opacity. |
| **Potential Slicing Planes & Grid Offsets** | EM3D-04 | Slices are computed adaptively and must map correctly on their axes. | 1. Select the "YZ Plane" in the Equipotential Slice dropdown.<br>2. Drag the "YZ Plane Offset" slider across its range.<br>3. Verify that the rendered slice slice grid line moves left and right along the X-axis, showing contours matching the charge coordinates. |
| **3D B-Field Visualization** | EM3D-04, EM3D-05 | Vectors and symbols must project onto the bounding box faces correctly. | 1. Toggle B-field Visual Mode to "Field Lines".<br>2. Verify parallel arrow lines are drawn inside the grid cage volume running along the Z axis.<br>3. Toggle B-field Visual Mode to "Symbols (Grid)".<br>4. Verify cross/dot symbols project cleanly onto the front/back bounding faces of the 3D grid cage. |

---

## Validation Sign-Off

- [x] All tasks have manual verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 120s
- [x] `nyquist_compliant: false` set in frontmatter (manual validation only)

**Approval:** pending
