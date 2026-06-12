# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

## Milestone: v6.0 — 3D Fields & Projections

**Shipped:** 2026-06-12
**Phases:** 2 | **Plans:** 4 | **Sessions:** 3

### What Was Built
- 3D perspective projection viewport with camera orbit rotation and zoom controls.
- Glossy 3D charge spheres with depth sorting and coordinate sliders.
- Fibonacci RK2 3D electric field lines with depth opacity/thickness fading.
- XY/YZ/XZ 2D potential slices contour Marching Squares.
- 3D Aiming and speed controls for the particle gun turret.
- 3D particle trajectory RK4 solver tracing helical spirals.

### What Worked
- Reusing the custom 3D coordinate project/unproject system for both charge spheres, field lines, potential plane slices, and particle trajectories.
- Overriding the `isPlaying = false` triggers to allow real-time parameter changes without halting execution.

### What Was Inefficient
- Initial 2D calculations caused particle trajectories to stay flat in $Z=0$; initializing launch Pitch and gun Z coordinates to non-zero values immediately resolved it.

### Patterns Established
- Depth-fading stroke styling based on camera-rotated Z coordinates.
- Decoupling `setConfig` state resets based on object references to avoid losing active trails on viewport rotation.

### Key Lessons
1. In vanilla 2D canvas 3D engines, always perform depth sorting (descending order) of ALL faces and components to get proper occlusion.
2. Changing parameters dynamically during live runs (without resetting state) makes physics simulations feel much more responsive and interactive.

### Cost Observations
- Model mix: 100% Gemini 3.5 Flash
- Sessions: 3
- Notable: The lightweight build system compiles zero-dependency vanilla TS in under a second.

---

## Cross-Milestone Trends

### Process Evolution

| Milestone | Sessions | Phases | Key Change |
|-----------|----------|--------|------------|
| v6.0 | 3 | 2 | Implemented 3D viewport canvas transformations and Marching Squares plane slicing |

### Cumulative Quality

| Milestone | Tests | Coverage | Zero-Dep Additions |
|-----------|-------|----------|-------------------|
| v6.0 | manual | N/A | 0 |

### Top Lessons (Verified Across Milestones)

1. Avoid UI library locks; vanilla canvas rendering yields maximum performance at 60fps.
2. Decouple config updates from full state resets so dragging elements does not reset simulated histories.
